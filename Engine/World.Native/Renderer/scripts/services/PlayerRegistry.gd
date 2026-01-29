extends Node
class_name PlayerRegistry

# playerNo -> displayName
var players := {}   # Dictionary[int, String]

func clear() -> void:
	players.clear()

func set_players(game_players: Array) -> void:
	players.clear()

	for item in game_players:
		if typeof(item) != TYPE_DICTIONARY:
			continue

		var pno := int(item.get("PlayerNo", -1))
		if pno < 0:
			continue

		var name := String(item.get("DisplayName", "")).strip_edges()
		if name.is_empty():
			name = "Player%d" % pno

		players[pno] = name


func get_player_name(player_no: int) -> String:
	return players.get(player_no, "Player%d" % player_no)

func fet_player_names() -> Dictionary:
	return players
