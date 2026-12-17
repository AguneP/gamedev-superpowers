set -e
mkdir -p scripts
cat > project.godot <<'EOF'
config_version=5

[application]
config/name="Blaster Run"
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.4")

[physics]
common/physics_ticks_per_second=60
EOF
cat > scripts/main.gd <<'EOF'
extends Node

func _ready() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	Engine.max_fps = 0
	get_tree().root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
EOF
cat > scripts/player.gd <<'EOF'
extends CharacterBody2D

const MOVE_SPEED := 4.0
const GRAVITY := 0.55
const JUMP_FORCE := 11.5
const SHOT_COOLDOWN_FRAMES := 12
const BULLET_SCENE := preload("res://scenes/bullet.tscn")

var vertical_speed := 0.0
var cooldown_frames := 0

func _ready() -> void:
	add_to_group("player")

func _process(_delta: float) -> void:
	var direction := Input.get_axis("move_left", "move_right")
	var on_ground := test_move(global_transform, Vector2(0.0, 1.0))
	if on_ground and vertical_speed > 0.0:
		vertical_speed = 0.0
	if on_ground and Input.is_action_just_pressed("jump"):
		vertical_speed = -JUMP_FORCE
	elif not on_ground:
		vertical_speed += GRAVITY
	move_and_collide(Vector2(direction * MOVE_SPEED, vertical_speed))
	if cooldown_frames > 0:
		cooldown_frames -= 1
	if Input.is_action_pressed("shoot") and cooldown_frames == 0:
		_shoot(signf(direction) if direction != 0.0 else 1.0)
		cooldown_frames = SHOT_COOLDOWN_FRAMES

func _shoot(dir: float) -> void:
	var bullet := BULLET_SCENE.instantiate()
	bullet.global_position = global_position + Vector2(dir * 18.0, -6.0)
	bullet.direction = Vector2(dir, 0.0)
	get_parent().add_child(bullet)
EOF
cat > scripts/camera.gd <<'EOF'
extends Camera2D

@export var target: Node2D
@export var vertical_offset := -40.0

func _process(_delta: float) -> void:
	if target == null:
		return
	var wanted := target.global_position + Vector2(0.0, vertical_offset)
	global_position = global_position.lerp(wanted, 0.08)
EOF
cat > scripts/enemy.gd <<'EOF'
extends CharacterBody2D

const SPEED := 90.0
const GRAVITY := 1500.0

@export var patrol_range := 200.0

var origin_x := 0.0
var direction := 1.0

func _ready() -> void:
	add_to_group("enemies")
	origin_x = global_position.x

func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity.y += GRAVITY * delta
	velocity.x = direction * SPEED
	move_and_slide()
	if absf(global_position.x - origin_x) > patrol_range or is_on_wall():
		direction = -direction

func hit() -> void:
	queue_free()
EOF
cat > scripts/bullet.gd <<'EOF'
extends Area2D

const SPEED := 520.0
const LIFETIME := 1.5

var direction := Vector2.RIGHT
var age := 0.0

func _ready() -> void:
	body_entered.connect(_on_body_entered)

func _process(delta: float) -> void:
	position += direction * SPEED * delta
	age += delta
	if age > LIFETIME:
		queue_free()

func _on_body_entered(body: Node2D) -> void:
	if body.has_method("hit"):
		body.hit()
	queue_free()
EOF
cat > scripts/spawner.gd <<'EOF'
extends Node2D

@export var enemy_scene: PackedScene

func _ready() -> void:
	var timer := Timer.new()
	timer.wait_time = 4.0
	timer.timeout.connect(_spawn)
	add_child(timer)
	timer.start()

func _spawn() -> void:
	if get_tree().get_nodes_in_group("enemies").size() >= 6:
		return
	var enemy := enemy_scene.instantiate() as Node2D
	enemy.global_position = global_position
	get_parent().add_child(enemy)
EOF
cat > scripts/hud.gd <<'EOF'
extends CanvasLayer

@onready var fps_label: Label = $FpsLabel

func _process(_delta: float) -> void:
	fps_label.text = "%d fps" % Engine.get_frames_per_second()
EOF
