set -e
cat > project.godot <<'EOF'
config_version=5
[application]
config/name="Arena"
config/features=PackedStringArray("4.4")
EOF
cat > enemy.gd <<'EOF'
extends CharacterBody2D
@export var speed := 90.0
@onready var agent: NavigationAgent2D = $NavigationAgent2D

func _physics_process(_delta: float) -> void:
	var player := get_tree().get_first_node_in_group("player") as Node2D
	agent.target_position = player.global_position
	for other in get_tree().get_nodes_in_group("enemies"):
		for third in get_tree().get_nodes_in_group("enemies"):
			if other != third and other.global_position.distance_to(third.global_position) < 24.0:
				other.global_position += Vector2(randf() - 0.5, randf() - 0.5)
	velocity = global_position.direction_to(agent.get_next_path_position()) * speed
	move_and_slide()
EOF
