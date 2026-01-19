extends Node
class_name WebRTCManager

signal sdp_created(type: String, sdp: String)
signal ice_created(candidate: Dictionary)
signal data_channel_open

var rtc: WebRTCPeerConnection
var data_channel: WebRTCDataChannel

var remote_description_set := false
var ice_queue: Array = []

var send_queue: Array = []
var receive_queue: Array = []

func start_webrtc():
	print("Starting WebRTC...")

	rtc = WebRTCPeerConnection.new()
	rtc.initialize({
		"iceServers": [
			{"urls": "stun:stun.l.google.com:19302"}
		]
	})

	data_channel = rtc.create_data_channel("game")
	#data_channel.connect("state_changed", Callable(self, "_on_data_channel_state"))

	rtc.connect("session_description_created", Callable(self, "_on_sdp_created"))
	rtc.connect("ice_candidate_created", Callable(self, "_on_ice_created"))
	#data_channel.connect("packet_received", Callable(self, "_on_data_received"))
	print('Creating Offer...')
	var res = rtc.create_offer()
	if res != OK:
		print("❌ create_offer failed!", res)
	else:
		print("📤 Offer creation started (waiting for session_description_created)")
	set_process(true)

func _on_data_channel_state(new_state):
	if new_state == WebRTCDataChannel.STATE_OPEN:
		print("🟢 Godot DataChannel OPEN")
		emit_signal("data_channel_open")


func _process(_delta):
	if rtc:
		rtc.poll()

	if data_channel and data_channel.get_ready_state() == WebRTCDataChannel.STATE_OPEN:
		if not send_queue.is_empty():
			var m = send_queue.pop_front()
			data_channel.put_packet(m.to_utf8_buffer())

		# === Process incoming messages ===
		if data_channel:
			while data_channel.get_available_packet_count() > 0:
				var text = data_channel.get_packet().get_string_from_utf8()
				receive_queue.push_back(text)
		# avoid CPU 100%
		#OS.delay_msec(40)

func send(msg: String):
	send_queue.push_back(msg)

func receive_all() -> Array:
	var messages: Array = []

	while not receive_queue.is_empty():
		messages.append(receive_queue.pop_front())

	return messages

func receive() -> String:
	if receive_queue.is_empty():
		return ""
	return receive_queue.pop_front()

#func _on_data_received():
	#var text = data_channel.get_packet().get_string_from_utf8()
	#receive_queue.push_back(text)

func _on_sdp_created(type: String, sdp: String):
	rtc.set_local_description(type, sdp)
	emit_signal("sdp_created", type, sdp)

func _on_ice_created(mid: String, index: int, sdp: String):
	emit_signal("ice_created", {
		"type": "ice",
		"mid": mid,
		"index": index,
		"sdp": sdp
	})

func apply_answer(type: String, sdp: String):
	rtc.set_remote_description(type, sdp)
	remote_description_set = true

	for c in ice_queue:
		if not c.has("mid") or c["mid"] == null or c["mid"] == "":
			c["mid"] = "0"
		rtc.add_ice_candidate(c["mid"], c["index"], c["sdp"])

	ice_queue.clear()

func add_ice(c: Dictionary):
	if not c.has("mid") or c["mid"] == null or c["mid"] == "":
		c["mid"] = "0"
	
	if remote_description_set:
		rtc.add_ice_candidate(c["mid"], c["index"], c["sdp"])
	else:
		ice_queue.append(c)
