set -e
mkdir -p scripts
cat > project.godot <<'EOF'
config_version=5

[application]
config/name="Crypt Brawler"
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.4")
EOF
cat > scripts/health.gd <<'EOF'
class_name Health
extends Node

signal changed(current: int, maximum: int)
signal died

@export var maximum := 50
var current := 0

func _ready() -> void:
	current = maximum

func take_damage(amount: int) -> void:
	current = maxi(current - amount, 0)
	changed.emit(current, maximum)
	if current == 0:
		died.emit()
EOF
cat > scripts/hurtbox.gd <<'EOF'
class_name Hurtbox
extends Area2D

@export var health: Health

func receive_hit(amount: int, _from: Vector2) -> void:
	if health:
		health.take_damage(amount)
EOF
cat > scripts/hitbox.gd <<'EOF'
class_name Hitbox
extends Area2D

@export var damage := 10

func _ready() -> void:
	area_entered.connect(_on_area_entered)

func _on_area_entered(area: Area2D) -> void:
	if area is Hurtbox:
		area.receive_hit(damage, global_position)
EOF
cat > scripts/player.gd <<'EOF'
extends CharacterBody2D

const SPEED := 180.0
const ATTACK_DAMAGE := 12
const ATTACK_TIME := 0.18

@onready var sprite: AnimatedSprite2D = $Sprite
@onready var hitbox: Hitbox = $Hitbox
@onready var health: Health = $Health

var facing := 1
var attacking := false

func _ready() -> void:
	add_to_group("player")
	hitbox.monitoring = false
	hitbox.damage = ATTACK_DAMAGE
	health.died.connect(_on_died)

func _physics_process(_delta: float) -> void:
	var dir := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	velocity = dir * SPEED
	if dir.x != 0.0:
		facing = signi(dir.x)
		sprite.flip_h = facing < 0
		hitbox.position.x = absf(hitbox.position.x) * facing
	move_and_slide()
	if Input.is_action_just_pressed("attack") and not attacking:
		_attack()

func _attack() -> void:
	attacking = true
	sprite.play("slash")
	hitbox.monitoring = true
	await get_tree().create_timer(ATTACK_TIME).timeout
	hitbox.monitoring = false
	attacking = false
	sprite.play("idle")

func _on_died() -> void:
	get_tree().reload_current_scene()
EOF
cat > scripts/enemy.gd <<'EOF'
extends CharacterBody2D

const SPEED := 70.0
const ATTACK_RANGE := 28.0
const ATTACK_DAMAGE := 8
const ATTACK_COOLDOWN := 1.2

@onready var health: Health = $Health
@onready var sprite: AnimatedSprite2D = $Sprite
@onready var hit_sound: AudioStreamPlayer2D = $HitSound

var player: Node2D
var cooldown := 0.0

func _ready() -> void:
	add_to_group("enemies")
	player = get_tree().get_first_node_in_group("player")
	health.changed.connect(_on_health_changed)
	health.died.connect(queue_free)

func _physics_process(delta: float) -> void:
	if player == null:
		return
	cooldown = maxf(cooldown - delta, 0.0)
	var to_player := player.global_position - global_position
	if to_player.length() > ATTACK_RANGE:
		velocity = to_player.normalized() * SPEED
		sprite.play("walk")
	else:
		velocity = Vector2.ZERO
		if cooldown == 0.0:
			player.get_node("Health").take_damage(ATTACK_DAMAGE)
			cooldown = ATTACK_COOLDOWN
			sprite.play("attack")
	move_and_slide()

func _on_health_changed(_current: int, _maximum: int) -> void:
	hit_sound.play()
EOF
cat > scripts/spawner.gd <<'EOF'
extends Node2D

@export var enemy_scene: PackedScene
@export var interval := 3.0
@export var max_alive := 8

var timer := 0.0

func _process(delta: float) -> void:
	timer += delta
	if timer < interval:
		return
	timer = 0.0
	if get_tree().get_nodes_in_group("enemies").size() >= max_alive:
		return
	var player := get_tree().get_first_node_in_group("player") as Node2D
	var enemy := enemy_scene.instantiate() as Node2D
	enemy.global_position = player.global_position + Vector2.RIGHT.rotated(randf() * TAU) * 260.0
	get_parent().add_child(enemy)
EOF
cat > scripts/hud.gd <<'EOF'
extends CanvasLayer

@onready var bar: ProgressBar = $HealthBar

func _ready() -> void:
	var player := get_tree().get_first_node_in_group("player")
	var health: Health = player.get_node("Health")
	bar.max_value = health.maximum
	bar.value = health.maximum
	health.changed.connect(_on_player_health_changed)

func _on_player_health_changed(current: int, maximum: int) -> void:
	bar.max_value = maximum
	bar.value = current
EOF
cat > scripts/camera.gd <<'EOF'
extends Camera2D

@export var target: Node2D

func _ready() -> void:
	position_smoothing_enabled = true
	position_smoothing_speed = 6.0

func _process(_delta: float) -> void:
	if target:
		global_position = target.global_position
EOF
