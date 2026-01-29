extends Control
class_name RegisterScreen

signal register_success()  # Main/Login can listen and show login screen
signal to_login_pressed()

@onready var UserNameInp: LineEdit = $RegisterPanel/VBoxContainer/UserName
@onready var DisplayNameInp: LineEdit = $RegisterPanel/VBoxContainer/DisplayName
@onready var SelectRoleInp: OptionButton = $RegisterPanel/VBoxContainer/SelectRole
@onready var password_input: LineEdit = $RegisterPanel/VBoxContainer/PasswordInput
@onready var password2_input: LineEdit = $RegisterPanel/VBoxContainer/PasswordInput2
@onready var btn_register: Button = $RegisterPanel/VBoxContainer/BtnReg
@onready var lbl_error: Label = $RegisterPanel/VBoxContainer/LblError
@onready var to_login: LinkButton = $RegisterPanel/VBoxContainer/ToLogin

var _http: HTTPRequest

func _ready() -> void:
	lbl_error.text = ""
	btn_register.pressed.connect(_on_register_pressed)
	to_login.pressed.connect(_on_to_login)

	var popup := SelectRoleInp.get_popup()
	popup.add_theme_constant_override("v_separation", 12)
	
	var style := StyleBoxFlat.new()
	style.content_margin_top = 8
	style.content_margin_bottom = 8
	
	popup.add_theme_stylebox_override("panel", style)
	_http = HTTPRequest.new()
	add_child(_http)
	_http.request_completed.connect(_on_request_completed)

func _on_to_login() -> void:
	to_login_pressed.emit()

func _on_register_pressed() -> void:
	lbl_error.text = ""

	var user_name := UserNameInp.text.strip_edges()
	var disp_name := DisplayNameInp.text.strip_edges()
	var pw := password_input.text
	var pw2 := password2_input.text

	# Basic validation
	if user_name.is_empty():
		_set_error("User name is required.")
		return
	if disp_name.is_empty():
		disp_name = user_name
	
	var index = SelectRoleInp.get_selected_id() # or get_selected()
	var role = SelectRoleInp.get_item_text(index)
		
	if pw.length() < 6:
		_set_error("Password must be at least 6 characters.")
		return
	if pw != pw2:
		_set_error("Passwords do not match.")
		return
	
	
	btn_register.disabled = true

	var payload := {
		"user_name": user_name,
		"display_name": disp_name,
		"password": pw,
		"role": role
	}
	var body := JSON.stringify(payload)

	var headers := PackedStringArray([
		"Content-Type: application/json"
	])

	# NOTE: self-signed HTTPS on localhost often fails in Godot.
	# If request fails with TLS/cert error, use http:// for local dev
	# or install a trusted dev certificate.
	var err := _http.request(
		Constants.API_BASE_URL + "/auth/register", headers, HTTPClient.METHOD_POST, body)
	if err != OK:
		btn_register.disabled = false
		_set_error("Failed to start request. Error: %s" % str(err))


func _on_request_completed(result: int, response_code: int, headers: PackedStringArray, body: PackedByteArray) -> void:
	btn_register.disabled = false
	var text := body.get_string_from_utf8()
	print(text)
	# Network / TLS / connection problems
	if result != HTTPRequest.RESULT_SUCCESS:
		_set_error("Request failed. result=%d code=%d\n%s" % [result, response_code, text])
		return

	# Parse JSON
	var parsed = JSON.parse_string(text)
	if typeof(parsed) != TYPE_DICTIONARY:

		_set_error("Invalid server response:\n%s" % text)
		return

	# Expecting: { "success": true/false, "message": "...", ... }
	var success := bool(parsed.get("success", false))
	if success:
		lbl_error.text = ""

		register_success.emit()
		return

	# Failure message
	var msg := String(parsed.get("message", "Registration failed."))
	_set_error(msg)


func _set_error(msg: String) -> void:
	lbl_error.text = msg
