extends Control

@onready var enter_room := $UILayer/EnterRoom
@onready var world := $Panel/Padding/SubViewportContainer/SubViewport/World
@onready var login := $UILayer/LoginScreen
@onready var signup := $UILayer/RegisterScreen
@onready var shop := $UILayer/ShopScreen

var app_state: GameStateMachine

# Keep intent until ws connects
var _pending_room_id: int = -1
var _pending_player_label: String = ""


func _enter_tree() -> void:
	_init_app_state()

func _ready() -> void:
	_setup_initial_ui()
	_connect_ui_signals()
	_connect_world_signals()
	app_state.changed.connect(_on_state_changed)

	_boot()


# -----------------------------------------------------------------------------
# Boot: DO NOT connect websocket here
# -----------------------------------------------------------------------------
func _boot() -> void:
	if _AuthState.load_token() and not _AuthState.token.is_empty():
		# ✅ token exists, but ws not connected yet
		app_state.transition(GameStateMachine.State.ROOM_SELECT)
	else:
		app_state.transition(GameStateMachine.State.AUTH)


func _init_app_state() -> void:
	app_state = get_tree().get_first_node_in_group("app_state") as GameStateMachine
	if app_state == null:
		app_state = GameStateMachine.new()
		app_state.name = "AppState"
		add_child(app_state)
		app_state.add_to_group("app_state")

func _setup_initial_ui() -> void:
	shop.hide()
	enter_room.hide()
	login.hide()
	signup.hide()


# -----------------------------------------------------------------------------
# Signals
# -----------------------------------------------------------------------------
func _connect_ui_signals() -> void:
	enter_room.room_selected.connect(_on_room_selected)
	enter_room.login_pressed.connect(_on_login_requested_from_enter_room)
	enter_room.shop_pressed.connect(_on_shop_pressed)

	login.login_success.connect(_on_login_success)
	login.to_reg_press.connect(_on_signup_requested)
	login.logout_api_done.connect(_on_logout_api_done)

	signup.to_login_pressed.connect(_on_login_requested_from_signup)
	signup.register_success.connect(_on_register_success)

	shop.auth_required.connect(func():
		_AuthState.clear_token()
		app_state.transition(GameStateMachine.State.AUTH)
	)

func _connect_world_signals() -> void:
	world.websocket_connected.connect(_on_ws_connected)
	#world.enter_room_ok.connect(_on_enter_room_ok)
	world.game_out.connect(_on_game_out)
	world.game_step.connect(_on_game_step)
	world.auth_failed.connect(_on_auth_failed)


# -----------------------------------------------------------------------------
# Auth
# -----------------------------------------------------------------------------
func _on_login_success(token: String) -> void:
	_AuthState.save_token(token)
	# ✅ still not connecting ws here
	app_state.transition(GameStateMachine.State.ROOM_SELECT)

func _on_auth_failed(_reason: String) -> void:
	_AuthState.clear_token()
	# also ensure ws is closed
	if world.has_method("reset_connection"):
		world.reset_connection()
	app_state.transition(GameStateMachine.State.AUTH)


# -----------------------------------------------------------------------------
# Room select -> connect websocket -> enter room
# -----------------------------------------------------------------------------
func _on_room_selected(room_id: int, player_label: String, token: String) -> void:
	#var token := _AuthState.token if _AuthState.load_token() else ""
	#if token.is_empty():
		#_AuthState.clear_token()
		#app_state.transition(GameStateMachine.State.AUTH)
		#return

	# save intent until ws connected
	_pending_room_id = room_id
	_pending_player_label = player_label

	app_state.transition(GameStateMachine.State.CONNECTING)
	print(token)
	# ✅ connect websocket ONLY now
	world.setup_with_token(token)

func _on_ws_connected() -> void:
	# websocket ready, now enter room
	if _pending_room_id >= 0:
		#world.enter_room(_pending_room_id, _pending_player_label)
		#_pending_room_id = -1
		#_pending_player_label = ""
		print("socket connected")
		world.set_room_id(_pending_room_id)
		app_state.transition(GameStateMachine.State.LOBBY)
	else:
		# no pending room => just go back to select
		app_state.transition(GameStateMachine.State.ROOM_SELECT)


# -----------------------------------------------------------------------------
# Leaving room: close websocket
# -----------------------------------------------------------------------------
func _on_game_out() -> void:
	# ✅ close ws when leaving room
	if world.has_method("reset_connection"):
		world.reset_connection()
	else:
		# fallback if your GameRoot exposes net
		# world.net.shutdown()
		pass

	app_state.transition(GameStateMachine.State.ROOM_SELECT)


# -----------------------------------------------------------------------------
# Room/game state transitions
# -----------------------------------------------------------------------------
#func _on_enter_room_ok(room_state: int) -> void:
	#match room_state:
		#1: app_state.transition(GameStateMachine.State.LOBBY)
		#2: app_state.transition(GameStateMachine.State.PLAYING)
		#_: app_state.transition(GameStateMachine.State.ROOM_SELECT)

func _on_game_step(step: int) -> void:
	match step:
		1: 
			if app_state.is_lobby():
				app_state.transition(GameStateMachine.State.INIT)
		2: 
			if app_state.is_init_step():
				app_state.transition(GameStateMachine.State.PLAYING)
		_: pass


# -----------------------------------------------------------------------------
# Navigation helpers
# -----------------------------------------------------------------------------
func _on_signup_requested() -> void:
	_show_signup()

func _on_login_requested_from_signup() -> void:
	_show_login()

func _on_login_requested_from_enter_room() -> void:
	#_AuthState.clear_token()
	# also ensure ws closed
	if world.has_method("reset_connection"):
		world.reset_connection()
	app_state.transition(GameStateMachine.State.AUTH)

func _on_register_success() -> void:
	_show_login()

func _on_shop_pressed() -> void:
	shop.open()


# -----------------------------------------------------------------------------
# State -> UI
# -----------------------------------------------------------------------------
func _on_state_changed(new_state: int, _old_state: int) -> void:
	match new_state:
		GameStateMachine.State.AUTH:
			shop.hide()
			enter_room.hide()
			world.hide_lobby()
			_show_login()

		GameStateMachine.State.CONNECTING:
			shop.hide()
			login.hide()
			signup.hide()
			enter_room.hide()
			world.hide_lobby()

		GameStateMachine.State.ROOM_SELECT:
			shop.hide()
			login.hide()
			signup.hide()
			enter_room.show()
			world.hide_lobby()

		GameStateMachine.State.LOBBY:
			shop.hide()
			login.hide()
			signup.hide()
			enter_room.hide()
			world.show_lobby()

		GameStateMachine.State.INIT:
			shop.hide()
			enter_room.hide()
			world.start_countdown()

		GameStateMachine.State.PLAYING:
			shop.hide()
			enter_room.hide()
			world.start_playing()

		_:
			pass


func _show_login() -> void:
	signup.hide()
	login.show()

func _show_signup() -> void:
	login.hide()
	signup.show()
	

func _on_logout_api_done() -> void:
	# close websocket
	if world.has_method("reset_connection"):
		world.reset_connection()

	# clear token
	_AuthState.clear_token()

	_pending_room_id = -1
	_pending_player_label = ""

	app_state.transition(GameStateMachine.State.AUTH)
