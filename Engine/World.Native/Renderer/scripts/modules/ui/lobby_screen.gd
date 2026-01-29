extends Control
class_name LobbyScreen

signal ready_pressed
signal close_pressed

var room_id: int

@onready var lbl_players: Label = $PanelContainer/RootBox/MainBody/PlayersPanel/PlayersVBox/LblPlayersTitle
@onready var players_grid: GridContainer = $PanelContainer/RootBox/MainBody/PlayersPanel/PlayersVBox/PlayerScroll/PlayerGrid
@onready var btn_ready: Button = $PanelContainer/RootBox/BottomBar/BottomButtons/BtnReady
@onready var btn_close: Button = $PanelContainer/RootBox/BottomBar/BottomButtons/BtnClose

var PlayerItemScene := preload("res://scenes/PlayerItem.tscn")

var player_items: Dictionary = {}

func set_room_id(id: int) -> void:
	room_id = id
	
func _ready() -> void:
	btn_ready.pressed.connect(_on_ready_pressed)
	btn_close.pressed.connect(_on_lobby_close_pressed)

func _on_ready_pressed() -> void:
	ready_pressed.emit()

func _on_lobby_close_pressed() -> void:
	btn_close.disabled = true
	send_leave_request()
	close_pressed.emit()

func send_leave_request() -> void:
	# Assuming you have some HTTPRequest node or WebSocketManager to handle requests
	# Example with HTTPRequest:
	var token := _AuthState.token if _AuthState.load_token() else ""
	if token.is_empty():
		return
	var http := HTTPRequest.new()
	add_child(http)
	http.connect("request_completed", _on_leave_request_completed)
	var url := Constants.API_BASE_URL + "/rooms/" + str(room_id) + "/leave"# replace with your backend URL
	var headers := PackedStringArray([
		"Content-Type: application/json",
		"Authorization: Bearer " + token
	])
	http.request(url, headers, HTTPClient.METHOD_POST, "")

func update_players(room_players: Array, game_players: Array) -> void:
	lbl_players.text = "Players (%d)" % room_players.size()

	# Build a fast lookup set for game players
	var in_game := {}
	for p in game_players:
		var id := str(p.get("userId", ""))
		if id != "":
			in_game[id] = true

	var alive := {}

	for p in room_players:
		var id := str(p.get("userId", ""))
		if id == "":
			continue

		var suffix := "???"
		if id.length() >= 3:
			suffix = id.substr(0, 3)
		elif id.length() > 0:
			suffix = id
			
		var name: String = "Player %s" % suffix
		alive[id] = true

		var item: PlayerItem
		if player_items.has(id):
			item = player_items[id]
		else:
			item = PlayerItemScene.instantiate()
			players_grid.add_child(item)
			player_items[id] = item

		item.set_player(id, name, in_game.has(id))

func set_players(list: Array) -> void:
	# list can be Array[Dictionary] or Array[String]
	lbl_players.text = "Players (%d)" % list.size()

	# clear old items (simple version)
	for c in players_grid.get_children():
		c.queue_free()

	for p in list:
		var item = PlayerItemScene.instantiate()
		players_grid.add_child(item)
		# if dict:
		if p is Dictionary:
			item.get_node("LblName").text = str(p.get("name", "Player"))
		else:
			item.get_node("LblName").text = str(p)

func _on_leave_request_completed(result, response_code, headers, body) -> void:
	# Re-enable the button
	btn_close.disabled = false

	if response_code == 200:
		# Leave request successful, now emit close_pressed
		close_pressed.emit()
	else:
		# Optionally show error message
		print("Failed to leave lobby:", response_code, body)
