extends Node
class_name GameRoot

signal websocket_connected()
signal enter_room_ok(room_state: int)
signal game_step(step: int)
signal game_out()
signal auth_failed(reason: String)

const WIDTH := Constants.WORLD_WIDTH
const HEIGHT := Constants.WORLD_HEIGHT

@export var min_zoom := 0.3
@export var max_zoom := 8.0

var sm: GameStateMachine
var net: NetworkService
var signal_router: MessageRouter

var world_svc: WorldService
var world_renderer: WorldRenderer
var input_svc: InputService
var ui: ComponentManager
var render_svc: RenderService

var player_no: int = -1
var player_count: int = 150
var to_player: int = -1
var current_room_id: int = -1
var my_army: int = 0

@onready var caption_layer: CaptionLayer = $"../CaptionLayer"
@onready var camera: Camera2D = $"../Camera2D"
@onready var action_popup := $"../ActionPopup"
@onready var background: Sprite2D = $"../Background"


# -----------------------------------------------------------------------------
# Lifecycle
# -----------------------------------------------------------------------------
func _enter_tree() -> void:
	print("ENTER TREE GameRoot:", get_instance_id())


func _ready() -> void:
	_init_state_machine()
	_init_routers()
	_init_services()
	_connect_signals()
	_register_routes()
	_init_world()


func _exit_tree() -> void:
	_stop_render()
	_shutdown_network()

# -----------------------------------------------------------------------------
# Init
# -----------------------------------------------------------------------------
func _init_state_machine() -> void:
	sm = get_tree().get_first_node_in_group("app_state") as GameStateMachine
	if sm == null:
		sm = GameStateMachine.new()
		add_child(sm)


func _init_routers() -> void:
	signal_router = MessageRouter.new()
	add_child(signal_router)


func _init_services() -> void:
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

	render_svc = RenderService.new()
	add_child(render_svc)


func _init_world() -> void:
	player_count = Constants.INITIAL_PLAYER_COUNT
	world_svc.setup(WIDTH, HEIGHT, player_count, 0)

	input_svc.setup(world_renderer, WIDTH, HEIGHT)
	input_svc.initiate.connect(_on_initiate)
	input_svc.attack.connect(_on_attack)

	ui.ready_pressed.connect(_on_ready_pressed)
	ui.lobby_close_pressed.connect(_on_lobby_close_pressed)
	ui.out_clicked.connect(_on_game_out_clicked)

	action_popup.action_selected.connect(_on_popup_action)


func _connect_signals() -> void:
	net.connected.connect(_on_ws_connected)
	net.signal_message.connect(func(obj: Dictionary): signal_router.route(obj))

	# Auth vs close must be different signatures
	net.auth_failed.connect(_on_auth_failed)   # (reason)

	# If your NetworkService uses 'closed', connect that instead.
	net.ws_closed.connect(_on_ws_closed)       # (code, reason)


# -----------------------------------------------------------------------------
# Public API (called from Main)
# -----------------------------------------------------------------------------
func setup_with_token(token: String) -> void:
	if token.is_empty():
		push_warning("Empty token, not connecting")
		return
	print("🔐 Setting up network with token")
	net.setup(Constants.SIGNAL_URL, token)


func show_lobby() -> void:
	ui.show_lobby()


func hide_lobby() -> void:
	ui.hide_lobby()


func start_countdown() -> void:
	ui.hide_lobby()
	_stop_render()
	render_svc.start_render_thread(world_svc, world_renderer, Constants.RENDER_INTERVAL)
	ui.show_game_ui()


func start_playing() -> void:
	world_svc.start_simulation()


func reset_connection() -> void:
	_stop_render()
	_leave_room_local("reset_connection")
	_shutdown_network()


func enter_room(room_id: int, player_label: String) -> void:
	if net == null:
		return
	net.send_signal({
		"type": "enter_room",
		"roomId": room_id,
		"playerLabel": player_label
	})


# -----------------------------------------------------------------------------
# Network callbacks
# -----------------------------------------------------------------------------
func _on_ws_connected() -> void:
	websocket_connected.emit()


func _on_auth_failed(reason: String) -> void:
	print("[GameRoot] auth_failed:", reason)
	reset_connection()
	auth_failed.emit(reason)


func _on_ws_closed(code: int, reason: String) -> void:
	print("[GameRoot] ws_closed:", code, reason)
	# For non-auth close you still want to go back to room select
	reset_connection()
	game_out.emit()


# -----------------------------------------------------------------------------
# UI callbacks
# -----------------------------------------------------------------------------
func _on_ready_pressed() -> void:
	if sm == null or not sm.is_lobby():
		return
	net.send_signal({"type": "enter_game"})


func _on_lobby_close_pressed() -> void:
	ui.hide_lobby()
	game_out.emit()


func _on_game_out_clicked() -> void:
	_request_leave_room("user_click")


# -----------------------------------------------------------------------------
# Leave room
# -----------------------------------------------------------------------------
func _request_leave_room(why: String) -> void:
	print("[GameRoot] out_room:", why)

	if current_room_id < 0 or player_no < 0:
		_leave_room_local("no_room")
		game_out.emit()
		return

	set_process_input(false)
	set_process_unhandled_input(false)

	net.send_signal({
		"type": "out_room",
		"roomId": current_room_id,
		"playerNo": player_no
	})

	_leave_room_local("leave_room:" + why)
	game_out.emit()

	set_process_input(true)
	set_process_unhandled_input(true)


func _leave_room_local(why: String) -> void:
	print("[GameRoot] local leave:", why)
	player_no = -1
	current_room_id = -1
	to_player = -1
	my_army = 0


# -----------------------------------------------------------------------------
# Routes
# -----------------------------------------------------------------------------
func _register_routes() -> void:
	signal_router.register("enter_room_ok", func(obj: Dictionary):
		#player_no = int(obj.get("playerNo", -1))
		current_room_id = int(obj.get("roomId", -1))
		set_room_background(current_room_id)

		var room_state := int(obj.get("roomState", -1))
		enter_room_ok.emit(room_state)
	)

	signal_router.register("player_no", func(obj: Dictionary):
		player_no = obj.get("playerNo", 0)
		print("playerNo: ", player_no)
	)
	signal_router.register("game_start", func(obj: Dictionary):
		game_step.emit(int(obj.get("step", 0)))
	)
	
	signal_router.register("init_players", func(obj: Dictionary):
		var gamePlayers: Array = obj.get("gamePlayers", [])
		world_svc.set_players(gamePlayers)
	)

	signal_router.register("room_state", func(obj: Dictionary):
		var room_list: Array = obj.get("roomPlayers", [])
		var game_list: Array = obj.get("gamePlayers", [])
		ui.update_lobby_players(room_list, game_list)
	)
	
	signal_router.register("update_armies", func(obj: Dictionary):
		var armies: Array = obj.get("Armies", [])
		if player_no >= 0 and player_no < armies.size():
			my_army = int(armies[player_no])
		caption_layer.update_armies(armies)
	)

	signal_router.register("tick", func(obj: Dictionary):
		world_svc.insert_actions(obj.get("actions", []))
	)

	signal_router.register("player_caption", func(obj: Dictionary):
		var dtos: Array = obj.get("Captions", [])
		caption_layer.update_captions(dtos)
		ui.update_player_territories(dtos)
	)

	signal_router.register("player_defeated", func(obj: Dictionary) -> void:
		if not obj.has("DefeatedPlayers"):
			return

		var defeated_players: Array = obj["DefeatedPlayers"]
		var count := defeated_players.size()
		if count == 0:
			return

		if count == 1:
			var item = defeated_players[0]
			if typeof(item) != TYPE_DICTIONARY:
				return

			var pno := int(item.get("PlayerNo", -1))
			var pname := String(item.get("PlayerName", "")).strip_edges()
			var display_name := pname if not pname.is_empty() else "Player%d" % pno

			ui.push_message("%s has been defeated!" % display_name, Color.RED)
			return

		ui.push_message("%d players have been defeated!" % count, Color.RED)
	)


# -----------------------------------------------------------------------------
# Input callbacks
# -----------------------------------------------------------------------------
func _on_initiate(pos: Vector2) -> void:
	if sm == null:
		return
	if not sm.is_countdown() and not sm.is_lobby():
		return

	net.send_signal({
		"type": "init_player",
		"initX": int(pos.x),
		"initY": int(pos.y)
	})


func _on_attack(pos: Vector2) -> void:
	if sm == null or not sm.is_playing():
		return

	var x := int(pos.x)
	var y := int(pos.y)
	to_player = world_svc.get_owner_value(x, y)

	if to_player == player_no:
		return

	action_popup.show_at(pos)


func _on_popup_action(action: int, pos: Vector2) -> void:
	match action:
		1:
			var x := int(pos.x)
			var y := int(pos.y)
			to_player = world_svc.get_owner_value(x, y)

			var army_ratio := ui._get_army_pro()
			var armies_attack := my_army * army_ratio / 100
			
			net.send_signal({
				"type": "action_message",
				"actionType": 1,
				"fromPlayer": player_no,
				"toPlayer": to_player,
				"amount": armies_attack
			})
		2: print("Popupaction 2")
		3: print("Popupaction 3")
		4: print("Popupaction 4")

	action_popup.hide()


# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
func _stop_render() -> void:
	if render_svc:
		render_svc.stop()


func _shutdown_network() -> void:
	if net:
		net.shutdown()


func _create_player_palette(count: int) -> PackedColorArray:
	var colors := PackedColorArray()
	colors.append(Color(0, 0, 0, 0.0))

	var denom := float(max(count - 1, 1))
	for i in range(1, count):
		var hue := float(i - 1) / denom
		colors.append(Color.from_hsv(hue, 0.8, 0.9))

	return colors


func set_room_background(room_id: int) -> void:
	var path := "res://assets/backgrounds/room_%d.png" % room_id
	if not ResourceLoader.exists(path):
		push_warning("Background not found: " + path)
		return
	background.texture = load(path) as Texture2D
