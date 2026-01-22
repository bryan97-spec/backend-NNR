extends Control

@onready var enter_room := $UILayer/EnterRoom
@onready var world := $Panel/Padding/SubViewportContainer/SubViewport/World
@onready var login := $UILayer/LoginScreen
@onready var signup := $UILayer/RegisterScreen

var app_state: GameStateMachine


# -----------------------------------------------------------------------------
# Lifecycle
# -----------------------------------------------------------------------------
func _enter_tree() -> void:
	_init_app_state()


func _ready() -> void:
	_setup_initial_ui()
	_connect_ui_signals()
	_connect_world_signals()
	app_state.changed.connect(_on_state_changed)

	_boot()


# -----------------------------------------------------------------------------
# Init / Boot
# -----------------------------------------------------------------------------
func _init_app_state() -> void:
	app_state = get_tree().get_first_node_in_group("app_state") as GameStateMachine
	if app_state == null:
		app_state = GameStateMachine.new()
		app_state.name = "AppState"
		add_child(app_state)
		app_state.add_to_group("app_state")


func _setup_initial_ui() -> void:
	# Start hidden; state machine will show correct screen
	enter_room.hide()
	login.hide()
	signup.hide()


func _boot() -> void:
	if _AuthState.load_token():
		app_state.transition(GameStateMachine.State.CONNECTING)
		world.setup_with_token(_AuthState.token)
	else:
		app_state.transition(GameStateMachine.State.AUTH)


# -----------------------------------------------------------------------------
# Signal wiring
# -----------------------------------------------------------------------------
func _connect_ui_signals() -> void:
	# EnterRoom
	enter_room.room_selected.connect(_on_room_selected)
	enter_room.login_pressed.connect(_on_login_requested_from_enter_room)

	# Login
	login.login_success.connect(_on_login_success)
	login.to_reg_press.connect(_on_signup_requested)

	# Signup
	signup.to_login_pressed.connect(_on_login_requested_from_signup)
	signup.register_success.connect(_on_register_success)


func _connect_world_signals() -> void:
	world.websocket_connected.connect(_on_ws_connected)
	world.enter_room_ok.connect(_on_enter_room_ok)
	world.game_out.connect(_on_game_out)
	world.game_step.connect(_on_game_step)
	world.auth_failed.connect(_on_auth_failed)


# -----------------------------------------------------------------------------
# UI navigation
# -----------------------------------------------------------------------------
func _on_signup_requested() -> void:
	_show_signup()


func _on_login_requested_from_signup() -> void:
	_show_login()


func _on_login_requested_from_enter_room() -> void:
	# user intentionally returns to login
	_AuthState.clear_token()
	app_state.transition(GameStateMachine.State.AUTH)


func _on_register_success() -> void:
	# After successful signup, go back to login
	_show_login()


# -----------------------------------------------------------------------------
# Auth / World events
# -----------------------------------------------------------------------------
func _on_login_success(token: String) -> void:
	_AuthState.save_token(token)
	app_state.transition(GameStateMachine.State.CONNECTING)
	world.setup_with_token(token)


func _on_auth_failed(_reason: String) -> void:
	_AuthState.clear_token()
	app_state.transition(GameStateMachine.State.AUTH)


func _on_ws_connected() -> void:
	print("websocket connected")
	app_state.transition(GameStateMachine.State.CONNECTED)
	app_state.transition(GameStateMachine.State.ROOM_SELECT)


# -----------------------------------------------------------------------------
# Room / Game events
# -----------------------------------------------------------------------------
func _on_room_selected(room_id: int, player_label: String) -> void:
	print("on_room_selected", room_id)
	world.enter_room(room_id, player_label)


func _on_enter_room_ok(room_state: int) -> void:
	match room_state:
		1: app_state.transition(GameStateMachine.State.LOBBY)
		2: app_state.transition(GameStateMachine.State.PLAYING)
		_: app_state.transition(GameStateMachine.State.ROOM_SELECT)


func _on_game_step(step: int) -> void:
	match step:
		1: app_state.transition(GameStateMachine.State.COUNTDOWN)
		2: app_state.transition(GameStateMachine.State.PLAYING)
		_: pass


func _on_game_out() -> void:
	app_state.transition(GameStateMachine.State.ROOM_SELECT)


# -----------------------------------------------------------------------------
# State -> UI rendering
# -----------------------------------------------------------------------------
func _on_state_changed(new_state: int, _old_state: int) -> void:
	match new_state:
		GameStateMachine.State.AUTH:
			_show_login()
			enter_room.hide()
			world.hide_lobby()

		GameStateMachine.State.CONNECTING:
			# don’t show enter room until websocket connected
			login.hide()
			signup.hide()
			enter_room.hide()
			world.hide_lobby()

		GameStateMachine.State.ROOM_SELECT:
			login.hide()
			signup.hide()
			enter_room.show()
			world.hide_lobby()

		GameStateMachine.State.LOBBY:
			login.hide()
			signup.hide()
			enter_room.hide()
			world.show_lobby()

		GameStateMachine.State.COUNTDOWN:
			login.hide()
			signup.hide()
			enter_room.hide()
			world.start_countdown()

		GameStateMachine.State.PLAYING:
			login.hide()
			signup.hide()
			enter_room.hide()
			world.start_playing()

		_:
			pass


# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
func _show_login() -> void:
	signup.hide()
	login.show()


func _show_signup() -> void:
	login.hide()
	signup.show()
