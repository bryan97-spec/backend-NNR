extends Node
class_name ComponentManager

signal enter_room_pressed
signal ready_pressed

signal popup_action_selected(action: int, pos: Vector2)

var ToolbarScene := preload("res://scenes/ControlPanel.tscn")
var PopupScene := preload("res://scenes/action_popup.tscn")
var LobbyScene := preload("res://scenes/lobby_screen.tscn")

var lobby: LobbyScreen
var toolbar: ControlPanel = null
var popup: ActionPopup = null
var layer: CanvasLayer

var btn_room: Button

func setup():
	layer = CanvasLayer.new()
	add_child(layer)
	   
	btn_room = Button.new()
	btn_room.text = "Enter Room"
	btn_room.position = Vector2(100, 50)
	btn_room.pressed.connect(Callable(self, "_on_enter_room"))
	layer.add_child(btn_room)

	lobby = LobbyScene.instantiate() as LobbyScreen
	lobby.visible = false
	layer.add_child(lobby)
	lobby.ready_pressed.connect(
		func(): ready_pressed.emit()
	)

	 # 1) add the layer first
	toolbar = ToolbarScene.instantiate() as ControlPanel
	toolbar.visible = false
	layer.add_child(toolbar)
	
	# Action popup
	popup = PopupScene.instantiate() as ActionPopup
	popup.hide()
	layer.add_child(popup)

	popup.action_selected.connect(func(action: int, pos: Vector2): popup_action_selected.emit(action, pos))

func show_enter_room() -> void:
	if btn_room:
		btn_room.visible = true
	if toolbar:
		toolbar.visible = false

func show_enter_game() -> void:
	if btn_room:
		btn_room.visible = false
	if toolbar:
		toolbar.visible = false

func show_game_ui() -> void:
	if btn_room:
		btn_room.visible = false
	if toolbar:
		toolbar.visible = true

func _on_enter_room():
	emit_signal("enter_room_pressed")

func _on_enter_game():
	emit_signal("enter_game_pressed")

func showProgressBar():
	if toolbar:
		toolbar.visible = true 

func hideProgressBar():
	if toolbar:
		toolbar.visible = false

func _get_army_pro() -> float :
	if toolbar:
		return toolbar.get_army_pro()
	return 0.0
		
func hide_all() -> void:
	btn_room.visible = false
	#btn_game.visible = false
	toolbar.visible = false

func show_action_popup(pos: Vector2) -> void:
	if popup:
		popup.show_at(pos)

func hide_action_popup() -> void:
	if popup:
		popup.hide_popup()

func show_lobby() -> void:
	hide_all()
	lobby.visible = true

func hide_lobby() -> void:
	lobby.visible = false

func update_lobby_players(room_players: Array, game_players: Array) -> void:
	# you can decide which list goes where, or show both
	if lobby:
		lobby.update_players(room_players, game_players)
