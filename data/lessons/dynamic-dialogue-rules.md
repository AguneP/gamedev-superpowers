## Why the if chain stops working

A character reloads and says something. At first that is one line:

```python
if event == "reload":
    play("cover_me")
```

Then a writer wants it to depend on who is speaking, which map you are on, how hurt they are and whether anything is attacking. With 4 speakers, 6 maps, 3 health bands and 2 danger states, one event already has 4 × 6 × 3 × 2 = **144 situations**. Nobody writes 144 lines. You write a general one and a few special cases, and in an `if` chain the special cases only work if they sit in the right order. Each new one needs a programmer to find that place.

Rules remove the order. You write the general line once, add a rule for each situation that deserves its own line, and never edit the old ones.

## The system Valve described

Elan Ruskin explained it at GDC 2012 in [AI-driven Dynamic Dialog through Fuzzy Pattern Matching](https://cdn.fastly.steamstatic.com/apps/valve/2012/GDC2012_Ruskin_Elan_DynamicDialog.pdf), as the system used in The Orange Box, Left 4 Dead, Portal and Dota:

- A **fact** is a name and a value: `health` 57, `map` swamp. A query is a pile of facts: the event, the speaker, what the speaker remembers, the world.
- A **rule** is a list of tests and a response. All tests must pass. A test on a fact the query does not have fails.
- The **score** of a rule is how many tests it has. The highest score among the rules that pass wins, and ties are broken at random.
- A rule can **write facts back**, to the speaker or the world, with an expiry time if you want one.
- A rule can send a **follow-up** to another character, or to everyone in earshot, when its line ends.

That is the whole design. Ruskin says the Left 4 Dead games had over ten thousand lines of dialogue.

## A matcher you can run

This is a small version in Python with no dependencies. Every test is stored as `low <= x <= high`, which the talk recommends: one comparison for equal, greater and less, with strings turned into numbers first.

```python
import math
import random
from collections import ChainMap, defaultdict

INF = math.inf
_symbols = {}


def sym(value):
    """Strings become numbers once, so every test is lo <= x <= hi."""
    if isinstance(value, str):
        return _symbols.setdefault(value, len(_symbols) + 1)
    return int(value)


def eq(v):
    return (sym(v), sym(v))


def at_least(v):
    return (v, INF)


def above(v):
    return (math.nextafter(v, INF), INF)


def below(v):
    return (-INF, math.nextafter(v, -INF))


class Rule:
    def __init__(self, name, who, concept, line, when=None,
                 writes=(), then=None, once=False):
        self.name, self.who, self.concept, self.line = name, who, concept, line
        self.tests = tuple((k, lo, hi) for k, (lo, hi) in (when or {}).items())
        self.writes = writes      # (scope, fact, value or function, seconds)
        self.then = then          # (listeners, concept), sent when the line ends
        self.once = once


class Matcher:
    def __init__(self, rules, known_facts):
        self.buckets = defaultdict(list)
        for rule in rules:
            for fact, _, _ in rule.tests:
                if fact not in known_facts:   # a typo would fail in silence
                    raise ValueError(f"{rule.name}: unknown fact {fact!r}")
            self.buckets[rule.who, rule.concept].append(rule)
        for bucket in self.buckets.values():
            bucket.sort(key=lambda r: -len(r.tests))

    def best(self, who, concept, facts):
        """Every rule of the highest passing score."""
        found = []
        for rule in self.buckets.get((who, concept), ()):
            if found and len(rule.tests) < len(found[0].tests):
                break                  # sorted: nothing below can win
            for fact, lo, hi in rule.tests:
                x = facts.get(fact)
                if x is None or not lo <= x <= hi:
                    break              # a missing fact rejects the rule
            else:
                found.append(rule)
        return found

    def why(self, who, concept, facts):
        """The first failed test of every candidate rule."""
        for rule in self.buckets.get((who, concept), ()):
            failed = next(((f, lo, hi) for f, lo, hi in rule.tests
                           if facts.get(f) is None or not lo <= facts[f] <= hi), None)
            if failed:
                fact, lo, hi = failed
                yield f"{rule.name}: {fact} is {facts.get(fact)}, needs {lo} to {hi}"
            else:
                yield f"{rule.name}: passes with {len(rule.tests)} tests"


# Every fact a rule may test, with its value before anything has happened.
DEFAULTS = {"map": 0, "area": 0, "survivors": 4, "health": 100, "in_danger": 0,
            "from": 0, "roll": 0, "barrels_seen": 0, "someone_talking": 0}

LINE_SECONDS = 2.0


class Scene:
    def __init__(self, matcher, cast, world, seed=1):
        self.matcher = matcher
        self.rng = random.Random(seed)
        self.now = 0.0
        self.world = {k: sym(v) for k, v in world.items()}
        self.world_memory = {}
        self.cast = {who: {k: sym(v) for k, v in f.items()} for who, f in cast.items()}
        self.memory = {who: {} for who in cast}
        self.expiry = []          # (time, table, fact)
        self.pending = []         # (time, listeners, concept, speaker)

    def facts(self, who, event):
        # Walk the sources in order instead of merging them into a new table.
        return ChainMap(event, self.memory[who], self.cast[who],
                        self.world_memory, self.world, DEFAULTS)

    def say(self, listeners, concept, **event):
        event = {k: sym(v) for k, v in event.items()}
        event["roll"] = self.rng.randrange(100)
        matches = [(rule, who) for who in listeners if who in self.cast
                   for rule in self.matcher.best(who, concept, self.facts(who, event))]
        if not matches:
            print(f"{self.now:5.1f}  ({concept}: nobody has a line)")
            return None
        top = max(len(rule.tests) for rule, _ in matches)
        rule, who = self.rng.choice([m for m in matches if len(m[0].tests) == top])
        print(f"{self.now:5.1f}  {who:6} {rule.line:44} [{rule.name}, {top}]")

        for scope, fact, value, seconds in rule.writes:
            table = self.memory[who] if scope == "me" else self.world_memory
            old = table.get(fact, DEFAULTS.get(fact, 0))
            table[fact] = value(old) if callable(value) else sym(value)
            if seconds:
                self.expiry.append((self.now + seconds, table, fact))
        if rule.once:
            self.matcher.buckets[rule.who, rule.concept].remove(rule)
        if rule.then:
            self.pending.append((self.now + LINE_SECONDS, *rule.then, who))
        return rule

    def advance(self, seconds):
        self.now += seconds
        for item in [e for e in self.expiry if e[0] <= self.now]:
            self.expiry.remove(item)
            item[1].pop(item[2], None)
        for item in [p for p in self.pending if p[0] <= self.now]:
            self.pending.remove(item)
            _, listeners, concept, speaker = item
            # Matched now, not when the first line started.
            self.say(listeners, concept, **{"from": speaker})


ALL = ("nick", "coach", "ellis")

RULES = [
    Rule("idle", "nick", "idle", "I hate this.",
         {"someone_talking": eq(0)}),
    Rule("idle_swamp", "nick", "idle", "This swamp is ruining my suit.",
         {"someone_talking": eq(0), "map": eq("swamp")}),
    Rule("idle_swamp_start", "nick", "idle", "Who parks a plane in a swamp?",
         {"someone_talking": eq(0), "map": eq("swamp"), "area": eq("start"),
          "survivors": at_least(3)},
         writes=[("world", "someone_talking", 1, 4.0)],
         then=(("ellis",), "swamp_talk"), once=True),

    Rule("ellis_swamp", "ellis", "swamp_talk", "I knew a guy who lived in one.",
         {"from": eq("nick"), "in_danger": eq(0)},
         then=(("nick",), "swamp_answer")),
    Rule("nick_answer", "nick", "swamp_answer", "Of course you did.",
         {"from": eq("ellis"), "in_danger": eq(0)}),

    Rule("barrel_first", "nick", "see_barrel", "Barrel. Stay away from it.",
         {"barrels_seen": eq(0)},
         writes=[("me", "barrels_seen", lambda n: n + 1, None)]),
    Rule("barrel_again", "nick", "see_barrel", "Another barrel.",
         {"barrels_seen": eq(1)},
         writes=[("me", "barrels_seen", lambda n: n + 1, None)]),
    Rule("barrel_fed_up", "nick", "see_barrel", "Who keeps leaving these here?",
         {"barrels_seen": at_least(2)}),

    Rule("ellis_hurt", "ellis", "ally_hurt", "Hang in there, man."),
    Rule("coach_hurt", "coach", "ally_hurt", "Come on, you got this.",
         {"health": above(50)}),
    Rule("coach_hurt_nick", "coach", "ally_hurt", "Up, Nick. That suit can wait.",
         {"health": above(50), "from": eq("nick"), "roll": below(30)}),
]


def demo():
    matcher = Matcher(RULES, DEFAULTS)
    cast = {"nick": {"health": 90}, "coach": {"health": 100}, "ellis": {"health": 80}}
    scene = Scene(matcher, cast, {"map": "swamp", "area": "start", "survivors": 3})

    print("-- the most specific rule wins, then the two talk")
    scene.say(("nick",), "idle")
    scene.advance(2.0)
    scene.advance(2.0)
    scene.advance(2.0)
    scene.say(("nick",), "idle")

    print("-- memory: the same event, three answers")
    for _ in range(3):
        scene.say(("nick",), "see_barrel")
        scene.advance(5.0)

    print("-- an open call: the best line among those nearby")
    scene.say(("coach", "ellis"), "ally_hurt", **{"from": "nick"})
    scene.cast["coach"]["health"] = 20
    scene.say(("coach", "ellis"), "ally_hurt", **{"from": "nick"})

    print("-- interrupted: Ellis is grabbed while Nick is still talking")
    matcher = Matcher(RULES, DEFAULTS)
    scene = Scene(matcher, cast, {"map": "swamp", "area": "start", "survivors": 3})
    scene.say(("nick",), "idle")
    scene.cast["ellis"]["in_danger"] = 1
    scene.advance(2.0)

    print("-- why did Ellis stay quiet?")
    for text in matcher.why("ellis", "swamp_talk",
                            scene.facts("ellis", {"from": sym("nick")})):
        print("      ", text)


if __name__ == "__main__":
    demo()
```

Run it with `python barks.py`. This is the output:

```
-- the most specific rule wins, then the two talk
  0.0  nick   Who parks a plane in a swamp?                [idle_swamp_start, 4]
  2.0  ellis  I knew a guy who lived in one.               [ellis_swamp, 2]
  4.0  nick   Of course you did.                           [nick_answer, 2]
  6.0  nick   This swamp is ruining my suit.               [idle_swamp, 2]
-- memory: the same event, three answers
  6.0  nick   Barrel. Stay away from it.                   [barrel_first, 1]
 11.0  nick   Another barrel.                              [barrel_again, 1]
 16.0  nick   Who keeps leaving these here?                [barrel_fed_up, 1]
-- an open call: the best line among those nearby
 21.0  coach  Come on, you got this.                       [coach_hurt, 1]
 21.0  ellis  Hang in there, man.                          [ellis_hurt, 0]
-- interrupted: Ellis is grabbed while Nick is still talking
  0.0  nick   Who parks a plane in a swamp?                [idle_swamp_start, 4]
  2.0  (swamp_talk: nobody has a line)
-- why did Ellis stay quiet?
       ellis_swamp: in_danger is 1, needs 0 to 0
```

The lines are invented for this example. The characters borrow their names from Left 4 Dead 2.

## What the output shows

**Specific beats general, and gives way when it is used up.** `idle_swamp_start` has four tests and wins the first query. It is marked `once`, so afterwards the two-test swamp line is the best one left.

**Memory is only facts.** Three rules look at `barrels_seen`, and each early one adds to it. No rule knows about the others.

**An open call falls back by itself.** Coach has a line that needs him to be healthy. When his health drops to 20 it fails, and Ellis, whose line has no tests, answers instead. In the talk, Coach also has lines for particular teammates with a 30% random test, so they do not wear out.

**Interruption costs no code.** The follow-up is matched when the first line *ends*, from the facts at that moment. Ellis has been grabbed by then, his reply needs `in_danger` to be 0, and the conversation stops. There is no conversation object to cancel.

**Silence can be explained.** `why` names the first test each rule failed. Ruskin asks for debugging tools that work while the game runs, and this is the smallest useful one.

## What it costs

Measured on the matcher above, on a Ryzen 7 5700X with Python 3.14, over a few runs on a desktop that was also doing other work:

| Query | Time |
| --- | --- |
| One bucket of 50 rules of 8 tests, none passing | 7 to 16 µs |
| The same bucket with all 50 passing, so every test runs | 32 to 41 µs |
| All 10,000 rules with no buckets, none passing | 1.4 to 3.3 ms |

10,000 rules of 8 tests took 9 MB of Python objects, not counting text or audio.

The buckets matter more than the language. Looking up `(who, concept)` first skips almost the whole database, and sorting by score lets the search stop at the first score that passes. Ruskin reports that with about 50 rules per bucket and 8 tests per rule a lookup takes under a microsecond (the slides do not name the hardware), and advises against building spatial trees over the tests: more code, and in Ruskin's experience not faster.

## Where it fails

- **A rule that can never pass.** A misspelled fact name rejects the rule every time and nothing complains. The matcher refuses unknown names when it loads. Misspelled *values* (`"swmap"`) still get through, so log the rules that never fired in a playtest.
- **Padding the score.** Priority is the number of tests, so an extra test that is always true lifts a rule above its neighbors. If writers start doing that, give rules an explicit priority.
- **`once` and saved games.** Here a used rule is deleted from the matcher. A real game has to save which ones are gone and delete them again after loading. Near the end of the slides, Ruskin calls a variable for each line clumsy and wishes responses could remove themselves.
- **Speakers who leave.** A follow-up can reach a character who has died or walked away. The code skips names that are not in the cast; your game also has to check distance.
- **Two talkers.** `someone_talking` only stops the rules that test it. Give the audio side its own rule for what may overlap, with priorities.
- **Text in the rules.** Store a line ID, not the sentence, or translation and voice files will have nothing to hold on to.
- **The wrong job.** A conversation the player steers, with choices and a shape, is easier to write and read as a dialogue script (see Dialogue scripting). Rules are for speech that answers the game.
