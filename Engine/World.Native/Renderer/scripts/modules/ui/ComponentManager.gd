extends Node
class_name ComponentManager

signal enter_room_pressed
signal ready_pressed
signal lobby_close_pressed

signal out_clicked

var ToolbarScene := preload("res://scenes/ControlPanel.tscn")
var LobbyScene := preload("res://scenes/lobby_screen.tscn")
var MessagePanelScene := preload("res://scenes/MessagePanel.tscn")

var lobby: LobbyScreen
var toolbar: ControlPanel = null
var layer: CanvasLayer
var message_panel: MessagePanel

var room_id: int

func set_room_id(id: int) -> void:
	room_id = id
	if lobby != null:
		lobby.set_room_id(id)
	
func setup():
	layer = CanvasLayer.new()
	add_child(layer)

	lobby = LobbyScene.instantiate() as LobbyScreen
	lobby.visible = false
	layer.add_child(lobby)
	lobby.ready_pressed.connect(
		func(): ready_pressed.emit()
	)
	lobby.close_pressed.connect(
		func(): lobby_close_pressed.emit()
	)

	 # 1) add the layer first
	toolbar = ToolbarScene.instantiate() as ControlPanel
	toolbar.visible = false
	layer.add_child(toolbar)
	
	toolbar.out_clicked.connect(func():
		out_clicked.emit()	
	)
	# message panel
	message_panel = MessagePanelScene.instantiate() as MessagePanel
	layer.add_child(message_panel)

func show_enter_game() -> void:
	if toolbar:
		toolbar.visible = false

func show_game_ui() -> void:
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
	#btn_game.visible = false
	toolbar.visible = false

func show_lobby() -> void:
	hide_all()
	lobby.visible = true

func hide_lobby() -> void:
	lobby.visible = false

func update_lobby_players(room_players: Array, game_players: Array) -> void:
	# you can decide which list goes where, or show both
	if lobby:
		lobby.update_players(room_players, game_players)

func update_player_territories(player_captions: Array) -> void:
	toolbar.update_player_territories(player_captions)

func push_message(text: String, color: Color = Color.WHITE) -> void:
	if message_panel:
		message_panel.add_message(text, color)
