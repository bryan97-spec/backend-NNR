extends PanelContainer
signal room_pressed(id: int)

@onready var btn: TextureButton = $TextureButton
@onready var label: Label = $Label

var room_id: int

func _ready():
	btn.pressed.connect(_on_button_pressed)

func setup(id: int, room_name: String) -> void:
	room_id = id
	label.text = room_name
	_set_background_by_id(id)


func _on_button_pressed() -> void:
	room_pressed.emit(room_id)


func _set_background_by_id(id: int) -> void:
	var texture_path = "res://assets/rooms/room%d/room_%d.png" % id % id

	if ResourceLoader.exists(texture_path):
		btn.texture_normal = load(texture_path)
	else:
		btn.texture_normal = load("res://assets/rooms/default.png")
