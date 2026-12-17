set -e
mkdir -p scripts scenes assets/characters/knight
cat > project.godot <<'EOF'
config_version=5

[application]
config/name="Ashen Vale"
run/main_scene="res://scenes/level_01.tscn"
config/features=PackedStringArray("4.4", "Forward Plus")

[physics]
3d/default_gravity=18.0
common/physics_ticks_per_second=60

[rendering]
anti_aliasing/quality/msaa_3d=2
EOF
cat > assets/characters/knight/EXPORT_NOTES.md <<'EOF'
# Knight export notes

Exported from Blender 4.2 to `knight.glb` (glTF binary), 30 fps.

Rig: root, hips, spine, chest, neck, head,
thigh.L, shin.L, foot.L, toe.L, thigh.R, shin.R, foot.R, toe.R,
upper_arm.L/R, forearm.L/R, hand.L/R.
Feet rest 0.08 m above the root at the ankle.

All locomotion clips are exported in place: the root bone stays at the origin.
Distance is what the root covered in the source take before it was locked.

| clip      | frames | loop | distance per loop |
|-----------|--------|------|-------------------|
| idle      | 60     | yes  | -                 |
| walk      | 32     | yes  | 2.4 m (2 steps)   |
| run       | 22     | yes  | 3.6 m (2 steps)   |
| jump_air  | 12     | yes  | -                 |
| land      | 8      | no   | -                 |

Left foot contact in walk: frames 0-13. Right foot contact: frames 16-29.
EOF
cat > scripts/player.gd <<'EOF'
extends CharacterBody3D

const WALK_SPEED := 4.5
const SPRINT_SPEED := 7.0
const ACCELERATION := 16.0
const DECELERATION := 22.0
const TURN_SPEED := 10.0
const JUMP_VELOCITY := 6.5

@export var camera_rig: Node3D

@onready var visuals: CharacterVisuals = $Visuals

var gravity: float = ProjectSettings.get_setting("physics/3d/default_gravity")
var respawn_point := Vector3.ZERO


func _ready() -> void:
	add_to_group("player")
	respawn_point = global_position


func _physics_process(delta: float) -> void:
	var input := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var cam_basis := camera_rig.global_transform.basis
	var direction := cam_basis.x * input.x + cam_basis.z * input.y
	direction.y = 0.0
	direction = direction.normalized() * minf(input.length(), 1.0)

	var target_speed := SPRINT_SPEED if Input.is_action_pressed("sprint") else WALK_SPEED
	var horizontal := Vector3(velocity.x, 0.0, velocity.z)
	var rate := ACCELERATION if direction != Vector3.ZERO else DECELERATION
	horizontal = horizontal.move_toward(direction * target_speed, rate * delta)
	velocity.x = horizontal.x
	velocity.z = horizontal.z

	if is_on_floor():
		if Input.is_action_just_pressed("jump"):
			velocity.y = JUMP_VELOCITY
	else:
		velocity.y -= gravity * delta

	move_and_slide()

	if direction != Vector3.ZERO:
		var yaw := atan2(direction.x, direction.z)
		visuals.rotation.y = lerp_angle(visuals.rotation.y, yaw, TURN_SPEED * delta)

	visuals.update_animation(horizontal.length(), is_on_floor())

	if global_position.y < -30.0:
		respawn()


func respawn() -> void:
	global_position = respawn_point
	velocity = Vector3.ZERO
EOF
cat > scripts/character_visuals.gd <<'EOF'
class_name CharacterVisuals
extends Node3D

const BLEND_TIME := 0.2

@onready var anim: AnimationPlayer = $Knight/AnimationPlayer

var _was_on_floor := true


func _ready() -> void:
	anim.speed_scale = 1.15
	anim.play("idle")


func update_animation(speed: float, on_floor: bool) -> void:
	if not on_floor:
		_play("jump_air")
	elif not _was_on_floor:
		_play("land")
	elif speed > 0.1:
		_play("walk")
	elif anim.current_animation != "land":
		_play("idle")
	_was_on_floor = on_floor


func _play(clip: String) -> void:
	if anim.current_animation == clip:
		return
	anim.play(clip, BLEND_TIME)
EOF
cat > scripts/camera_rig.gd <<'EOF'
extends Node3D

@export var target: Node3D
@export var follow_speed := 10.0
@export var mouse_sensitivity := 0.003
@export var min_pitch := -1.1
@export var max_pitch := 0.35

@onready var pivot: Node3D = $Pivot

var _yaw := 0.0
var _pitch := -0.3


func _ready() -> void:
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		_yaw -= event.relative.x * mouse_sensitivity
		_pitch = clampf(_pitch - event.relative.y * mouse_sensitivity, min_pitch, max_pitch)


func _physics_process(delta: float) -> void:
	if target == null:
		return
	global_position = global_position.lerp(target.global_position + Vector3.UP * 1.4, 1.0 - exp(-follow_speed * delta))
	rotation.y = _yaw
	pivot.rotation.x = _pitch
EOF
cat > scripts/footsteps.gd <<'EOF'
extends Node3D

@export var stride := 1.2
@export var sounds: Array[AudioStream] = []

@onready var player: CharacterBody3D = get_parent()
@onready var audio: AudioStreamPlayer3D = $Audio

var _last_position := Vector3.ZERO
var _travelled := 0.0


func _ready() -> void:
	_last_position = player.global_position


func _physics_process(_delta: float) -> void:
	var step := player.global_position - _last_position
	step.y = 0.0
	_last_position = player.global_position
	if not player.is_on_floor() or sounds.is_empty():
		return
	_travelled += step.length()
	if _travelled >= stride:
		_travelled = 0.0
		audio.stream = sounds.pick_random()
		audio.pitch_scale = randf_range(0.92, 1.08)
		audio.play()
EOF
cat > scripts/checkpoint.gd <<'EOF'
extends Area3D


func _ready() -> void:
	body_entered.connect(_on_body_entered)


func _on_body_entered(body: Node3D) -> void:
	if body.is_in_group("player"):
		body.respawn_point = global_position
EOF
cat > scenes/player.tscn <<'EOF'
[gd_scene load_steps=6 format=3]

[ext_resource type="Script" path="res://scripts/player.gd" id="1"]
[ext_resource type="Script" path="res://scripts/character_visuals.gd" id="2"]
[ext_resource type="PackedScene" path="res://assets/characters/knight/knight.glb" id="3"]
[ext_resource type="Script" path="res://scripts/footsteps.gd" id="4"]

[sub_resource type="CapsuleShape3D" id="CapsuleShape3D_1"]
radius = 0.35
height = 1.8

[node name="Player" type="CharacterBody3D"]
script = ExtResource("1")
floor_max_angle = 0.785398
floor_snap_length = 0.3

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.9, 0)
shape = SubResource("CapsuleShape3D_1")

[node name="Visuals" type="Node3D" parent="."]
script = ExtResource("2")

[node name="Knight" parent="Visuals" instance=ExtResource("3")]

[node name="Footsteps" type="Node3D" parent="."]
script = ExtResource("4")

[node name="Audio" type="AudioStreamPlayer3D" parent="Footsteps"]
EOF
cat > scenes/level_01.tscn <<'EOF'
[gd_scene load_steps=5 format=3]

[ext_resource type="PackedScene" path="res://scenes/player.tscn" id="1"]
[ext_resource type="Script" path="res://scripts/camera_rig.gd" id="2"]
[ext_resource type="Script" path="res://scripts/checkpoint.gd" id="3"]

[sub_resource type="BoxShape3D" id="BoxShape3D_1"]
size = Vector3(3, 3, 3)

[node name="Level01" type="Node3D"]

[node name="Sun" type="DirectionalLight3D" parent="."]
transform = Transform3D(0.866, -0.354, 0.354, 0, 0.707, 0.707, -0.5, -0.612, 0.612, 0, 10, 0)
shadow_enabled = true

[node name="Ground" type="CSGBox3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, -0.5, 0)
use_collision = true
size = Vector3(80, 1, 80)

[node name="Ramp" type="CSGBox3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 0.883, 0.469, 0, -0.469, 0.883, 0, 2.3, -14)
use_collision = true
size = Vector3(6, 0.5, 12)

[node name="Plateau" type="CSGBox3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 2.3, -27)
use_collision = true
size = Vector3(14, 5, 14)

[node name="Stairs" type="CSGCombiner3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 12, 0, -10)
use_collision = true

[node name="Step1" type="CSGBox3D" parent="Stairs"]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.1, 0)
size = Vector3(3, 0.2, 0.4)

[node name="Step2" type="CSGBox3D" parent="Stairs"]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.2, -0.4)
size = Vector3(3, 0.4, 0.4)

[node name="Step3" type="CSGBox3D" parent="Stairs"]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.3, -0.8)
size = Vector3(3, 0.6, 0.4)

[node name="Step4" type="CSGBox3D" parent="Stairs"]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.4, -1.2)
size = Vector3(3, 0.8, 0.4)

[node name="Player" parent="." node_paths=PackedStringArray("camera_rig") instance=ExtResource("1")]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 4)
camera_rig = NodePath("../CameraRig")

[node name="CameraRig" type="Node3D" parent="." node_paths=PackedStringArray("target")]
script = ExtResource("2")
target = NodePath("../Player")

[node name="Pivot" type="Node3D" parent="CameraRig"]

[node name="SpringArm3D" type="SpringArm3D" parent="CameraRig/Pivot"]
spring_length = 5.0

[node name="Camera3D" type="Camera3D" parent="CameraRig/Pivot/SpringArm3D"]

[node name="Checkpoint" type="Area3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 5, -27)
script = ExtResource("3")

[node name="CollisionShape3D" type="CollisionShape3D" parent="Checkpoint"]
shape = SubResource("BoxShape3D_1")
EOF
