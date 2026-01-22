extends Control
class_name LobbyScreen

signal ready_pressed
signal close_pressed

@onready var lbl_players: Label = $PanelContainer/RootBox/MainBody/PlayersPanel/PlayersVBox/LblPlayersTitle
@onready var players_grid: GridContainer = $PanelContainer/RootBox/MainBody/PlayersPanel/PlayersVBox/PlayerScroll/PlayerGrid
@onready var btn_ready: Button = $PanelContainer/RootBox/BottomBar/BottomButtons/BtnReady
@onready var btn_close: Button = $PanelContainer/RootBox/BottomBar/BottomButtons/BtnClose

var PlayerItemScene := preload("res://scenes/PlayerItem.tscn")

var player_items: Dictionary = {}

func _ready() -> void:
	btn_ready.pressed.connect(_on_ready_pressed)
	btn_close.pressed.connect(_on_lobby_close_pressed)

func _on_ready_pressed() -> void:
	ready_pressed.emit()

func _on_lobby_close_pressed() -> void:
	close_pressed.emit()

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
