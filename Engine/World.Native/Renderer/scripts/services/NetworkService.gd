extends Node
class_name NetworkService

signal connected
signal signal_message(obj: Dictionary)  # parsed websocket messages
signal game_message(obj: Dictionary)    # parsed webrtc messages

var ws: WebSocketManager
var rtc: WebRTCManager

func setup(signal_url: String, token: String) -> void:
	if ws != null:
		return
	ws = WebSocketManager.new()
	add_child(ws)

	ws.setup(signal_url, token)
	ws.connected.connect(func(): emit_signal("connected"))
	ws.message_received.connect(_on_ws_message)
	ws.connect_ws()

func _on_ws_message(msg: String) -> void:
	var obj = JSON.parse_string(msg)
	if typeof(obj) == TYPE_DICTIONARY:
		emit_signal("signal_message", obj)

func start_webrtc() -> void:
	if rtc != null:
		return

	rtc = WebRTCManager.new()
	add_child(rtc)

	rtc.sdp_created.connect(func(type: String, sdp: String):
		send_signal({"type": type, "sdp": sdp})
	)

	rtc.ice_created.connect(func(candidate: Dictionary):
		send_signal(candidate)
	)

	rtc.start_webrtc()

func poll_game_messages() -> void:
	if rtc == null:
		return
	var msgs: Array = rtc.receive_all()
	for m in msgs:
		var obj = JSON.parse_string(str(m))
		if typeof(obj) == TYPE_DICTIONARY:
			emit_signal("game_message", obj)

func send_signal(obj: Dictionary) -> void:
	if ws == null:
		return
	ws.send(JSON.stringify(obj))

func send_game(obj: Dictionary) -> void:
	if rtc == null:
		return
	rtc.send(JSON.stringify(obj))
