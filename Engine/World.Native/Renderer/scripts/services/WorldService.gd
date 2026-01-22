extends Node
class_name WorldService

var world:WorldLogic

func setup(width: int, height: int, player_count: int, background_player: int) -> void:
	world = WorldLogic.new()
	add_child(world)
	world.init(width, height, player_count, background_player)

func start_simulation() -> void:
	if world:
		world.start_world()

func snapshot() -> PackedByteArray:
	if world == null:
		return PackedByteArray()
	return world.get_data()

func get_owner_value(x: int, y: int) -> int:
	if world == null:
		return -1
	return world.get_owner(x, y)

func set_players(game_players: Array) -> void:
	if world == null:
		return
	if game_players.size() > 0:
		world.init_players(game_players)

func get_boundaries_snapshot() -> Dictionary:
	return {}
	
func insert_actions(actions: Array) -> void:
	if world == null:
		return
	world.insert_actions(actions)

func get_last_tick_hash() -> Dictionary:
	return {}
	#if world == null:
		#return {}
	##var hashes = world.get_tick_hashes()
	#if hashes == null or hashes.is_empty():
		#return {}
	#return hashes[hashes.size() - 1]
