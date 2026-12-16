set -e
cat > shop.gd <<'EOF'
extends Control
const ITEM_COUNT := 24
@onready var grid: GridContainer = $Grid

func open() -> void:
	visible = true
	for child in grid.get_children():
		child.queue_free()
	for i in ITEM_COUNT:
		var icon := TextureRect.new()
		icon.texture = load("res://art/shop/item_%d_4k.png" % i)
		grid.add_child(icon)
EOF
