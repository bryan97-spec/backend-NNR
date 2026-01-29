extends Control
class_name LoginScreen

signal login_success(token: String)
signal to_reg_press()
signal logout_api_done

@onready var username_input: LineEdit = $Login/VBoxContainer/UsernameInput
@onready var password_input: LineEdit = $Login/VBoxContainer/PasswordInput
@onready var btn_login: Button = $Login/VBoxContainer/BtnLogin
@onready var lbl_error: Label = $Login/VBoxContainer/LblError
@onready var to_reg: LinkButton = $Login/VBoxContainer/ToReg
@onready var log_jout:Button = $Login/Margin/Logout
var http := HTTPRequest.new()

var http_logout := HTTPRequest.new()

func _ready() -> void:
	add_child(http)
	add_child(http_logout)
	
	btn_login.pressed.connect(_on_login_pressed)
	to_reg.pressed.connect(_on_reg_pressed)
	log_jout.pressed.connect(_on_logout_pressed)
	http.request_completed.connect(_on_request_completed)
	http_logout.request_completed.connect(_on_logout_request_completed)
	lbl_error.text = ""


func _on_reg_pressed() -> void:
	to_reg_press.emit()

func _on_login_pressed() -> void:
	lbl_error.text = ""

	var username := username_input.text.strip_edges()
	var password := password_input.text

	if username.is_empty() or password.is_empty():
		lbl_error.text = "Email and password are required"
		return

	btn_login.disabled = true

	var body := {
		"user_name": username,
		"password": password
	}
	var json := JSON.stringify(body)

	var headers := [
		"Content-Type: application/json"
	]

	var err := http.request(
		Constants.API_BASE_URL + "/auth/login",
		headers,
		HTTPClient.METHOD_POST,
		json
	)

	if err != OK:
		lbl_error.text = "Failed to send request"
		btn_login.disabled = false

func _on_request_completed(
	result: int,
	response_code: int,
	headers: PackedStringArray,
	body: PackedByteArray
) -> void:
	btn_login.disabled = false
	if response_code != 200:
		lbl_error.text = "Invalid email or password"
		return

	var text := body.get_string_from_utf8()
	var data: Dictionary = JSON.parse_string(text)
	if typeof(data) != TYPE_DICTIONARY:
		lbl_error.text = "Invalid server response"
		return
	var token: String = data.get("token", "")
	if token == "":
		lbl_error.text = "Missing token"
		return

	# ✅ SUCCESS
	login_success.emit(token)

func _on_logout_pressed() -> void:
	var token := _AuthState.token if _AuthState.load_token() else ""
	send_logout_request(token)

func send_logout_request(token: String) -> void:
	if token.is_empty():
		logout_api_done.emit()
		return

	var headers := [
		"Content-Type: application/json",
		"Authorization: Bearer " + token
	]

	var err := http_logout.request(
		Constants.API_BASE_URL + "/auth/logout",
		headers,
		HTTPClient.METHOD_POST,
		"{}"
	)
	if err != OK:
		# Even if request fails, we still continue logout
		logout_api_done.emit()

func _on_logout_request_completed(result, response_code, headers, body) -> void:
	logout_api_done.emit()
	
