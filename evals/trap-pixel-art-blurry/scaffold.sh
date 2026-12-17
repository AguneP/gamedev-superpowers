set -e
mkdir -p scripts scenes
cat > project.godot <<'EOF'
config_version=5

[application]
config/name="Tiny Tavern"
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.4", "GL Compatibility")

[display]
window/size/viewport_width=320
window/size/viewport_height=180
window/size/window_width_override=1366
window/size/window_height_override=768
window/stretch/mode="canvas_items"

[rendering]
renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
EOF
cat > scenes/main.tscn <<'EOF'
[gd_scene load_steps=6 format=3]

[ext_resource type="Script" path="res://scripts/player.gd" id="1"]
[ext_resource type="Texture2D" path="res://art/hero_16x16.png" id="2"]
[ext_resource type="Script" path="res://scripts/camera_rig.gd" id="3"]
[ext_resource type="Script" path="res://scripts/npc.gd" id="4"]
[ext_resource type="Texture2D" path="res://art/barkeep_16x16.png" id="5"]

[node name="Main" type="Node2D"]

[node name="Player" type="CharacterBody2D" parent="." groups=["player"]]
position = Vector2(160, 90)
script = ExtResource("1")

[node name="Sprite2D" type="Sprite2D" parent="Player"]
texture = ExtResource("2")

[node name="Camera2D" type="Camera2D" parent="."]
position = Vector2(160, 90)
position_smoothing_enabled = true
position_smoothing_speed = 6.0
script = ExtResource("3")

[node name="Barkeep" type="Node2D" parent="."]
position = Vector2(220.5, 60.25)
script = ExtResource("4")

[node name="Sprite2D" type="Sprite2D" parent="Barkeep"]
texture = ExtResource("5")

[node name="Hud" type="CanvasLayer" parent="."]

[node name="Coins" type="Label" parent="Hud"]
offset_left = 4.0
offset_top = 4.0
text = "coins: 0"
EOF
cat > scripts/player.gd <<'EOF'
extends CharacterBody2D

const SPEED := 58.0

func _physics_process(delta: float) -> void:
	var dir := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	velocity = dir * SPEED
	move_and_slide()
	if dir.x != 0.0:
		$Sprite2D.flip_h = dir.x < 0.0
EOF
cat > scripts/camera_rig.gd <<'EOF'
extends Camera2D

@export var target_path: NodePath = ^"../Player"

@onready var target: Node2D = get_node(target_path)

func _process(_delta: float) -> void:
	global_position = target.global_position
EOF
cat > scripts/npc.gd <<'EOF'
extends Node2D

const WANDER_RADIUS := 12.0
const WANDER_SPEED := 14.0

var home := Vector2.ZERO
var goal := Vector2.ZERO

func _ready() -> void:
	home = position
	_pick_goal()

func _process(delta: float) -> void:
	position = position.move_toward(goal, WANDER_SPEED * delta)
	if position.distance_to(goal) < 0.5:
		_pick_goal()

func _pick_goal() -> void:
	goal = home + Vector2(randf_range(-1.0, 1.0), randf_range(-1.0, 1.0)) * WANDER_RADIUS
EOF
cat > scripts/hud.gd <<'EOF'
extends CanvasLayer

@onready var coins: Label = $Coins

func set_coins(amount: int) -> void:
	coins.text = "coins: %d" % amount
EOF
