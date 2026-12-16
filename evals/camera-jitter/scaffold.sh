set -e
cat > project.godot <<'EOF'
config_version=5
[application]
config/name="Runner"
config/features=PackedStringArray("4.4")
EOF
cat > player.gd <<'EOF'
extends CharacterBody2D
const SPEED := 300.0
func _physics_process(_delta: float) -> void:
	velocity.x = Input.get_axis("ui_left", "ui_right") * SPEED
	move_and_slide()
EOF
cat > camera.gd <<'EOF'
extends Camera2D
@export var target: Node2D
func _process(_delta: float) -> void:
	global_position = global_position.lerp(target.global_position, 0.1)
EOF
