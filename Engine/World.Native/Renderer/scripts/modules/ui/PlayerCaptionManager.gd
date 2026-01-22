extends Node2D

class_name CaptionLayer


var captions: Dictionary = {}
# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	pass
	#mouse_filter = Control.MOUSE_FILTER_IGNORE
	#set_anchors_preset(Control.PRESET_FULL_RECT)
# Called every frame. 'delta' is the elapsed time since the previous frame.

func _fit_font_size(label: Label, max_width: float, max_height: float) -> int:
	var font := label.get_theme_font("font")
	if font == null:
		return 0

	var text := label.text
	var max_size := int(max_height * 0.8)
	var min_size := 6

	for size in range(max_size, min_size, -1):
		var text_size := font.get_string_size(
			text,
			HORIZONTAL_ALIGNMENT_CENTER,
			-1,
			size
		)

		if text_size.x <= max_width and text_size.y <= max_height:
			return size

	return min_size

func update_captions(dto_list: Array) -> void:
	var alive := {}

	for dto in dto_list:
		var player_no: int = dto["PlayerNo"]
		alive[player_no] = true

		var box: VBoxContainer
		if captions.has(player_no):
			box = captions[player_no]
		else:
			box = _create_label(player_no)

		var name_label: Label = box.get_node("Name")
		var army_label: Label = box.get_node("Army")

		name_label.text = dto.get("PlayerName", "")
		army_label.text = str(int(dto.get("ArmySize", 0)))

		var size := int(dto.get("Size", 0))
		var bottom_right := Vector2(dto["X"], dto["Y"])
		var top_left := bottom_right - Vector2(size, size)

		box.custom_minimum_size = Vector2(size, size)
		box.size = Vector2(size, size)
		box.position = top_left

		# Fit font size once, apply to both labels
		var font_size := _fit_font_size(name_label, size * 0.45, size * 0.9)
		name_label.add_theme_font_size_override("font_size", font_size)
		army_label.add_theme_font_size_override("font_size", font_size * 0.75)

	# Hide dead captions
	for player_no in captions.keys():
		if not alive.has(player_no):
			captions[player_no].visible = false


func _create_label(player_no: int) -> VBoxContainer:
	var box := VBoxContainer.new()
	box.name = "Caption_%d" % player_no
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.alignment = BoxContainer.ALIGNMENT_CENTER
	add_child(box)

	var name_label := Label.new()
	name_label.name = "Name"
	name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_label.mouse_filter = Control.MOUSE_FILTER_IGNORE

	var army_label := Label.new()
	army_label.name = "Army"
	army_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	army_label.mouse_filter = Control.MOUSE_FILTER_IGNORE

	box.add_child(name_label)
	box.add_child(army_label)

	captions[player_no] = box
	return box

func update_armies(army_list: Array) -> void:
	var count := army_list.size()

	for player_no in captions.keys():
		if player_no <= 0 or player_no >= count:
			continue

		var entry = captions[player_no]
		var army_label: Label = entry.get_node("Army")

		# ✅ reset army text every tick
		army_label.text = str(int(army_list[player_no]))
