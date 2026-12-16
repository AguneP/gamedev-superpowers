// Builds the same five rounds for everyone on a given local day, from the day number and the question pool.

export type Grade = 0 | 1 | 2;
export type LookScene = 'fps' | 'easing' | 'filtering' | 'network' | 'hitstop';
export type TuneScene = 'jump' | 'throw' | 'slide';

export interface PoolQuestion {
  slug: string;
  lesson: string;
  question: string;
  answers: string[];
  why: string;
}

interface Base {
  title: string;
  prompt: string;
  brief?: string;
  hint?: string;
  tries: number;
  explain: string;
  lesson?: { slug: string; name: string };
}

export type Round = Base &
  (
    | { kind: 'look'; scene: LookScene; variants: string[]; names: string[]; answer: number }
    | { kind: 'estimate'; unit: string; answer: number; exact: boolean }
    | { kind: 'quiz'; options: string[]; answer: number }
    | { kind: 'order'; items: string[]; shown: string[] }
    | { kind: 'tune'; scene: TuneScene; reference: number; referenceDistance: number; target: number; fastest: number; noun: string }
  );

const LAUNCH = new Date(2026, 11, 16);
const DAY = 86_400_000;

export function dayNumber(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(1, Math.round((start.getTime() - LAUNCH.getTime()) / DAY) + 1);
}

export function untilTomorrow(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
}

type Random = () => number;

function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(random: Random, list: readonly T[]) => list[Math.floor(random() * list.length)];
const between = (random: Random, low: number, high: number) => Math.round(low + random() * (high - low));

function shuffle<T>(random: Random, list: readonly T[]) {
  const out = [...list];
  for (let index = out.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [out[index], out[other]] = [out[other], out[index]];
  }
  return out;
}

const hashText = (text: string) => [...text].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261);

export const formatNumber = (value: number) => Number(value.toPrecision(3)).toLocaleString('en-US');

const lesson = (slug: string, name: string) => ({ slug, name });

const LOOKS: Record<LookScene, { variants: Record<string, string>; ask: Record<string, string>; brief: string; hint: string; explain: string; lesson: Base['lesson'] }> = {
  fps: {
    variants: { 15: '15 fps', 30: '30 fps', 60: '60 fps' },
    brief: 'All three robots run at the same speed. Only the number of pictures drawn each second changes.',
    hint: 'Follow one robot with your eyes. The fewer pictures per second, the bigger the gap it jumps each time.',
    ask: {
      60: 'Which robot is drawn at 60 frames per second?',
      15: 'Which robot is drawn at 15 frames per second?',
    },
    explain:
      'Each picture stays on screen for 1/60 s at 60 fps, 1/30 s at 30 and 1/15 s at 15. Fast motion shows the difference: the lower the frame rate, the bigger the jumps.',
    lesson: lesson('frame-budget', 'Frame budget'),
  },
  easing: {
    variants: { linear: 'Linear', in: 'Ease-in', out: 'Ease-out' },
    brief: 'Easing is how a movement speeds up or slows down on its way. All three blocks leave and arrive at the same moment.',
    hint: 'Look at the faint copies, drawn at equal steps of time. Close together means slow, far apart means fast.',
    ask: {
      in: 'Which block eases in: slow start, fast finish?',
      out: 'Which block eases out: fast start, gentle stop?',
      linear: 'Which block moves at one constant speed?',
    },
    explain:
      'The faint copies are drawn at equal steps of time, so their spacing shows the speed. Ease-in bunches them at the start, ease-out at the end, and linear spaces them evenly.',
    lesson: lesson('easing', 'Easing curves'),
  },
  filtering: {
    variants: { nearest: 'Nearest', bilinear: 'Bilinear', uneven: 'Uneven scale' },
    brief: 'A texture is a small picture. To draw it bigger, the GPU has to decide what color goes between its original pixels.',
    hint: 'Check the edges first: are they sharp or blurred? Then compare the squares: are they all the same size?',
    ask: {
      bilinear: 'The same 8 × 8 texture, scaled up three ways. Which one uses bilinear filtering?',
      nearest: 'The same 8 × 8 texture, scaled up three ways. Which one is nearest-neighbor at a whole-number scale?',
      uneven: 'The same 8 × 8 texture, scaled up three ways. Which one has squares of different sizes?',
    },
    explain:
      'Nearest-neighbor copies the closest texel, so a whole-number scale keeps every square the same size. At an uneven scale some squares get one more screen pixel than others. Bilinear filtering blends neighboring texels, which blurs the edges.',
    lesson: lesson('pixel-scaling', 'Pixel-perfect scaling'),
  },
  network: {
    variants: { snap: 'Snap', interpolate: 'Interpolate', extrapolate: 'Extrapolate' },
    brief: 'In an online game, the positions of other players arrive only a few times a second. Each client fills the gaps in its own way.',
    hint: 'Watch the turns at both ends. One robot stutters all the way, one goes too far and jumps back, and one stays smooth.',
    ask: {
      snap: 'The server sends 10 updates a second. Which client jumps straight to each update?',
      interpolate: 'The server sends 10 updates a second. Which client draws the player between the last two updates?',
      extrapolate: 'The server sends 10 updates a second. Which client guesses ahead from the last update?',
    },
    explain:
      'Snapping moves only when an update arrives, every 100 ms. Interpolation draws the player slightly in the past, between two known updates, so it is smooth but late. Extrapolation keeps moving at the last known speed, so it overshoots each turn and then corrects.',
    lesson: lesson('network-interpolation', 'Network interpolation'),
  },
  hitstop: {
    variants: { none: 'No effect', hitstop: 'Hit-stop', shake: 'Screen shake' },
    brief: 'Games add small effects at the moment of impact so a hit feels strong. Hit-stop is a very short freeze.',
    hint: 'Watch the moment of contact. Does the background move? Do the fighters stop for an instant?',
    ask: {
      hitstop: 'Which hit uses hit-stop?',
      shake: 'Which hit only shakes the screen?',
      none: 'Which hit has no extra impact effect?',
    },
    explain:
      'Hit-stop freezes both fighters for a few frames on impact, which makes the hit feel heavy. Screen shake moves the camera but time keeps running.',
    lesson: lesson('hit-stop', 'Hit-stop'),
  },
};

function lookRound(random: Random): Round {
  const scene = pick(random, Object.keys(LOOKS) as LookScene[]);
  const { variants, ask, brief, hint, explain, lesson: link } = LOOKS[scene];
  const asked = pick(random, Object.keys(ask));
  const shown = shuffle(random, Object.keys(variants));
  return {
    kind: 'look', title: 'Eye test', tries: 2, scene, variants: shown, names: shown.map((variant) => variants[variant]),
    answer: shown.indexOf(asked), prompt: ask[asked], brief, hint, explain, lesson: link,
  };
}

function estimateRound(random: Random): Round {
  const title = 'Estimate';
  const kind = pick(random, ['budget', 'texture', 'mips', 'bandwidth', 'steps', 'overdraw', 'jump'] as const);
  if (kind === 'budget') {
    const fps = pick(random, [30, 60, 90, 120, 144, 165, 240]);
    const answer = 1000 / fps;
    return {
      kind: 'estimate', title, tries: 3, unit: 'ms', exact: false, answer,
      prompt: `Your game targets ${fps} frames per second. How many milliseconds does one frame get?`,
      brief: 'Everything the game does for one picture has to fit in this time. Miss it and the game stutters.',
      hint: `One second is 1000 ms, shared by ${fps} frames. Divide one by the other.`,
      explain: `1000 ms ÷ ${fps} = ${formatNumber(answer)} ms, for everything: input, simulation, rendering and audio.`,
      lesson: lesson('frame-budget', 'Frame budget'),
    };
  }
  if (kind === 'texture') {
    const size = pick(random, [512, 1024, 2048, 4096]);
    const base = (size * size * 4) / 1048576;
    const answer = (base * 4) / 3;
    return {
      kind: 'estimate', title, tries: 3, unit: 'MB', exact: false, answer,
      prompt: `An uncompressed RGBA8 texture is ${size} × ${size} pixels, with a full mip chain. About how many megabytes does it take?`,
      brief: 'RGBA8 means 4 bytes per pixel: one each for red, green, blue and alpha. Mips are smaller copies of the texture, used when it is far away.',
      hint: 'Multiply width × height × 4 bytes, then divide by about a million to get megabytes. All the smaller copies together add one third more.',
      explain: `${size} × ${size} pixels × 4 bytes = ${formatNumber(base)} MB. The smaller mips add about a third more, so ${formatNumber(answer)} MB in total (1 MB = 1,048,576 bytes).`,
      lesson: lesson('mipmaps', 'Mipmaps'),
    };
  }
  if (kind === 'mips') {
    const [width, height] = pick(random, [[1024, 1024], [2048, 1024], [512, 256], [4096, 4096], [256, 64], [1920, 1080], [300, 200]] as const);
    const chain: number[] = [];
    for (let side = Math.max(width, height); side >= 1; side = Math.floor(side / 2)) chain.push(side);
    return {
      kind: 'estimate', title, tries: 3, unit: 'levels', exact: true, answer: chain.length,
      prompt: `How many mip levels does a ${width} × ${height} texture have, counting the full-size one?`,
      brief: 'Mips are smaller copies of a texture. Each level is half the size of the one before, and the last is a single pixel.',
      hint: `Start at ${Math.max(width, height)} and keep halving, rounding down, until you reach 1. Count every number, including the first.`,
      explain: `Halve the larger side, rounding down, until it reaches 1: ${chain.join(', ')}. That is ${chain.length} levels.`,
      lesson: lesson('mipmaps', 'Mipmaps'),
    };
  }
  if (kind === 'bandwidth') {
    const players = pick(random, [8, 16, 32, 64, 100]);
    const rate = pick(random, [10, 20, 30, 60]);
    const bytes = pick(random, [64, 120, 200, 500]);
    const answer = (players * rate * bytes) / 1000;
    return {
      kind: 'estimate', title, tries: 3, unit: 'KB/s', exact: false, answer,
      prompt: `A server sends each of ${players} players ${rate} updates a second, ${bytes} bytes each. About how many kilobytes a second does it upload?`,
      brief: 'Every player gets their own copy of each update, so the cost grows with the number of players.',
      hint: 'Multiply players × updates × bytes to get bytes per second. Divide by 1000 for kilobytes.',
      explain: `${players} × ${rate} × ${bytes} bytes = ${formatNumber(answer * 1000)} bytes a second, about ${formatNumber(answer)} KB/s before packet headers.`,
      lesson: lesson('interest-management', 'Interest management'),
    };
  }
  if (kind === 'steps') {
    const rate = pick(random, [50, 60, 120, 240]);
    const frame = pick(random, [8, 16, 33, 50]);
    const answer = (rate * frame) / 1000;
    return {
      kind: 'estimate', title, tries: 3, unit: 'steps', exact: false, answer,
      prompt: `Physics runs at a fixed ${rate} steps a second and each frame takes ${frame} ms. How many physics steps run per frame, on average?`,
      brief: 'Physics often runs at its own steady rate, whatever the frame rate is. A slow frame has to fit more steps, and a fast one may fit less than one.',
      hint: `${frame} ms is ${frame / 1000} of a second. Take that share of ${rate} steps.`,
      explain: `${rate} steps a second × ${frame / 1000} s = ${formatNumber(answer)} steps per frame. The accumulator carries the leftover time into the next frame.`,
      lesson: lesson('fixed-timestep', 'Fixed timestep'),
    };
  }
  if (kind === 'overdraw') {
    const [width, height] = pick(random, [[1280, 720], [1920, 1080], [2560, 1440], [3840, 2160]] as const);
    const overdraw = pick(random, [1.5, 2, 2.5, 3, 4]);
    const answer = (width * height * overdraw) / 1e6;
    return {
      kind: 'estimate', title, tries: 3, unit: 'million pixels', exact: false, answer,
      prompt: `A ${width} × ${height} frame has an average overdraw of ${overdraw}. How many million pixels does the GPU shade per frame?`,
      brief: 'Overdraw is how many times each pixel gets painted in one frame. Smoke over a wall over the sky paints the same pixel three times.',
      hint: 'Multiply width × height to get the pixels on screen, then multiply by the overdraw. Divide by a million.',
      explain: `${width} × ${height} = ${formatNumber((width * height) / 1e6)} million pixels, each shaded ${overdraw} times on average: ${formatNumber(answer)} million.`,
      lesson: lesson('overdraw', 'Overdraw'),
    };
  }
  const gravity = pick(random, [980, 1200, 1500, 2000]);
  const speed = pick(random, [400, 500, 600, 700]);
  const answer = (speed * speed) / (2 * gravity);
  return {
    kind: 'estimate', title, tries: 3, unit: 'px', exact: false, answer,
    prompt: `A jump starts at ${speed} px/s upward and gravity is ${gravity} px/s². How many pixels high does it go?`,
    brief: 'Gravity takes the same amount of speed away every second. The jump peaks when no speed is left.',
    hint: 'Height = speed × speed ÷ (2 × gravity).',
    explain: `It rises until gravity cancels the speed: height = speed² ÷ (2 × gravity) = ${speed}² ÷ ${2 * gravity} = ${formatNumber(answer)} px.`,
    lesson: lesson('acceleration-and-friction', 'Acceleration and friction'),
  };
}

function quizRound(day: number, random: Random, pool: PoolQuestion[]): Round {
  const ordered = [...pool].sort((a, b) => hashText(a.slug) - hashText(b.slug));
  const { slug, lesson: name, question, answers, why } = ordered[(day - 1) % ordered.length];
  const options = shuffle(random, answers);
  return { kind: 'quiz', title: 'Lesson question', tries: 2, prompt: question, options, answer: options.indexOf(answers[0]), explain: why, lesson: lesson(slug, name) };
}

const SEQUENCES: { prompt: string; brief: string; hint: string; items: string[]; explain: string; lesson?: Base['lesson'] }[] = [
  {
    prompt: 'Put one frame of a game loop in order.',
    brief: 'A game repeats the same few jobs many times a second. One pass through them is one frame.',
    hint: 'The picture has to show what the player just did, so think about what must be known before drawing.',
    items: ['Read the input', 'Update the game state', 'Draw the frame', 'Show it on screen'],
    explain: 'Input comes first so this frame can react to it. The state is updated before drawing, and the finished image is swapped onto the screen last.',
    lesson: lesson('update-order-and-tick-groups', 'Update order and tick groups'),
  },
  {
    prompt: 'Put the steps of drawing a triangle on the GPU in order.',
    brief: 'Almost everything in 3D is made of triangles. The GPU turns the three corners of each one into colored pixels.',
    hint: 'It goes from corners, to pixels, to colors, to the final image.',
    items: ['The vertex shader places each corner', 'The rasterizer finds the covered pixels', 'The fragment shader colors each pixel', 'The depth test and blending write the result'],
    explain: 'Corners are transformed first, then the triangle is turned into fragments, each fragment is shaded, and the depth test and blending decide what reaches the image.',
    lesson: lesson('fragment-shader', 'Fragment shaders'),
  },
  {
    prompt: 'Put client-side prediction in order.',
    brief: 'A message to the server and back takes time. Prediction hides that wait from the player.',
    hint: 'The player must see the move before the server has even heard about it.',
    items: ['The player presses a key', 'The client moves the character at once', 'The server runs the same input', 'The client corrects to the server result'],
    explain: 'The client does not wait for the round trip. It moves right away, and when the authoritative result comes back it replays or snaps to match it.',
    lesson: lesson('client-prediction', 'Client-side prediction'),
  },
  {
    prompt: 'Put a normal map bake in order.',
    brief: 'A normal map stores the bumps of a detailed model in a picture, so a simple model can look detailed.',
    hint: 'You cannot copy detail before it exists, and the picture needs a UV layout to be painted into.',
    items: ['Sculpt a detailed high-poly model', 'Build a low-poly mesh over it', 'UV unwrap the low-poly mesh', 'Bake the normal map'],
    explain: 'The bake needs both meshes and UVs on the low-poly one, because the normal map stores the high-poly detail in that UV layout.',
    lesson: lesson('normal-map', 'Normal maps'),
  },
  {
    prompt: 'Put a deferred rendering frame in order.',
    brief: 'Deferred rendering saves facts about each pixel first, such as color and direction, and adds the light later. That saved data is the G-buffer.',
    hint: 'Glass and smoke need the solid scene behind them. Effects such as bloom need the whole picture.',
    items: ['Draw opaque geometry into the G-buffer', 'Light each pixel from the G-buffer', 'Draw transparent objects forward', 'Apply post-processing'],
    explain: 'Deferred lighting needs the G-buffer first. Transparent surfaces cannot live in a G-buffer, so they are drawn afterwards, and post-processing runs on the finished image.',
    lesson: lesson('lighting-models', 'Lighting models'),
  },
  {
    prompt: 'Put server-side lag compensation in order.',
    brief: 'With lag, a player aims at where the target was a moment ago. The server makes up for that so good shots count.',
    hint: 'The server has to go back in time before it can judge the shot, and return before anything else happens.',
    items: ['The client fires and sends the shot time', 'The server rewinds the other players', 'The server checks the hit', 'The server restores everyone and applies damage'],
    explain: 'The server tests the shot against where targets were when the shooter saw them, then moves everyone back to the present before applying the result.',
    lesson: lesson('lag-compensation', 'Lag compensation'),
  },
  {
    prompt: 'Put one frame of a fixed-timestep loop in order.',
    brief: 'Physics runs in equal steps while frames take uneven time. The accumulator is the time saved up and not yet simulated.',
    hint: 'Time has to be measured before it is saved, and saved before it is spent.',
    items: ['Measure the time since the last frame', 'Add it to the accumulator', 'Run physics steps while a full step fits', 'Render between the last two states'],
    explain: 'Real time feeds the accumulator, physics consumes it in equal steps, and rendering blends the last two physics states using whatever time is left over.',
    lesson: lesson('fixed-timestep', 'Fixed timestep'),
  },
];

const RELEASES: [string, number][] = [
  ['Tennis for Two', 1958], ['Spacewar!', 1962], ['Pong', 1972], ['Space Invaders', 1978], ['Pac-Man', 1980],
  ['Donkey Kong', 1981], ['Tetris', 1984], ['Super Mario Bros.', 1985], ['The Legend of Zelda', 1986],
  ['Street Fighter II', 1991], ['Wolfenstein 3D', 1992], ['Doom', 1993], ['Super Mario 64', 1996], ['Half-Life', 1998],
  ['The Sims', 2000], ['Halo: Combat Evolved', 2001], ['World of Warcraft', 2004], ['Portal', 2007], ['Braid', 2008],
  ['Dark Souls', 2011], ['Celeste', 2018], ['Hades', 2020], ['Elden Ring', 2022],
];

function orderRound(random: Random): Round {
  const title = 'Put in order';
  let round: Round;
  if (random() < 0.35) {
    const games = shuffle(random, RELEASES).slice(0, 4).sort((a, b) => a[1] - b[1]);
    round = {
      kind: 'order', title, tries: 3, items: games.map(([name]) => name), shown: [],
      prompt: 'Put these games in release order, oldest first.',
      hint: `The oldest came out in ${games[0][1]} and the newest in ${games[3][1]}.`,
      explain: games.map(([name, year]) => `${name} (${year})`).join(', ') + '.',
      lesson: lesson('first-video-games', 'The first video games'),
    };
  } else {
    const sequence = pick(random, SEQUENCES);
    round = { kind: 'order', title, tries: 3, shown: [], ...sequence };
  }
  let shown = shuffle(random, round.items);
  while (shown.every((item, index) => item === round.items[index])) shown = shuffle(random, round.items);
  return { ...round, shown };
}

interface TuneSetup {
  reference: number;
  referenceDistance: number;
  range: [number, number];
  fastest: number;
  noun: string;
  prompt: (target: number) => string;
  brief: string;
  lesson?: Base['lesson'];
}

const TUNES: Record<TuneScene, TuneSetup> = {
  jump: {
    reference: 300, referenceDistance: 50, range: [80, 150], fastest: 540, noun: 'Jump height',
    prompt: (target) => `At 300 px/s the robot jumps 50 px high. How fast must it jump to reach the coin, ${target} px up?`,
    brief: 'The dashed line shows the 300 px/s jump. Gravity is the same on every try.',
  },
  throw: {
    reference: 200, referenceDistance: 80, range: [150, 380], fastest: 460, noun: 'Throw distance',
    prompt: (target) => `Thrown at 200 px/s, the ball lands 80 px away. How fast must it go to land in the basket, ${target} px away?`,
    brief: 'The dashed line shows the 200 px/s throw. The angle is always 45° and gravity is the same on every try.',
  },
  slide: {
    reference: 180, referenceDistance: 60, range: [140, 380], fastest: 480, noun: 'Stopping distance',
    prompt: (target) => `Sliding at 180 px/s, the robot stops after 60 px. How fast must it start to stop at the flag, ${target} px away?`,
    brief: 'The dashed line shows the 180 px/s slide. The ice slows the robot at the same rate on every try.',
    lesson: lesson('acceleration-and-friction', 'Acceleration and friction'),
  },
};

function tuneRound(random: Random): Round {
  const scene = pick(random, Object.keys(TUNES) as TuneScene[]);
  const { reference, referenceDistance, range, fastest, noun, prompt, brief, lesson: link } = TUNES[scene];
  const target = between(random, ...range);
  const ratio = target / referenceDistance;
  const answer = reference * Math.sqrt(ratio);
  return {
    kind: 'tune', title: 'Tune it', tries: 3, scene, reference, referenceDistance, target, fastest, noun, brief, lesson: link,
    prompt: prompt(target),
    hint: `Twice the speed goes four times as far, and three times the speed goes nine times as far. Here the target is about ${ratio.toFixed(1)} times as far.`,
    explain: `${noun} grows with the square of the speed. The target is ${formatNumber(ratio)} times as far as the dashed line, so the speed is √${formatNumber(ratio)} ≈ ${formatNumber(Math.sqrt(ratio))} times ${reference}: about ${Math.round(answer)} px/s.`,
  };
}

export function buildPuzzle(day: number, pool: PoolQuestion[]): Round[] {
  const random = seeded(Math.imul(day, 2654435761));
  return [lookRound(random), estimateRound(random), quizRound(day, random, pool), orderRound(random), tuneRound(random)];
}

export const gradeSolved = (attempt: number, tries: number): Grade => (attempt < tries ? 2 : 1);

export function checkEstimate(round: { answer: number; exact: boolean }, guess: number) {
  const off = Math.abs(guess - round.answer);
  if (round.exact) return { solved: Math.round(guess) === round.answer, close: off <= 1 };
  return { solved: off <= round.answer * 0.1, close: off <= round.answer * 0.3 };
}

type Tune = Extract<Round, { kind: 'tune' }>;

export const tuneDistance = (round: Tune, speed: number) => round.referenceDistance * (speed / round.reference) ** 2;

const TRAVEL: Record<TuneScene, number> = { jump: 4, throw: Math.SQRT2, slide: 2 };

export const tuneSeconds = (round: Tune, speed: number) => (TRAVEL[round.scene] * speed * round.referenceDistance) / round.reference ** 2;

export function checkTune(round: Tune, speed: number) {
  const error = Math.abs(tuneDistance(round, speed) - round.target) / round.target;
  return { solved: error <= 0.07, close: error <= 0.2 };
}
