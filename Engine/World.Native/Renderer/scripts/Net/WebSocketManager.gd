extends Node
class_name WebSocketManager

signal connected
signal closed(code: int, reason: String)
signal connect_failed(err: int) # ✅ ADD THIS
signal message_received(msg: String)

var ws := WebSocketPeer.new()
var signaling_url: String = ""
var token: String = ""

var is_connected := false
var connecting := false


func setup(url: String, jwt: String) -> void:
	signaling_url = url
	token = jwt


func connect_ws() -> void:
	if connecting:
		return

	connecting = true
	is_connected = false

	var url_with_token := "%s?token=%s" % [signaling_url, token]
	ws = WebSocketPeer.new()
	#ws.handshake_headers = PackedStringArray([
		#"Authorization: Bearer %s" % token
	#])

	var err := ws.connect_to_url(url_with_token)
	if err != OK:
		connecting = false
		push_error("WebSocket connect_to_url failed: %s" % str(err))
		connect_failed.emit(err) # ✅ EMIT
		return


func _process(_delta: float) -> void:
	ws.poll()

	match ws.get_ready_state():
		WebSocketPeer.STATE_OPEN:
			if not is_connected:
				is_connected = true
				connecting = false
				connected.emit()

			while ws.get_available_packet_count() > 0:
				var msg := ws.get_packet().get_string_from_utf8()
				message_received.emit(msg)

		WebSocketPeer.STATE_CLOSING:
			pass

		WebSocketPeer.STATE_CLOSED:
			if connecting or is_connected:
				var code := int(ws.get_close_code())
				var reason := String(ws.get_close_reason())
				closed.emit(code, reason)

			connecting = false
			is_connected = false


func send(msg: String) -> void:
	if ws.get_ready_state() != WebSocketPeer.STATE_OPEN:
		push_warning("WebSocket not open; drop send")
		return
	ws.send_text(msg)
