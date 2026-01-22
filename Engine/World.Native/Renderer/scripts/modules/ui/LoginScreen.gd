extends Control
class_name LoginScreen

signal login_success(token: String)
signal to_reg_press()

@onready var email_input: LineEdit = $Login/VBoxContainer/EmailInput
@onready var password_input: LineEdit = $Login/VBoxContainer/PasswordInput
@onready var btn_login: Button = $Login/VBoxContainer/BtnLogin
@onready var lbl_error: Label = $Login/VBoxContainer/LblError
@onready var to_reg: LinkButton = $Login/VBoxContainer/ToReg

var http := HTTPRequest.new()

func _ready() -> void:
	add_child(http)
	btn_login.pressed.connect(_on_login_pressed)
	to_reg.pressed.connect(_on_reg_pressed)
	http.request_completed.connect(_on_request_completed)
	lbl_error.text = ""


func _on_reg_pressed() -> void:
	to_reg_press.emit()

func _on_login_pressed() -> void:
	lbl_error.text = ""

	var email := email_input.text.strip_edges()
	var password := password_input.text

	if email.is_empty() or password.is_empty():
		lbl_error.text = "Email and password are required"
		return

	btn_login.disabled = true

	var body := {
		"email": email,
		"password": password
	}

	var json := JSON.stringify(body)

	var headers := [
		"Content-Type: application/json"
	]

	var err := http.request(
		Constants.API_BASE_URL + "/api/Auth/login",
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
	var token: String = data.get("accessToken", "")
	if token == "":
		lbl_error.text = "Missing token"
		return

	# ✅ SUCCESS
	login_success.emit(token)
