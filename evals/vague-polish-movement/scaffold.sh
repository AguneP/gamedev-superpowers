set -e
mkdir -p scripts
cat > project.godot <<'EOF'
config_version=5

[application]
config/name="Moss Hopper"
run/main_scene="res://scenes/level_01.tscn"
config/features=PackedStringArray("4.4")

[physics]
2d/default_gravity=1400.0
EOF
cat > scripts/player.gd <<'EOF'
extends CharacterBody2D

signal coin_collected(total: int)

const SPEED := 220.0
const JUMP_VELOCITY := -430.0
const GRAVITY := 1400.0
const MAX_FALL_SPEED := 900.0
const KILL_PLANE := 900.0

@onready var sprite: AnimatedSprite2D = $Sprite

var spawn_point := Vector2.ZERO
var coins := 0

func _ready() -> void:
	add_to_group("player")
	spawn_point = global_position

func _physics_process(delta: float) -> void:
	var direction := Input.get_axis("move_left", "move_right")
	velocity.x = direction * SPEED
	if not is_on_floor():
		velocity.y = minf(velocity.y + GRAVITY * delta, MAX_FALL_SPEED)
	if Input.is_action_just_pressed("jump") and is_on_floor():
		velocity.y = JUMP_VELOCITY
	move_and_slide()
	_update_animation(direction)
	if global_position.y > KILL_PLANE:
		respawn()

func _update_animation(direction: float) -> void:
	if direction != 0.0:
		sprite.flip_h = direction < 0.0
	if not is_on_floor():
		sprite.play("jump" if velocity.y < 0.0 else "fall")
	elif direction != 0.0:
		sprite.play("run")
	else:
		sprite.play("idle")

func collect_coin() -> void:
	coins += 1
	coin_collected.emit(coins)

func respawn() -> void:
	global_position = spawn_point
	velocity = Vector2.ZERO
EOF
cat > scripts/camera_follow.gd <<'EOF'
extends Camera2D

@export var target: Node2D
@export var look_ahead := 48.0

func _ready() -> void:
	position_smoothing_enabled = true
	position_smoothing_speed = 7.0

func _process(_delta: float) -> void:
	if target == null:
		return
	var ahead := signf(target.velocity.x) * look_ahead
	global_position = target.global_position + Vector2(ahead, -24.0)
EOF
cat > scripts/coin.gd <<'EOF'
extends Area2D

func _ready() -> void:
	body_entered.connect(_on_body_entered)

func _on_body_entered(body: Node2D) -> void:
	if body.has_method("collect_coin"):
		body.collect_coin()
		queue_free()
EOF
cat > scripts/patrol_enemy.gd <<'EOF'
extends CharacterBody2D

@export var speed := 60.0
@export var patrol_distance := 120.0

var origin_x := 0.0
var direction := 1.0

func _ready() -> void:
	origin_x = global_position.x

func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity.y += 1400.0 * delta
	velocity.x = direction * speed
	move_and_slide()
	if absf(global_position.x - origin_x) > patrol_distance or is_on_wall():
		direction = -direction
EOF
cat > scripts/moving_platform.gd <<'EOF'
extends AnimatableBody2D

@export var travel := Vector2(160.0, 0.0)
@export var duration := 3.0

func _ready() -> void:
	sync_to_physics = true
	var tween := create_tween().set_loops()
	tween.tween_property(self, "position", position + travel, duration).set_trans(Tween.TRANS_SINE)
	tween.tween_property(self, "position", position, duration).set_trans(Tween.TRANS_SINE)
EOF
cat > scripts/hud.gd <<'EOF'
extends CanvasLayer

@onready var coin_label: Label = $CoinLabel

func _ready() -> void:
	var player := get_tree().get_first_node_in_group("player")
	player.coin_collected.connect(_on_coin_collected)

func _on_coin_collected(total: int) -> void:
	coin_label.text = "x %d" % total
EOF
cat > scripts/level.gd <<'EOF'
extends Node2D

@export var par_time := 60.0

var elapsed := 0.0

func _process(delta: float) -> void:
	elapsed += delta
	if Input.is_action_just_pressed("restart"):
		get_tree().reload_current_scene()
EOF
