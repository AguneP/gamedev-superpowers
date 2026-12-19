set -e
mkdir -p scenes scripts
cat > project.godot <<'EOF'
config_version=5

[application]
config/name="Ledge Runner"
run/main_scene="res://scenes/title.tscn"
config/features=PackedStringArray("4.4", "Forward Plus")

[autoload]
GameState="*res://scripts/game_state.gd"

[input]
move_right={
"deadzone": 0.2,
"events": [Object(InputEventKey,"keycode":68,"physical_keycode":68)]
}
jump_action={
"deadzone": 0.2,
"events": [Object(InputEventKey,"keycode":32,"physical_keycode":32)]
}

[physics]
common/physics_ticks_per_second=60
EOF
cat > scenes/title.tscn <<'EOF'
[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://scripts/title_menu.gd" id="1"]

[node name="Title" type="Control"]
script = ExtResource("1")

[node name="StartButton" type="Button" parent="."]
text = "Play"
EOF
cat > scenes/level_01.tscn <<'EOF'
[gd_scene load_steps=3 format=3]

[ext_resource type="Script" path="res://scripts/player.gd" id="1"]

[sub_resource type="RectangleShape2D" id="Rect_floor"]
size = Vector2(200, 24)

[node name="Level01" type="Node2D"]

[node name="Ledge" type="StaticBody2D" parent="."]
position = Vector2(100, 120)

[node name="CollisionShape2D" type="CollisionShape2D" parent="Ledge"]
shape = SubResource("Rect_floor")

[node name="Player" type="CharacterBody2D" parent="."]
position = Vector2(160, 88)
script = ExtResource("1")
EOF
cat > scripts/game_state.gd <<'EOF'
extends Node

var coins := 0
var deaths := 0
EOF
cat > scripts/title_menu.gd <<'EOF'
extends Control

func _ready() -> void:
	$StartButton.pressed.connect(_on_start)

func _on_start() -> void:
	get_tree().change_scene_to_file("res://scenes/level_01.tscn")
EOF
cat > scripts/player.gd <<'EOF'
extends CharacterBody2D

const SPEED := 180.0
const JUMP_VELOCITY := -420.0
const GRAVITY := 1200.0
const COYOTE_TIME := 0.10

var coyote_timer := 0.0

func _physics_process(delta: float) -> void:
	if is_on_floor():
		coyote_timer = COYOTE_TIME
	else:
		coyote_timer = maxf(0.0, coyote_timer - delta)
		velocity.y += GRAVITY * delta

	var dir := 1.0 if Input.is_action_pressed("move_right") else 0.0
	velocity.x = dir * SPEED

	if Input.is_action_just_pressed("jump_action") and coyote_timer > 0.0:
		velocity.y = JUMP_VELOCITY
		coyote_timer = 0.0

	move_and_slide()
EOF
