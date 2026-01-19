extends CanvasLayer

class_name CaptionLayer

@onready var root: Control = $CaptionRoot

var captions: Dictionary = {}
# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
# Called every frame. 'delta' is the elapsed time since the previous frame.

func update_captions(dto_list: Array) -> void:
	var alive := {}

	for dto in dto_list:
		var player_no: int = dto["PlayerNo"]
		alive[player_no] = true
		
		var label: Label
		if captions.has(player_no):
			label = captions[player_no]
		else:
			label = _create_label(player_no)

		#label.text = "%s (%d)" % [
			#dto.get("PlayerName", ""),
			#dto.get("ArmySize", 0)
		#]
		label.text = dto.get("PlayerName", "")
		var size := int(dto.get("Size", 14))
		label.add_theme_font_size_override("font_size", max(8, size * 0.5))
		label.custom_minimum_size = Vector2(size, size)
		label.size = Vector2(size, size)

		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER

		label.position = Vector2(dto["X"], dto["Y"])
		label.add_theme_font_size_override("font_size", dto.get("Size", 14))
		label.visible = true

	# Hide captions not sent anymore
	for player_no in captions.keys():
		if not alive.has(player_no):
			captions[player_no].visible = false

func _create_label(player_no: int) -> Label:
	var label := Label.new()
	label.name = "Caption_%d" % player_no
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	root.add_child(label)
	captions[player_no] = label
	return label
