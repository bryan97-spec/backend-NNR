extends Control

signal room_selected(playerNo: int, player_label: String)
signal login_pressed()

@onready var player_label := $SelectMode/Panel/Title
@onready var select_mode: CenterContainer = $SelectMode
@onready var multiplayer_btn: Button = $SelectMode/Panel/Buttons/MultiPlayerBtn
@onready var singleplayer_btn: Button = $SelectMode/Panel/Buttons/SinglePlayerBtn

@onready var room_one: Button = $SelectRoom/Rooms/EnterRoom/PanelContainer/RoomOne
@onready var btn_out: Button = $SelectRoom/BntControl/OutBtn
@onready var btn_auth: Button = $ToAuth/AuthBtn

@onready var select_room := $SelectRoom

var label: String

func _get_player_name() -> String:
	return player_label.text.strip_edges()
	
# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	room_one.pressed.connect(func():
		_on_room_selected(1)
	)
	select_room.hide()
	multiplayer_btn.pressed.connect(_on_multiplayer_pressed)
	singleplayer_btn.pressed.connect(_on_singleplayer_pressed)
	btn_out.pressed.connect(_on_btn_out_click)
	btn_auth.pressed.connect(_on_login)
	

func _on_login() -> void:
	login_pressed.emit()

func _on_singleplayer_pressed() -> void:
	print("SinglePlayer clicked")
	# TODO:
	# start local gamepre

func _on_multiplayer_pressed() -> void:
	select_mode.hide()
	label = _get_player_name()
	select_room.show()
	
func _on_room_selected(room_id: int) -> void:
	print("enter_room selelcte")
	room_selected.emit(room_id, label)

func _on_btn_out_click() -> void:
	select_mode.show()
	select_room.hide()
