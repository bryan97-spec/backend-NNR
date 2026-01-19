extends Node
class_name GameRoot

const WIDTH := Constants.WORLD_WIDTH
const HEIGHT := Constants.WORLD_HEIGHT

var sm: GameStateMachine
var net: NetworkService
var signal_router: MessageRouter
var game_router: MessageRouter

var world_svc: WorldService
var world_renderer: WorldRenderer
var input_svc: InputService
var ui: ComponentManager

var render_svc: RenderService
var hash_thread_svc: HashThreadService

var player_no: int = -1
var player_count: int = 150
var to_player:int = -1

@onready var caption_layer: CaptionLayer = $"../CaptionLayer"

func _enter_tree():
	print("ENTER TREE GameRoot:", get_instance_id())


func _ready() -> void:
	# Core
	sm = GameStateMachine.new()
	add_child(sm)

	signal_router = MessageRouter.new()
	add_child(signal_router)

	game_router = MessageRouter.new()
	add_child(game_router)

	# Services
	net = NetworkService.new()
	add_child(net)

	world_svc = WorldService.new()
	add_child(world_svc)
	
	world_renderer = WorldRenderer.new()
	world_renderer.setup(Constants.WORLD_WIDTH, Constants.WORLD_HEIGHT, _create_player_palette(player_count))

	add_child(world_renderer)

	input_svc = InputService.new()
	add_child(input_svc)

	ui = ComponentManager.new()
	add_child(ui)
	ui.setup()
	ui.hide_all()
	ui.enter_room_pressed.connect(_on_enter_room_pressed)
	#ui.enter_game_pressed.connect(_on_enter_game_pressed)
	ui.ready_pressed.connect(_on_ready_pressed)
	ui.popup_action_selected.connect(_on_popup_action)

	# Routing
	_register_routes()

	# World init
	player_count = Constants.INITIAL_PLAYER_COUNT
	world_svc.setup(WIDTH, HEIGHT, player_count)

	# Render thread (owns renderer)
	render_svc = RenderService.new()
	add_child(render_svc)
	
	# Input uses renderer for coordinate mapping
	input_svc.setup(world_renderer, WIDTH, HEIGHT)
	input_svc.initiate.connect(_on_initiate)
	input_svc.attack.connect(_on_attack)

	# Hash thread
	hash_thread_svc = HashThreadService.new()
	add_child(hash_thread_svc)
	hash_thread_svc.start(world_svc, Constants.HASH_INTERVAL, Callable(self, "_on_hash_ready"))

	# Network
	net.connected.connect(_on_signal_connected)
	net.signal_message.connect(func(obj: Dictionary): signal_router.route(obj))
	net.game_message.connect(func(obj: Dictionary): game_router.route(obj))
	net.setup(Constants.SIGNAL_URL, Constants.TOKEN)

	sm.set_state(GameStateMachine.State.DISCONNECTED)


func _process(_delta: float) -> void:
	# MAIN THREAD: poll WebRTC receive
	net.poll_game_messages()

func _exit_tree() -> void:
	if hash_thread_svc:
		hash_thread_svc.stop()
	if render_svc:
		render_svc.stop()

func _on_signal_connected() -> void:
	#ui.create_ui()
	ui.show_enter_room()


func _on_enter_room_pressed() -> void:
	net.send_signal({"type": "enter_room", "roomId": Constants.ROOM_ID})


func _on_ready_pressed() -> void:
	if not sm.is_lobby():
		return
	net.send_game({"type": "enter_game"})


func _on_hash_ready(tick: int, hash_hex: String) -> void:
	# MAIN THREAD ONLY
	if net.rtc == null:
		return
	net.send_game({
		"type": "hash_check",
		"tick": tick,
		"stateHash": hash_hex
	})


func _register_routes() -> void:
	# WebSocket messages
	signal_router.register("enter_room_ok", func(obj: Dictionary):
		player_no = int(obj.get("playerNo", -1))
		net.start_webrtc()
		var room_state = obj.get("roomState", -1)
		if room_state == 1:
			#ui.show_enter_game()
			ui.show_lobby()
			sm.set_state(GameStateMachine.State.LOBBY)
		elif room_state == 2:
			print("Game already running")
			sm.set_state(GameStateMachine.State.PLAYING)
	)


	signal_router.register("answer", func(obj: Dictionary):
		if net.rtc:
			net.rtc.apply_answer("answer", str(obj.get("sdp", "")))
	)


	signal_router.register("ice", func(obj: Dictionary):
		if net.rtc:
			net.rtc.add_ice(obj)
	)

	# WebRTC messages
	game_router.register("enter_game_ok", func(obj: Dictionary):
		player_no = int(obj.get("playerIndex", -1))
	)

	game_router.register("room_state", func(obj: Dictionary):
		var room_list: Array = obj.get("roomPlayers", [])
		var game_list: Array = obj.get("gamePlayers", [])
		ui.update_lobby_players(room_list, game_list)
	)
	
	game_router.register("init_players", func(obj: Dictionary):
		var gamePlayers: Array = obj.get("gamePlayers", [])
		world_svc.set_players(gamePlayers)
	)

	game_router.register("tick", func(obj: Dictionary):
		var tick := int(obj.get("tick", 0))
		var actions: Array = obj.get("actions", [])
		world_svc.insert_actions(actions, tick)
	)

	game_router.register("game_start", func(obj: Dictionary):
		var step := int(obj.get("step", 0))
		if step == 1:
			sm.set_state(GameStateMachine.State.COUNTDOWN)
			ui.hide_lobby()
			render_svc.start_render_thread(
				world_svc,
				world_renderer,
				WIDTH,
				HEIGHT,
				_create_player_palette(player_count),
				Constants.RENDER_INTERVAL
			)
			ui.show_game_ui()
		elif step == 2:
			sm.set_state(GameStateMachine.State.PLAYING)
			world_svc.start_simulation()
	)

	game_router.register("player_no", func(obj: Dictionary):
		player_no = int(obj.get("playerNo", -1))
		print("playerNo", player_no)
		
	)

	game_router.register("hash_state", func(obj: Dictionary):
		var is_Matched := bool(obj.get("isMatch", 0))
		if not is_Matched:
			print(obj)
	)
	
	game_router.register("player_caption", func(obj: Dictionary):
		var dtos: Array = obj.get("Captions", [])
		caption_layer.update_captions(dtos)
	)

func _on_initiate(pos: Vector2) -> void:
	if not sm.is_countdown() and not sm.is_lobby():
		return
	net.send_game({
		"type": "initate_player",
		"initX": int(pos.x),
		"initY": int(pos.y)
	})

func _on_attack(pos: Vector2) -> void:
	if not sm.is_playing():
		return

	var x := int(pos.x)
	var y := int(pos.y)
	#input_svc.set_enabled(false)
	if to_player == player_no:
		return
	var position:Vector2 = Vector2(x, y)
	ui.show_action_popup(position)


func _on_popup_action(action: int, pos: Vector2) -> void:
	match action:
		1:
			var x := int(pos.x)
			var y := int(pos.y)
			to_player = world_svc.get_owner_value(x, y)
			net.send_game({
				"actionType": 1,
				"fromPlayer": player_no,
				"toPlayer": to_player,
				"amount": 1000
			})
			
		2: print("Popupaction 2")
		3: print("Popupaction 3")
		4: print("Popupaction 4")
	ui.hide_action_popup()
	
func _create_player_palette(count: int) -> PackedColorArray:
	var colors := PackedColorArray()
	colors.append(Color(0, 0, 0, 0.0))

	var denom := float(max(count - 1, 1))
	for i in range(1, count):
		var hue := float(i - 1) / denom
		colors.append(Color.from_hsv(hue, 0.8, 0.9))
	return colors
