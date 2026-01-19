extends HBoxContainer
class_name PlayerItem

@onready var dot: ColorRect = $Dot
@onready var lbl: Label = $LblName
# Called when the node enters the scene tree for the first time.
var player_id: String = ""
const COLOR_IN_GAME := Color(0.2, 0.8, 0.2)   # green
const COLOR_IN_ROOM := Color(1, 1, 1)         # white

func set_player(id: String, name: String, in_game: bool) -> void:
	player_id = id
	lbl.text = name
	dot.color = COLOR_IN_GAME if in_game else COLOR_IN_ROOM
