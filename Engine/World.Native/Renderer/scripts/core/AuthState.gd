extends Node
class_name AuthState

const SAVE_PATH := "user://auth.cfg"

var token: String = ""

func is_logged_in() -> bool:
	return token != ""

# ----------------------------
# SAVE TOKEN
# ----------------------------
func save_token(new_token: String) -> void:
	token = new_token

	var cfg := ConfigFile.new()
	cfg.set_value("auth", "token", token)
	cfg.save(SAVE_PATH)

# ----------------------------
# LOAD TOKEN
# ----------------------------
func load_token() -> bool:
	var cfg := ConfigFile.new()
	var err := cfg.load(SAVE_PATH)
	if err != OK:
		return false

	token = cfg.get_value("auth", "token", "")
	return token != ""

# ----------------------------
# CLEAR TOKEN (LOGOUT)
# ----------------------------
func clear_token() -> void:
	token = ""
	var cfg := ConfigFile.new()
	cfg.save(SAVE_PATH) # overwrite empty
