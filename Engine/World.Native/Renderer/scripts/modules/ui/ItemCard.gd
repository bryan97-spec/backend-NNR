extends Button
class_name ItemCard

signal selected(item: Dictionary)

@onready var itemicon: TextureRect = $VBox/Icon
@onready var required_label: Label = $VBox/LblRequired

var _item: Dictionary = {}
var _has_item := false

func setup(item: Dictionary) -> void:
	_item = item
	_has_item = true
	# If ready already, apply now. Otherwise apply in _ready().
	if is_node_ready():
		_apply_item()

func _ready() -> void:
	text = ""
	focus_mode = Control.FOCUS_NONE
	pressed.connect(_on_pressed)

	if _has_item:
		_apply_item()

func _apply_item() -> void:
	# Safety (in case scene tree changes)
	if required_label == null:
		return

	var img_path := String(_item.get("image", ""))

	if img_path.is_empty():
		return

	if not ResourceLoader.exists(img_path):
		push_error("[ItemCard] image not found: " + img_path)
		return

	var tex := load(img_path)

	itemicon.texture = tex as Texture2D
	var req := int(_item.get("requiredScore", 0))
	required_label.text = "Required: %d" % req

func _on_pressed() -> void:
	selected.emit(_item)
