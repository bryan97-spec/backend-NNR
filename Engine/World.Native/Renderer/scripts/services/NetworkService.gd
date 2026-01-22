extends Node
class_name NetworkService

signal connected
signal ws_closed(code: int, reason: String)
signal auth_failed(reason: String)
signal signal_message(obj: Dictionary)  # parsed websocket messages

var ws: WebSocketManager

func setup(signal_url: String, token: String) -> void:
	# Allow reconnect (important after logout/login)
	shutdown()

	ws = WebSocketManager.new()
	add_child(ws)

	ws.setup(signal_url, token)
	ws.connected.connect(func(): emit_signal("connected"))
	ws.closed.connect(_on_ws_closed)
	ws.connect_failed.connect(func(err: int):
		# Treat failed handshake/connection as "closed"
		_on_ws_closed(0, "connect_failed:%s" % str(err))
	)
	ws.message_received.connect(_on_ws_message)
	ws.connect_ws()

func shutdown() -> void:
	if ws != null:
		ws.queue_free()
		ws = null

func _on_ws_message(msg: String) -> void:
	var obj = JSON.parse_string(msg)
	if typeof(obj) == TYPE_DICTIONARY:
		# Optional: if your server ever sends auth error as a message
		var t := String(obj.get("type", "")).to_lower()
		if t in ["unauthorized", "auth_failed", "token_expired"]:
			emit_signal("auth_failed", t)
			shutdown()
			return

		emit_signal("signal_message", obj)

func _on_ws_closed(code: int, reason: String) -> void:
	# Decide if this looks like an auth/token problem
	
	if _is_auth_failure(code, reason):
		emit_signal("auth_failed", "token_invalid_or_expired")
		shutdown()
		return

	emit_signal("ws_closed", code, reason)
	shutdown()

func _is_auth_failure(code: int, reason: String) -> bool:
	# Common patterns:
	# - 1008 = policy violation (often used for auth)
	# - 4001/4003/4401/4403 = common custom WS auth close codes
	if code in [1008, 4001, 4003, 4401, 4403]:
		return true

	var r := reason.to_lower()
	if r.find("unauthor") != -1:
		return true
	if r.find("forbidden") != -1:
		return true
	if r.find("token") != -1 and (r.find("expired") != -1 or r.find("invalid") != -1):
		return true
	if r.find("401") != -1 or r.find("403") != -1:
		return true

	# connect_failed:... during handshake can be auth related too
	if r.begins_with("connect_failed"):
		return true

	return false

func send_signal(obj: Dictionary) -> void:
	if ws == null:
		return
	ws.send(JSON.stringify(obj))
