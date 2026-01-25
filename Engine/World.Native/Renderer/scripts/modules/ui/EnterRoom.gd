extends Control
class_name EnterRoom

signal room_selected(room_id: int, player_label: String)
signal login_pressed()
signal shop_pressed()

@onready var player_label := $SelectMode/Panel/Title
@onready var select_mode: CenterContainer = $SelectMode
@onready var multiplayer_btn: Button = $SelectMode/Panel/Buttons/MultiPlayerBtn
@onready var singleplayer_btn: Button = $SelectMode/Panel/Buttons/SinglePlayerBtn

@onready var room_one: Button = $SelectRoom/Rooms/EnterRoom/PanelContainer/RoomOne
@onready var btn_out: Button = $SelectRoom/BntControl/OutBtn
@onready var btn_auth: Button = $Buttons/Hbox/AuthBtn
@onready var btn_shop: Button = $Buttons/Hbox/ShopBtn
@onready var select_room := $SelectRoom
@onready var status_label: Label = $StatusLabel  # (optional) add a label or remove this line

var _label: String = ""
var _http: HTTPRequest
var _pending_room_id: int = -1


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP

	select_room.hide()
	_set_status("")

	_http = HTTPRequest.new()
	add_child(_http)
	_http.request_completed.connect(_on_enter_room_response)

	multiplayer_btn.pressed.connect(_on_multiplayer_pressed)
	singleplayer_btn.pressed.connect(_on_singleplayer_pressed)
	btn_out.pressed.connect(_on_btn_out_click)
	btn_auth.pressed.connect(_on_login)
	btn_shop.pressed.connect(_on_shop)

	room_one.pressed.connect(func(): _request_enter_room(1))


func _get_player_name() -> String:
	return player_label.text.strip_edges()


func _on_login() -> void:
	login_pressed.emit()

func _on_shop() -> void:
	shop_pressed.emit()

func _on_singleplayer_pressed() -> void:
	print("SinglePlayer clicked")
	# TODO: start local game


func _on_multiplayer_pressed() -> void:
	select_mode.hide()
	_label = _get_player_name()
	select_room.show()


func _request_enter_room(room_id: int) -> void:
	_set_status("")

	var token := _AuthState.token if _AuthState.load_token() else ""
	if token.is_empty():
		_set_status("Please login first.")
		login_pressed.emit()
		return

	if _label.is_empty():
		_label = _get_player_name()

	if _label.is_empty():
		_set_status("Please enter a name.")
		return

	_pending_room_id = room_id

	# Disable buttons while request is in flight
	_set_ui_enabled(false)
	_set_status("Entering room...")

	var url := Constants.API_BASE_URL + "/api/Room/enter"  # <-- CHANGE to your real endpoint
	var body := JSON.stringify({
		"roomId": room_id,
		"playerName": _label
	})

	var headers := PackedStringArray([
		"Content-Type: application/json",
		"Authorization: Bearer " + token
	])
	_set_status("Sending request to enter room")
	var err := _http.request(url, headers, HTTPClient.METHOD_POST, body)
	if err != OK:
		_set_ui_enabled(true)
		_set_status("Failed to send request. Error: %s" % str(err))


func _on_enter_room_response(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	_set_ui_enabled(true)

	# Network failure / TLS fail / etc.
	if result != HTTPRequest.RESULT_SUCCESS:
		_set_status("Network error. result=%d code=%d" % [result, response_code])
		return

	var text := body.get_string_from_utf8()
	var data: Variant = JSON.parse_string(text)

	# Unauthorized / expired token
	if response_code == 401 or response_code == 403:
		_set_status("Session expired. Please login again.")
		_AuthState.clear_token()
		login_pressed.emit()
		return

	# Your API might always return 200 with {success:false}, so handle that too.
	if typeof(data) == TYPE_DICTIONARY:
		var d := data as Dictionary
		var ok := bool(d.get("success", false))

		if ok:
			_set_status("")
			room_selected.emit(_pending_room_id, _label)
			return

		# if server returns an error code/message
		var msg := ""
		if d.has("message"):
			msg = String(d["message"])
		elif d.has("errorCode"):
			msg = "Enter room failed. ErrorCode: %s" % str(d["errorCode"])
		else:
			msg = "Enter room failed."

		# token expired in body (some APIs do this)
		var err_code := String(d.get("errorCode", ""))
		if err_code.to_lower().find("unauthor") != -1 or err_code.to_lower().find("token") != -1:
			_AuthState.clear_token()
			login_pressed.emit()
			return

		_set_status(msg)
		return

	# If not JSON dict, fallback:
	if response_code >= 200 and response_code < 300:
		# assume OK
		room_selected.emit(_pending_room_id, _label)
	else:
		_set_status("Server error (%d): %s" % [response_code, text])


func _on_btn_out_click() -> void:
	select_mode.show()
	select_room.hide()
	_set_status("")


func _set_ui_enabled(enabled: bool) -> void:
	room_one.disabled = not enabled
	btn_out.disabled = not enabled
	multiplayer_btn.disabled = not enabled
	singleplayer_btn.disabled = not enabled


func _set_status(msg: String) -> void:
	# If you don't have StatusLabel node, you can just print
	if status_label:
		status_label.text = msg
	else:
		if msg != "":
			print("[EnterRoom] ", msg)
