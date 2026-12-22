const LORE := "res://scenes/quests/lore_quests"
const SCHOOLS := "res://scenes/quests/story_quests"
const FIGHT := LORE + "/quest_001/2_ink_combat/ink_combat_round_3.tscn"
const SEQUENCE_FIGHT := LORE + "/song_sanctuary_3/1_ink_drinker_levels/ink_combat_round_6.tscn"

# ---------------------------------------------------------------- the game

func gs() -> Node:
	return get_node("/root/GameState")

func player() -> Node:
	return get_tree().get_first_node_in_group(&"player")

func level() -> Node:
	return get_tree().current_scene

func mode() -> int:
	var p = player()
	return p.mode if p else -1

## Enter a level the way play does: its quest is running, the powers are learned, the opening talk is over.
func enter(path: String, talk_over := true) -> void:
	gs().guess_quest(path)
	for a in [Enums.PlayerAbilities.ABILITY_A, Enums.PlayerAbilities.ABILITY_B]:
		gs().player.set_ability(a, true)
	gs().scene = PerSceneState.new(path)
	gs().scene.intro_dialogue_shown = talk_over
	get_node("/root/SceneSwitcher").change_to_file(path)
	await settle()

func settle(wait := 1.0) -> void:
	await get_tree().process_frame
	await get_tree().process_frame
	await get_tree().physics_frame
	await seconds(wait)

## Until `test` says yes, or `limit` seconds of play. Counts drawn frames, so that a pause does not stop it.
func until(test: Callable, limit: float) -> bool:
	var left := limit
	while left > 0.0:
		if test.call():
			return true
		await get_tree().process_frame
		left -= 1.0 / float(str(args.get("fps", "60")))
	return false

func key(code: Key, pressed: bool) -> void:
	var e := InputEventKey.new()
	e.physical_keycode = code
	e.keycode = code
	e.pressed = pressed
	Input.parse_input_event(e)

func pad(button: JoyButton, pressed: bool) -> void:
	var e := InputEventJoypadButton.new()
	e.button_index = button
	e.pressed = pressed
	e.pressure = 1.0 if pressed else 0.0
	Input.parse_input_event(e)

func press_dodge(from_pad := false) -> void:
	if from_pad:
		pad(JOY_BUTTON_X, true)
	else:
		key(KEY_C, true)
	await ticks(2)
	if from_pad:
		pad(JOY_BUTTON_X, false)
	else:
		key(KEY_C, false)

func xy(v: Vector2) -> Array:
	return [snappedf(v.x, 0.1), snappedf(v.y, 0.1)]

## The enemies stay on the scene and hold still, so that only the blobs of the check fly. One fight has a moth
## that hunts the player.
func hold_fire() -> void:
	for e in level().find_children("*", "CharacterBody2D", true, false):
		var s: Script = e.get_script()
		if e.is_in_group(&"throwing_enemy") or (s and s.resource_path.contains("/enemies/")):
			e.process_mode = Node.PROCESS_MODE_DISABLED
	for b in group(&"projectiles"):
		b.queue_free()
	await ticks(3)

func blob_scene() -> PackedScene:
	for e in group(&"throwing_enemy"):
		if e.projectile_scene:
			return e.projectile_scene
		for s in e.projectile_scene_for_label.values():
			return s
	return load("res://scenes/game_elements/props/projectile/ink_blob_projectile.tscn")

func blob(at: Vector2, direction: Vector2, speed := 30.0, label := "???", life := 5.0) -> Node:
	var b = blob_scene().instantiate()
	b.direction = direction
	b.speed = speed
	b.label = label
	b.duration = life
	b.position = at
	level().add_child(b)
	b.global_position = at
	return b

func hit_centre() -> Vector2:
	return player().global_position + Vector2(0, -28)

## One blob from the side, and long enough for its effect to be over.
func splash(side := Vector2.LEFT, wait := 2.0) -> bool:
	var b := blob(hit_centre() + side * 90.0, -side)
	var hit := await until(func(): return not is_instance_valid(b) or b.is_queued_for_deletion(), 1.5)
	if is_instance_valid(b):
		b.queue_free()
	await seconds(wait)
	return hit

# ---------------------------------------------------------------- what is on the screen

const LOOKS := [&"visible", &"text", &"texture", &"frame", &"animation", &"value", &"region_rect", &"size", &"modulate", &"self_modulate", &"color", &"scale", &"polygon", &"flip_h", &"max_value", &"region"]

func _look(n: Node, into: Dictionary) -> void:
	if n is CanvasLayer and not n.visible:
		return
	if n is CanvasItem:
		if not n.visible:
			return
		var parts := {}
		for p in LOOKS:
			if p in n:
				var v = n.get(p)
				if v is Resource:
					v = v.resource_path + str(v.get("region") if v is AtlasTexture else v.get_instance_id())
				parts[p] = str(v)
		var s: Script = n.get_script()
		if s and n.has_method("_draw"):
			for p in s.get_script_property_list():
				if p.usage & PROPERTY_USAGE_SCRIPT_VARIABLE and p.type in [TYPE_BOOL, TYPE_INT, TYPE_FLOAT, TYPE_STRING]:
					parts[p.name] = str(n.get(p.name))
		into[str(n.get_path())] = parts
	for c in n.get_children(true):
		_look(c, into)

## Everything drawn over the level and on the player, reduced to what holds still for a second.
func screen(roots := []) -> Dictionary:
	if roots.is_empty():
		for c in get_tree().root.get_children():
			if c != level() and c != self:
				roots.append(c)
		if player():
			roots.append(player())
		for c in level().find_children("*", "CanvasLayer", true, false):
			roots.append(c)
	var first := {}
	for r in roots:
		if is_instance_valid(r):
			_look(r, first)
	for i in 12:
		await ticks(5)
		var now := {}
		for r in roots:
			if is_instance_valid(r):
				_look(r, now)
		for path in first.keys():
			if not now.has(path):
				first.erase(path)
				continue
			for p in first[path].keys():
				if now[path].get(p) != first[path][p]:
					first[path].erase(p)
	return first

## What differs between two screens, counting only what held still in both.
func differs(a: Dictionary, b: Dictionary) -> Array:
	var found := []
	for path in a:
		if not b.has(path):
			found.append("- " + path)
			continue
		for p in a[path]:
			if b[path].has(p) and b[path][p] != a[path][p]:
				found.append("%s %s" % [path, p])
	for path in b:
		if not a.has(path):
			found.append("+ " + path)
	return found

# ---------------------------------------------------------------- walking and dodging

## The distance from the start after every tick, while `during` runs.
func trace(count: int) -> Array:
	var p = player()
	var from: Vector2 = p.global_position
	var found := []
	for i in count:
		await ticks(1)
		found.append(snappedf(p.global_position.distance_to(from), 0.1))
	return found

func pace(action: StringName, run := false) -> float:
	if run:
		hold(&"running")
	hold(action)
	await ticks(15)
	var from: Vector2 = player().global_position
	await ticks(30)
	var there: float = player().global_position.distance_to(from) * 2.0
	release(action)
	if run:
		release(&"running")
	await ticks(30)
	return snappedf(there, 0.1)

func scenario_moves() -> void:
	await enter(FIGHT)
	await hold_fire()
	var p = player()
	var home: Vector2 = p.global_position
	out["walk"] = await pace(&"move_left")
	p.global_position = home
	out["run"] = await pace(&"move_left", true)
	p.global_position = home
	await ticks(5)
	# Repel sends a blob away again.
	var b := blob(hit_centre() + Vector2.LEFT * 110.0, Vector2.RIGHT, 20.0)
	hold(&"repel")
	var back := false
	for i in 60:
		await ticks(1)
		if is_instance_valid(b) and b.linear_velocity.x < -50.0:
			back = true
	release(&"repel")
	out["repel"] = back

func _dart(action: StringName, from_pad := false, count := 60) -> Dictionary:
	if action:
		hold(action)
		await ticks(3)
	var p = player()
	var from: Vector2 = p.global_position
	press_dodge(from_pad)
	var far := await trace(count)
	var way: Vector2 = p.global_position - from
	if action:
		release(action)
	await seconds(1.0)
	var fastest := 0.0
	for i in range(3, far.size()):
		fastest = maxf(fastest, (far[i] - far[i - 3]) * 20.0)
	return {"far": far.back(), "fastest": snappedf(fastest, 1), "still": far.back() - far[count - 6] < 1.0, "way": xy(way.normalized())}

func scenario_dodge() -> void:
	await enter(FIGHT)
	await hold_fire()
	var p = player()
	var home: Vector2 = p.global_position
	out["key"] = await _dart(&"")
	p.global_position = home
	await ticks(3)
	out["again"] = await _dart(&"")
	p.global_position = home
	out["pad"] = await _dart(&"", true)
	p.global_position = home
	out["up"] = await _dart(&"move_up", false, 20)
	p.global_position = home
	out["left"] = await _dart(&"move_left", false, 20)
	p.global_position = home
	# Standing still after a step to the left: the player faces left.
	out["facing"] = await _dart(&"")
	p.global_position = home
	await seconds(1.0)
	# Hammering the key must not turn into flying.
	var fast := 0
	var last: Vector2 = p.global_position
	for i in 180:
		if i % 6 == 0:
			key(KEY_C, true)
		if i % 6 == 3:
			key(KEY_C, false)
		await ticks(1)
		if p.global_position.distance_to(last) * 60.0 > 520.0:
			fast += 1
		if p.global_position.distance_to(home) > 100.0:
			# There is no wall in the way.
			p.global_position = home
		last = p.global_position
	out["hammered"] = snappedf(fast / 180.0, 0.01)
	await seconds(1.0)
	p.global_position = home
	await ticks(3)
	out["walk_after"] = await pace(&"move_left")
	p.global_position = home

func scenario_dodge_edges() -> void:
	await enter(FIGHT)
	await hold_fire()
	var p = player()
	var home: Vector2 = p.global_position
	var edges := []
	for way in [&"move_up", &"move_down", &"move_right", &"move_left"]:
		var axis: Vector2 = {&"move_up": Vector2.UP, &"move_down": Vector2.DOWN, &"move_right": Vector2.RIGHT, &"move_left": Vector2.LEFT}[way]
		p.global_position = home
		await ticks(3)
		hold(way)
		await seconds(4.0)
		release(way)
		await seconds(0.5)
		var edge: Vector2 = p.global_position
		p.global_position = edge - axis * 60.0
		await ticks(5)
		hold(way)
		await press_dodge()
		await ticks(40)
		release(way)
		await seconds(0.7)
		var beyond: float = (p.global_position - edge).dot(axis)
		# Against it, straight away.
		hold(way)
		await press_dodge()
		await ticks(40)
		release(way)
		await seconds(0.7)
		beyond = maxf(beyond, (p.global_position - edge).dot(axis))
		edges.append({"way": str(way), "edge": xy(edge), "beyond": snappedf(beyond, 0.1)})
	out["edges"] = edges
	# While somebody talks, at the start of the round before this one.
	await enter(LORE + "/quest_001/2_ink_combat/ink_combat_round_2.tscn", false)
	p = player()
	out["talking"] = mode() == 1
	var from: Vector2 = p.global_position
	await press_dodge()
	await seconds(0.7)
	out["moved_in_talk"] = snappedf(p.global_position.distance_to(from), 0.1)

# ---------------------------------------------------------------- ink

func scenario_ink() -> void:
	await enter(FIGHT)
	await hold_fire()
	var p = player()
	var home: Vector2 = p.global_position
	var screens := [await screen()]
	var hits := 0
	for i in 6:
		p.global_position = home
		await ticks(2)
		await splash(Vector2.LEFT if i % 2 == 0 else Vector2.RIGHT, 0.4)
		hits += 1
		if not is_instance_valid(p) or p.mode == 2:
			break
		await seconds(1.6)
		if hits < 3:
			screens.append(await screen())
	out["hits_to_fall"] = hits if (not is_instance_valid(p) or p.mode == 2) else -1
	out["seen_1"] = differs(screens[0], screens[1]).slice(0, 6) if screens.size() > 1 else []
	out["seen_2"] = differs(screens[1], screens[2]).slice(0, 6) if screens.size() > 2 else []
	out["restarted"] = await until(func(): return player() != null and player() != p and mode() == 0, 12.0)
	if not out["restarted"]:
		return
	await seconds(1.5)
	await hold_fire()
	# Full again: two hits do not bring the player down. Two blobs at once are one hit.
	p = player()
	home = p.global_position
	var b1 := blob(hit_centre() + Vector2(-90, -8), Vector2.RIGHT)
	var b2 := blob(hit_centre() + Vector2(90, 8), Vector2.LEFT)
	await seconds(2.5)
	p.global_position = home
	await ticks(2)
	await splash()
	out["after_pair_and_one"] = mode()
	p.global_position = home
	await splash(Vector2.LEFT, 0.5)
	out["third"] = mode()

## Straight through a hanging blob, with the dodge. And the same way on foot, so the blob is known to hurt.
func scenario_through() -> void:
	await enter(FIGHT)
	await hold_fire()
	var p = player()
	var home: Vector2 = p.global_position
	var free := await _dart(&"")
	out["far"] = free["far"]
	p.global_position = home
	p.velocity = Vector2.ZERO
	await seconds(1.0)
	var before: Dictionary = await screen()
	var reached: float = clampf(free["far"], 60.0, 400.0)
	var facing := Vector2.LEFT if p.player_sprite.flip_h else Vector2.RIGHT
	for i in 4:
		p.global_position = home
		await ticks(3)
		var b := blob(hit_centre() + facing * reached * 0.45, Vector2.ZERO, 0.0, "???", 9.0)
		await ticks(2)
		press_dodge()
		var last: Vector2 = p.global_position
		var fast := false
		for t in 40:
			await ticks(1)
			var v: float = p.global_position.distance_to(last) * 60.0
			last = p.global_position
			if v > 350.0:
				fast = true
			elif fast:
				break
		if is_instance_valid(b):
			b.queue_free()
		await seconds(1.5)
		if mode() != 0:
			break
	out["mode"] = mode()
	p.global_position = home
	await seconds(1.0)
	out["seen"] = differs(before, await screen()).slice(0, 6)

# ---------------------------------------------------------------- leaving a level with the thread on a needle

const NEEDLES := LORE + "/quest_002/2_grappling_hook/grappling_hook_needles.tscn"
const WAYS := {&"move_up": Vector2.UP, &"move_down": Vector2.DOWN, &"move_right": Vector2.RIGHT, &"move_left": Vector2.LEFT}

## Whether the player can stand at `at`.
func _is_free(at: Vector2) -> bool:
	var p = player()
	var body: CollisionShape2D = p.get_node("CollisionShape2D")
	var q := PhysicsShapeQueryParameters2D.new()
	q.shape = body.shape
	q.transform = body.global_transform.translated(at - p.global_position)
	q.collision_mask = p.collision_mask
	q.exclude = [p.get_rid()]
	return p.get_world_2d().direct_space_state.intersect_shape(q, 1).is_empty()

## Throw the thread at a needle, with the keys, and leave it there. The player is slow while it hangs there. A pin
## would not do: it pulls the player, and the thread is gone again. Returns how fast the player walks meanwhile.
## `caught` counts the throws that worked, because without them the other numbers say nothing.
func _catch_needle() -> float:
	await enter(NEEDLES)
	Settings.keyboard_only = true
	var p = player()
	var up_down := [&"move_down", &"move_up"]
	var sides := [
		[Vector2(130, 0), &"aim_left", up_down],
		[Vector2(-130, 0), &"aim_right", up_down],
		[Vector2(0, 130), &"aim_up", [&"move_left", &"move_right"]],
	]
	for needle in level().find_children("HookableNeedle*", "", true, false):
		if not needle.is_visible_in_tree():
			continue
		for side in sides:
			var at: Vector2 = needle.global_position + side[0]
			for way in side[2]:
				var along: Vector2 = WAYS[way]
				if not range(10).all(func(k): return _is_free(at + along * 9.0 * k)):
					continue
				p.global_position = at
				await seconds(0.3)
				hold(side[1])
				await seconds(0.3)
				await tap(&"throw")
				release(side[1])
				await seconds(0.6)
				var hooked: Array = p.player_hook.areas_hooked
				if hooked.size() == 1 and is_instance_valid(hooked[0]) and not p.player_hook.pulling:
					out["caught"] = int(out.get("caught", 0)) + 1
					return await pace(way)
	return 0.0

func scenario_pace() -> void:
	out["hooked"] = await _catch_needle()
	# Out through the pause menu, like somebody who has had enough of the needles.
	await tap(&"pause")
	await until(func(): return get_tree().paused, 1.0)
	get_node("/root/PauseOverlay").abandon_quest_button.pressed.emit()
	await until(func(): return level() != null and level().scene_file_path != NEEDLES, 6.0)
	await seconds(1.0)
	await enter(FIGHT)
	await hold_fire()
	var home: Vector2 = player().global_position
	out["walk_after_menu"] = await pace(&"move_left")
	player().global_position = home
	out["run_after_menu"] = await pace(&"move_left", true)
	# Coming apart with the thread on the needle.
	await _catch_needle()
	var p = player()
	p.defeat()
	await until(func(): return player() != null and player() != p and mode() == 0, 12.0)
	await seconds(1.0)
	var after_fall := 0.0
	for way in WAYS:
		# Something may stand next to the start.
		after_fall = maxf(after_fall, await pace(way))
	out["walk_after_fall"] = after_fall
	# Straight into another level.
	await _catch_needle()
	await enter(FIGHT)
	await hold_fire()
	out["walk_after_door"] = await pace(&"move_left")
	# Back to the title, and into another level from there.
	await _catch_needle()
	await tap(&"pause")
	await until(func(): return get_tree().paused, 1.0)
	get_node("/root/PauseOverlay").find_child("TitleScreenButton").pressed.emit()
	out["title"] = await until(title, 10.0)
	await enter(FIGHT)
	await hold_fire()
	out["walk_after_title"] = await pace(&"move_left")

# ---------------------------------------------------------------- guards

const TUTORIAL_STEALTH := LORE + "/quest_000/2_stealth/tutorial_stealth.tscn"
const MUSICIAN_STEALTH := LORE + "/quest_001/3_stealth_level/stealth_level.tscn"
const SANCTUARY_STEALTH := LORE + "/song_sanctuary_2/1_stealth_sequence_combo/stealth_sequence_combo.tscn"

func guard(starts_with: String) -> Node:
	for g in group(&"guard_enemy"):
		if str(g.name).begins_with(starts_with + "-") or str(g.name) == starts_with:
			return g
	return null

## A guard that stands at `at` and looks at the player, who stands at `spot`. How long until the player is caught?
func _stare(path: String, who: String, at: Vector2, spot: Vector2, limit := 5.0) -> Dictionary:
	await enter(path)
	for g in group(&"guard_enemy"):
		if g != guard(who):
			g.process_mode = Node.PROCESS_MODE_DISABLED
	var g = guard(who)
	var p = player()
	g.patrol_path = null
	g.global_position = at
	g.velocity = Vector2.ZERO
	g.detection_area.rotation = at.angle_to_point(spot)
	p.global_position = spot
	var caught := await until(func(): return not is_instance_valid(p) or p.mode == 2, limit)
	return {"caught": caught, "moved": snappedf(p.global_position.distance_to(spot), 0.1) if is_instance_valid(p) else -1.0}

func scenario_guards() -> void:
	# In the open: caught, and back at the start.
	await enter(MUSICIAN_STEALTH)
	var start: Vector2 = player().global_position
	var seen := await _stare(MUSICIAN_STEALTH, "Guard2", Vector2(1760, 97), Vector2(1960, 110))
	out["open"] = seen["caught"]
	var p = player()
	out["back"] = await until(func(): return player() != null and player() != p and mode() == 0, 12.0)
	await seconds(0.5)
	out["back_at"] = snappedf(player().global_position.distance_to(start), 1)
	# The round itself, on its own, past both ends.
	await enter(SANCTUARY_STEALTH)
	var g = guard("Guard1")
	var far := Vector2(792, 2016)
	out["round"] = await until(func(): return g.global_position.distance_to(far) < 30.0, 12.0)

func scenario_cover() -> void:
	out["tutorial"] = await _stare(TUTORIAL_STEALTH, "Guard-Looping", Vector2(1312, 352), Vector2(1532, 352))
	out["stones_a"] = await _stare(MUSICIAN_STEALTH, "Guard3", Vector2(2599, 611), Vector2(2409, 501))
	out["stones_b"] = await _stare(MUSICIAN_STEALTH, "Guard4", Vector2(2503, 793), Vector2(2659, 883))
	out["open"] = await _stare(MUSICIAN_STEALTH, "Guard4", Vector2(2503, 793), Vector2(2690, 780))

## Where a guard goes when the player is behind its back, walking, running or dodging from `from` to `to`.
func _noise(path: String, who: String, at: Vector2, from: Vector2, to: Vector2, how: String, watch := 8.0) -> Dictionary:
	await enter(path)
	var g = guard(who)
	var p = player()
	var hide: Vector2 = p.global_position
	var before: Vector2 = g.global_position
	# The guard comes by, on the way that its round takes there.
	for i in 1500:
		await ticks(1)
		if g.global_position.distance_to(at) < 8.0:
			break
	# Blind while the noise lasts, so that only the ears count. A guard that turns round would see the player.
	var eyes := [g.get_node("%DetectionArea"), g.get_node("InstantDetectionArea")]
	for e in eyes:
		e.monitoring = false
	p.global_position = from
	p.velocity = Vector2.ZERO
	await ticks(2)
	var way := (to - from).normalized()
	var actions := []
	if absf(way.x) > 0.4:
		actions.append(&"move_right" if way.x > 0.0 else &"move_left")
	if absf(way.y) > 0.4:
		actions.append(&"move_down" if way.y > 0.0 else &"move_up")
	if how == "stand":
		actions.clear()
	for a in actions:
		hold(a)
	if how == "run":
		hold(&"running")
	elif how == "dodge":
		press_dodge()
	await ticks(24)
	for a in actions:
		release(a)
	if how == "run":
		release(&"running")
	var ended: Vector2 = p.global_position
	await ticks(3)
	var caught: bool = p.mode == 2
	p.global_position = hide
	p.velocity = Vector2.ZERO
	await ticks(3)
	for e in eyes:
		e.monitoring = true
	var path_taken := []
	var nearest := INF
	for i in int(watch * 6.0):
		await ticks(10)
		path_taken.append(g.global_position)
		nearest = minf(nearest, Geometry2D.get_closest_point_to_segment(g.global_position, from, ended).distance_to(g.global_position))
	return {"path": path_taken, "nearest": snappedf(nearest, 1), "caught": caught or p.mode == 2, "guard": g, "ran": snappedf(from.distance_to(ended), 1)}

## The largest distance between two rounds of the same guard.
func _apart(a: Array, b: Array) -> float:
	var most := 0.0
	for i in mini(a.size(), b.size()):
		most = maxf(most, a[i].distance_to(b[i]))
	return snappedf(most, 1)

func _hearing(path: String, who: String, at: Vector2, from: Vector2, to: Vector2, ways: Array) -> Dictionary:
	var quiet := await _noise(path, who, at, from, to, "stand")
	var found := {}
	for how in ["walk"] + ways:
		var loud := await _noise(path, who, at, from, to, how)
		found[how] = {"apart": _apart(quiet["path"], loud["path"]), "nearest": loud["nearest"], "caught": loud["caught"], "ran": loud["ran"]}
	return found

func scenario_hearing() -> void:
	var at := Vector2(437, 2009)
	var from := Vector2(407, 1909)
	var to := Vector2(237, 1906)
	out["near"] = await _hearing(SANCTUARY_STEALTH, "Guard1", at, from, to, ["run", "dodge"])
	# Back on the round after a look: both ends of it again.
	var loud := await _noise(SANCTUARY_STEALTH, "Guard1", at, from, to, "run", 1.0)
	var g = loud["guard"]
	await seconds(6.0)
	var a := await until(func(): return g.global_position.distance_to(Vector2(1069, 2018)) < 40.0, 40.0)
	var b := await until(func(): return g.global_position.distance_to(Vector2(199, 2005)) < 40.0, 40.0)
	out["back_on_round"] = a and b

func scenario_hearing_far() -> void:
	# The other end of the level, by the entrance.
	var at := Vector2(437, 2009)
	out["far"] = await _hearing(SANCTUARY_STEALTH, "Guard1", at, Vector2(-480, 2224), Vector2(-650, 2224), ["run", "dodge"])

func scenario_early_levels() -> void:
	out["musician"] = await _hearing(MUSICIAN_STEALTH, "Guard2", Vector2(2019, 291), Vector2(2149, 251), Vector2(2149, 81), ["run", "dodge"])
	out["tutorial"] = await _hearing(TUTORIAL_STEALTH, "Guard", Vector2(1312, 1056), Vector2(1190, 1040), Vector2(1020, 1040), ["run", "dodge"])

func scenario_school_guards() -> void:
	out["eldrune"] = await _hearing(SCHOOLS + "/eldrune/1_stealth/eldrune_stealth.tscn", "Guard3", Vector2(1482, 1381), Vector2(1611, 1339), Vector2(1610, 1170), ["run"])

## What can be seen on a guard, and right next to it: signs, marks, bars.
func _signs(g: Node2D) -> Dictionary:
	var found := {}
	for n in level().find_children("*", "CanvasItem", true, false):
		var item := n as CanvasItem
		if not item.is_visible_in_tree() or n is TileMapLayer or n is Light2D or n is GPUParticles2D:
			continue
		var inside := g.is_ancestor_of(n)
		if not inside and (n.get_class() == "Node2D" or n is CollisionShape2D or n is Area2D or n is CollisionObject2D):
			continue
		var at: Vector2 = n.global_position
		if inside or (at.distance_to(g.global_position + Vector2(0, -40)) < 130.0 and n.get("size") != get_viewport().get_visible_rect().size):
			var text = n.get("text")
			var picture = n.get("texture")
			found[str(n.get_path())] = [str(text) if text else "", picture.resource_path + str(picture.get("region")) if picture is Texture2D else ""]
	return found

func _new_signs(before: Dictionary, now: Dictionary) -> Array:
	var found := []
	for path in now:
		if not before.has(path):
			found.append("+ " + path)
		elif before[path] != now[path]:
			found.append("~ " + path)
	return found

func scenario_heard_sign() -> void:
	var at := Vector2(437, 2009)
	var from := Vector2(407, 1909)
	var to := Vector2(237, 1906)
	var quiet := await _noise(SANCTUARY_STEALTH, "Guard1", at, from, to, "walk", 0.4)
	var calm := {}
	# A round has two looks, walking and waiting. Both count as calm.
	for i in 40:
		calm.merge(_signs(quiet["guard"]))
		await ticks(12)
	var loud := await _noise(SANCTUARY_STEALTH, "Guard1", at, from, to, "run", 0.2)
	var g = loud["guard"]
	var seen := {}
	for i in 30:
		for s in _new_signs(calm, _signs(g)):
			seen[s] = seen.get(s, 0) + 1
		await ticks(3)
	out["seen"] = seen
	await seconds(5.0)
	await until(func(): return g.global_position.distance_to(Vector2(1069, 2018)) < 40.0, 40.0)
	await until(func(): return g.global_position.distance_to(Vector2(199, 2005)) < 40.0, 40.0)
	await seconds(1.0)
	var left := {}
	for i in 10:
		for s in _new_signs(calm, _signs(g)):
			left[s] = left.get(s, 0) + 1
		await ticks(6)
	out["left"] = left

# ---------------------------------------------------------------- jars

var _won := false

func _watch_win() -> void:
	_won = false
	for n in level().find_children("*", "Node", true, false):
		if n is FillGameLogic:
			n.goal_reached.connect(func(): _won = true)

func jar(label: String) -> Node:
	for b in group(&"filling_barrels"):
		if b.label == label and not b.is_queued_for_deletion():
			return b
	return null

## Throw blobs of the right colour at a jar until `times` of them have hit it. One that misses is thrown again
## from another side.
func fill(label: String, times := 3) -> void:
	var hits := 0
	for i in times * 4:
		var b := jar(label)
		if b == null or hits >= times:
			break
		var side: Vector2 = [Vector2.DOWN, Vector2.LEFT, Vector2.RIGHT, Vector2.UP][(i - hits) % 4]
		var target: Vector2 = b.get_node("%HitBoxCollisionShape2D").global_position
		var shot := blob(target + side * 85.0, -side, 40.0, label, 3.0)
		shot.can_hit_player = false
		if await until(func(): return not is_instance_valid(shot) or shot.is_queued_for_deletion(), 0.7):
			hits += 1
		else:
			shot.queue_free()
		await seconds(0.3)
	await seconds(2.0)

func come_apart() -> bool:
	var p = player()
	p.defeat()
	var again := await until(func(): return player() != null and player() != p and mode() == 0, 14.0)
	await seconds(0.7)
	return again

## The colours that the drinkers still throw.
func _colours() -> Array:
	var found := {}
	for i in 30:
		for e in group(&"throwing_enemy"):
			var had := group(&"projectiles")
			e.shoot_projectile_at(player())
			for b in group(&"projectiles"):
				if b not in had:
					found[b.label] = true
					b.queue_free()
		await ticks(1)
	return found.keys()

func _jars(path: String, order: Array, one_by_one := false) -> Dictionary:
	var found := {}
	await enter(path)
	await hold_fire()
	_watch_win()
	await fill(order[0])
	await fill(order[1], 1)
	found["again"] = await come_apart()
	await hold_fire()
	_watch_win()
	found["colours"] = await _colours()
	if one_by_one:
		# The last jar is closed until the one before it is full.
		await fill(order[2])
		found["in_order"] = jar(order[2]) != null
	await fill(order[1])
	found["early"] = _won
	await fill(order[2])
	found["won"] = _won
	return found

func scenario_jars() -> void:
	out["fight"] = await _jars(FIGHT, ["Cyan", "Magenta", "Yellow"])

func scenario_jars_in_order() -> void:
	out["fight"] = await _jars(SEQUENCE_FIGHT, ["Cyan", "Magenta", "Yellow"], true)

func scenario_jars_apart() -> void:
	# A full jar in one round is not a full jar in the next one.
	await enter(LORE + "/quest_001/2_ink_combat/ink_combat_round_2.tscn")
	await hold_fire()
	await fill("Magenta")
	get_node("/root/SceneSwitcher").change_to_file(FIGHT)
	await settle()
	await hold_fire()
	_watch_win()
	await fill("Cyan")
	await fill("Yellow")
	out["won_without"] = _won
	await fill("Magenta")
	out["won_with"] = _won
	# The same fight from the start of the quest.
	await enter(FIGHT)
	await hold_fire()
	await fill("Cyan")
	await enter(FIGHT)
	await hold_fire()
	_watch_win()
	await fill("Magenta")
	await fill("Yellow")
	out["won_fresh"] = _won

func title() -> bool:
	return level() != null and level().scene_file_path.ends_with("title_screen.tscn")

func to_title() -> bool:
	var there := await until(title, 15.0)
	await seconds(1.5)
	return there

func menu() -> Node:
	return level().get_node("%MainMenu")

## From the title into a level, with the progress on disk from here on.
func play(path: String) -> void:
	menu().start_button.pressed.emit()
	await until(func(): return player() != null, 10.0)
	await seconds(1.5)
	var quest_path := path.get_base_dir()
	while not ResourceLoader.exists(quest_path + "/quest.tres"):
		quest_path = quest_path.get_base_dir()
	gs().set_quest(load(quest_path + "/quest.tres"))
	for a in [Enums.PlayerAbilities.ABILITY_A, Enums.PlayerAbilities.ABILITY_B]:
		gs().player.set_ability(a, true)
	get_node("/root/SceneSwitcher").change_to_file(path)
	gs().scene.intro_dialogue_shown = true
	await settle()

func scenario_quit() -> void:
	out["title"] = await to_title()
	await play(FIGHT)
	await hold_fire()
	await fill("Cyan")
	await seconds(1.0)
	get_tree().root.propagate_notification(NOTIFICATION_WM_CLOSE_REQUEST)
	await seconds(0.2)

func scenario_continue() -> void:
	out["title"] = await to_title()
	out["can_continue"] = menu().continue_button.visible
	menu().continue_button.pressed.emit()
	out["there"] = await until(func(): return player() != null and level().scene_file_path == FIGHT, 10.0)
	await seconds(1.5)
	await hold_fire()
	_watch_win()
	await fill("Magenta")
	out["early"] = _won
	await fill("Yellow")
	out["won"] = _won

# ---------------------------------------------------------------- how a hit feels

## Something that glides far away, to tell when the whole game holds still.
func witness() -> RigidBody2D:
	var w := RigidBody2D.new()
	w.gravity_scale = 0.0
	w.linear_damp_mode = RigidBody2D.DAMP_MODE_REPLACE
	w.linear_velocity = Vector2(120, 0)
	w.collision_layer = 0
	w.collision_mask = 0
	w.position = Vector2(5000, 5000)
	var s := CollisionShape2D.new()
	s.shape = CircleShape2D.new()
	w.add_child(s)
	level().add_child(w)
	return w

## Hit the player from `side`. How long everything stood still, and how far the player was thrown.
func _strike(side: Vector2) -> Dictionary:
	var fps := float(str(args.get("fps", "60")))
	var p = player()
	var w := witness()
	await ticks(4)
	var from: Vector2 = p.global_position
	var b := blob(hit_centre() + side * 90.0, -side)
	var still := 0
	var hit := false
	var last := w.global_position.x
	var left := int(fps * 3.0)
	var after := int(fps * 1.0)
	while left > 0 and after > 0:
		await get_tree().process_frame
		left -= 1
		if not is_instance_valid(b) or b.is_queued_for_deletion():
			hit = true
		if hit:
			after -= 1
			if (w.global_position.x - last) * fps < 40.0:
				still += 1
		last = w.global_position.x
	w.queue_free()
	return {"hit": hit, "still": snappedf(still / fps, 0.001), "thrown": snappedf((p.global_position - from).dot(-side), 0.1), "aside": snappedf(absf((p.global_position - from).y), 0.1)}

func scenario_strike() -> void:
	await enter(FIGHT)
	await hold_fire()
	var home: Vector2 = player().global_position
	out["left"] = await _strike(Vector2.LEFT)
	await seconds(1.5)
	player().global_position = home
	out["right"] = await _strike(Vector2.RIGHT)
	await seconds(1.0)
	player().global_position = home
	out["walk_after"] = await pace(&"move_left")
	# The last hit must not leave the game standing still.
	var p = player()
	await splash()
	out["fell"] = not is_instance_valid(p) or p.mode == 2
	out["again"] = await until(func(): return player() != null and player() != p and mode() == 0, 14.0)
	await seconds(0.5)
	out["speed_of_time"] = Engine.time_scale
	out["walk_again"] = await pace(&"move_left")

# ---------------------------------------------------------------- the quests of the schools

func scenario_school() -> void:
	await enter(SCHOOLS + "/legends_without_name/2_combat/legends_without_name_combat.tscn")
	await hold_fire()
	var p = player()
	var home: Vector2 = p.global_position
	out["mode"] = p.mode
	var before := await screen()
	out["hints"] = _hints()
	for from_pad in [false, true]:
		var from: Vector2 = p.global_position
		await press_dodge(from_pad)
		await seconds(0.6)
		out["moved_pad" if from_pad else "moved_key"] = snappedf(p.global_position.distance_to(from), 0.1)
	home = p.global_position
	out["strike"] = await _strike(Vector2.RIGHT)
	var hits := 0
	for i in 5:
		if await splash(Vector2.RIGHT, 1.0):
			hits += 1
	out["hits"] = hits
	out["alive"] = is_instance_valid(p) and p.mode == 0
	out["pushed"] = snappedf(p.global_position.distance_to(home), 0.1) if is_instance_valid(p) else -1
	out["screen"] = differs(before, await screen()).slice(0, 6)

func scenario_school_own_guard() -> void:
	# A guard scene of their own, on the guard script of the game.
	await enter(SCHOOLS + "/legends_without_name/1_stealth/legends_without_name_stealth.tscn")
	var p = player()
	var g = group(&"guard_enemy")[0]
	p.global_position = g.global_position + Vector2(25, 0)
	out["caught"] = await until(func(): return not is_instance_valid(p) or p.mode == 2, 4.0)

# ---------------------------------------------------------------- hints, and playing with the fingers

func _hints() -> Array:
	var found := []
	for l in get_node("/root/HUD").input_hud.find_children("*", "", true, false):
		if (l is Label or l is TextureRect) and l.is_visible_in_tree():
			found.append(l.text if l is Label else "[" + str(l.name) + "]")
	return found

func scenario_hints() -> void:
	await enter(FIGHT)
	await hold_fire()
	out["main"] = _hints()
	await enter(SCHOOLS + "/legends_without_name/2_combat/legends_without_name_combat.tscn")
	await hold_fire()
	out["school"] = _hints()

func finger(at: Vector2, pressed: bool, index := 0) -> void:
	var e := InputEventScreenTouch.new()
	e.index = index
	e.position = at
	e.pressed = pressed
	Input.parse_input_event(e)

func slip(at: Vector2, by: Vector2) -> void:
	var e := InputEventScreenDrag.new()
	e.index = 0
	e.position = at + by
	e.relative = by
	Input.parse_input_event(e)

func _touch_darts(at: Vector2) -> float:
	var p = player()
	var from: Vector2 = p.global_position
	var last := from
	var fast := false
	finger(at, true)
	await ticks(3)
	finger(at, false)
	for i in 24:
		await ticks(1)
		if p.global_position.distance_to(last) * 60.0 > 520.0:
			fast = true
		last = p.global_position
	if get_tree().paused:
		await tap(&"pause")
	if not fast:
		return 0.0
	await seconds(0.8)
	return p.global_position.distance_to(from)

func scenario_touch() -> void:
	await enter(FIGHT)
	await hold_fire()
	Settings.touch_controls = true
	await seconds(0.5)
	var p = player()
	var home: Vector2 = p.global_position
	var screen_size := get_viewport().get_visible_rect().size
	out["screen"] = xy(screen_size)
	var spots := []
	for n in get_tree().root.find_children("*", "", true, false):
		if n is TouchScreenButton and n.is_visible_in_tree() and str(n.name) != "PauseButton":
			var shape: Shape2D = n.shape
			var centre: Vector2 = shape.get_rect().get_center() if shape else Vector2.ZERO
			if n.texture_normal and (shape == null or n.shape_centered):
				centre = n.texture_normal.get_size() / 2.0
			spots.append(n.get_global_transform_with_canvas() * centre)
		elif n is BaseButton and n.is_visible_in_tree():
			spots.append(n.get_global_rect().get_center())
	for y in range(6, -1, -1):
		for x in 13:
			var spot := Vector2(50 + x * (screen_size.x - 100) / 12.0, 50 + y * (screen_size.y - 100) / 6.0)
			if spot.x > 170 or spot.y > 170:
				spots.append(spot)
	var button = null
	for at in spots:
		p.global_position = home
		var far := await _touch_darts(at)
		if far > 0.0:
			button = at
			out["far"] = snappedf(far, 0.1)
			break
		await ticks(6)
	out["button"] = xy(button) if button != null else null
	if button == null:
		return
	# The thumb presses the button, and nothing else happens.
	var other := []
	p.player_hook.string_thrown.connect(func(): other.append("threw"))
	p.player_repel.repelling_changed.connect(func(on): if on: other.append("repelled"))
	for by in [Vector2.ZERO, Vector2(46, 0)]:
		p.global_position = home
		await seconds(1.2)
		finger(button, true)
		await ticks(4)
		if by:
			slip(button, by)
			await ticks(3)
		finger(button + by, false)
		await seconds(0.8)
	out["other"] = other
	# One thumb walks on the stick, the other one presses the button.
	var sticks := get_tree().root.find_children("*", "VirtualJoystick", true, false)
	if sticks.is_empty():
		return
	var stick: Vector2 = sticks[0].get_global_rect().get_center()
	p.global_position = home
	await seconds(1.2)
	finger(stick, true)
	slip(stick, Vector2(-90, 0))
	await ticks(20)
	var from: Vector2 = p.global_position
	out["walks"] = xy(from - home)
	finger(button, true, 1)
	var far := await trace(20)
	finger(button, false, 1)
	var fastest := 0.0
	for i in range(3, far.size()):
		fastest = maxf(fastest, (far[i] - far[i - 3]) * 20.0)
	out["both"] = {"fastest": snappedf(fastest, 1), "way": xy((p.global_position - from).normalized())}
	finger(stick + Vector2(-90, 0), false)

# ---------------------------------------------------------------- a long fight

func count_all(n: Node) -> int:
	var c := 1
	for k in n.get_children(true):
		c += count_all(k)
	return c

func scenario_long_fight() -> void:
	await enter(FIGHT)
	player().get_node("%HitBox").monitoring = false
	var thrown := [0]
	level().child_entered_tree.connect(func(n): if n is Projectile: thrown[0] += 1)
	await seconds(60.0)
	var counts := []
	for i in 5:
		var most := 0
		for k in 20:
			await seconds(2.5)
			most = maxi(most, count_all(get_tree().root))
		counts.append(most)
	out["nodes"] = counts
	out["thrown"] = thrown[0]
	out["mode"] = mode()

# ---------------------------------------------------------------- starting over, and the open day

func scenario_boot() -> void:
	out["title"] = await to_title()
	menu().start_button.pressed.emit()
	out["started"] = await until(func(): return player() != null and level().scene_file_path.contains("quest_000"), 12.0)
	await seconds(1.0)
	out["level"] = level().scene_file_path

func _clean() -> Dictionary:
	return {
		"powers": gs().player.abilities,
		"finished": gs().global.completed_quests.size(),
		"threads": gs().global.inventory.items.size(),
		"suspended": gs().global.suspended_quests.size(),
		"facts": gs().global.facts.size(),
		"zones": gs().global.unlocked_zones.size(),
	}

## A long evening of play, in short.
func _progress() -> void:
	gs().global.player.abilities = 17
	gs().player.abilities = 17
	gs().global.set_quest_completed_state(load(LORE + "/quest_001/quest.tres"), true)
	gs().global.unlocked_zones.append("Somewhere")
	gs().global.suspended_quests[LORE + "/quest_002/quest.tres"] = SuspendedQuestState.new(gs().quest, gs().scene)
	gs().save()

func scenario_new_game() -> void:
	await to_title()
	await play(FIGHT)
	_progress()
	await seconds(0.5)
	get_node("/root/PauseOverlay")._on_title_screen_button_pressed()
	get_tree().paused = false
	get_node("/root/PauseOverlay").visible = false
	await seconds(1.0)
	out["title"] = await to_title()
	out["can_continue"] = menu().continue_button.visible
	menu().start_button.pressed.emit()
	await until(func(): return player() != null, 12.0)
	await seconds(1.0)
	out["clean"] = _clean()

func scenario_after() -> void:
	out["title"] = await to_title()
	out["can_continue"] = menu().continue_button.visible
	out["clean"] = _clean()
	out["settings"] = _settings()

func _settings() -> Dictionary:
	return {"locale": Settings.get_locale(), "music": snappedf(Settings.get_volume("Music"), 0.01), "left_handed": Settings.left_handed, "large_text": Settings.large_text, "touch": Settings.touch_controls, "hud": Settings.show_input_hud}

func _change_settings() -> void:
	Settings.set_locale("es")
	Settings.set_volume("Music", 0.05)
	Settings.left_handed = true
	Settings.show_input_hud = false

func scenario_open_day() -> void:
	await to_title()
	out["settings_new"] = _settings()
	for round in 2:
		await play(FIGHT)
		_progress()
		_change_settings()
		await tap(&"move_left")
		key(KEY_A, true)
		await ticks(3)
		key(KEY_A, false)
		if round == 1:
			await tap(&"pause")
		var seen := {}
		await seconds_drawn(45.0)
		seen["early"] = title()
		seen["back"] = await until(title, 55.0)
		await seconds_drawn(3.0)
		seen["paused"] = get_tree().paused or get_node("/root/PauseOverlay").visible
		seen["can_continue"] = menu().continue_button.visible if title() else true
		seen["clean"] = _clean()
		seen["settings"] = _settings()
		out["round_%d" % round] = seen
		if not title():
			return

func seconds_drawn(amount: float) -> void:
	for i in int(amount * float(str(args.get("fps", "60")))):
		await get_tree().process_frame

func scenario_open_day_talk() -> void:
	await to_title()
	menu().start_button.pressed.emit()
	await until(func(): return player() != null, 10.0)
	await seconds(1.0)
	out["talking"] = mode() == 1
	key(KEY_A, true)
	await ticks(3)
	key(KEY_A, false)
	await seconds_drawn(45.0)
	out["early"] = title()
	out["back"] = await until(title, 55.0)

func scenario_open_day_busy() -> void:
	await to_title()
	await play(FIGHT)
	for i in 9:
		await seconds_drawn(15.0)
		key(KEY_A, true)
		await ticks(3)
		key(KEY_A, false)
		if title():
			break
	out["title"] = title()

func scenario_ordinary_day() -> void:
	await to_title()
	await play(FIGHT)
	await seconds_drawn(150.0)
	out["title"] = title()
	out["powers"] = gs().player.abilities
