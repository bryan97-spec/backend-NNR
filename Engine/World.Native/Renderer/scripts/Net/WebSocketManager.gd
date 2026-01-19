extends Node
class_name WebSocketManager

signal connected
signal closed
signal message_received(msg: String)

var ws := WebSocketPeer.new()
var signaling_url: String
var token: String
var isConnected := false
var connecting := false

func setup(url: String, jwt: String):
	signaling_url = url
	token = jwt

func connect_ws():
	if connecting:
		return
	connecting = true
	ws = WebSocketPeer.new()
	ws.handshake_headers = PackedStringArray([
		"Authorization: Bearer %s" % token
	])

	var err = ws.connect_to_url(signaling_url)
	if err != OK:
		push_error("Cannot connect to signaling server")
		return

	print("Connecting to WebSocket...")

func _process(_delta):
	ws.poll()

	match ws.get_ready_state():
		WebSocketPeer.STATE_OPEN:
			if not isConnected:
				isConnected = true
				emit_signal("connected")

			while ws.get_available_packet_count() > 0:
				var msg = ws.get_packet().get_string_from_utf8()
				emit_signal("message_received", msg)

		WebSocketPeer.STATE_CLOSING:
			pass

		WebSocketPeer.STATE_CLOSED:
			if isConnected:
				emit_signal("closed")
				isConnected = false

func send(msg: String):
	if ws.get_ready_state() != WebSocketPeer.STATE_OPEN:
		push_warning("WebSocket not open yet, delaying send")
		await get_tree().process_frame
		if ws.get_ready_state() != WebSocketPeer.STATE_OPEN:
			push_error("WebSocket failed to open")
			return

	ws.send_text(msg)
