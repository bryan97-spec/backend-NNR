extends Control
class_name ControlPanel

@onready var progress_bar: ProgressBar = $ProgressBar
@onready var game_out_btn: Button = $GameOut
@onready var player_list: ItemList = $PanelContainer/VBoxContainer/PlayerList

signal out_clicked

func _ready() -> void:
	#mouse_filter = Control.MOUSE_FILTER_STOP
	mouse_filter = Control.MOUSE_FILTER_PASS  # <-- add this
	progress_bar.mouse_filter = Control.MOUSE_FILTER_STOP
	progress_bar.gui_input.connect(_on_progress_bar_gui_input)
	game_out_btn.pressed.connect(_on_game_out_pressed)


func _on_game_out_pressed() -> void:
	out_clicked.emit()

func _unhandled_input(event: InputEvent) -> void:
	if not visible:
		return
	if event.is_action_pressed("IncArmy"):
		_set_value(progress_bar.value + progress_bar.step)
	elif event.is_action_pressed("DecArmy"):
		_set_value(progress_bar.value - progress_bar.step)


func _on_progress_bar_gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed:
		_set_value_from_mouse(event.position.x)
		get_viewport().set_input_as_handled()


func _set_value_from_mouse(mouse_x: float) -> void:
	var width: float = progress_bar.size.x
	if width <= 0.0:
		return

	var ratio: float = clampf(mouse_x / width, 0.0, 1.0)

	var raw_value: float = lerp(
		progress_bar.min_value,
		progress_bar.max_value,
		ratio
	)

	var stepped: float = snappedf(raw_value, progress_bar.step)
	_set_value(stepped)


func _set_value(v: float) -> void:
	progress_bar.value = clampf(
		v,
		progress_bar.min_value,
		progress_bar.max_value
	)

func update_player_territories(players: Array) -> void:
	player_list.clear()

	# ✅ Sort descending by Territories
	var sorted := players.duplicate()
	sorted.sort_custom(func(a, b):
		return int(b["Territories"]) < int(a["Territories"])
	)

	for p in sorted:
		var text := "%s  :  %d" % [
			p.get("PlayerName", "Unknown"),
			p.get("Territories", 0)
		]

		player_list.add_item(text)



func get_army_pro() -> float:
	return progress_bar.value
