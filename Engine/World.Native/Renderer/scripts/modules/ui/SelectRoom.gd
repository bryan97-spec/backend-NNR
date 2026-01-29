# SelectRoom.gd
extends MarginContainer
signal room_selected(id: int)

@onready var rooms_container = $Rooms  # The parent node containing room buttons

var room_item_scene := preload("res://scenes/RoomItem.tscn")

func _ready():
	#fetch_rooms()
	pass

func fetch_rooms():
	var http = HTTPRequest.new()
	add_child(http)
	http.connect("request_completed", _on_rooms_fetched)
	http.request(Constants.API_BASE_URL + "/rooms")  # Replace with your backend URL

func _on_rooms_fetched(result, response_code, headers, body):
	if response_code == 200:
		var text = body.get_string_from_utf8()
		var parse_result: Array = JSON.parse_string(text)
		populate_rooms(parse_result)
		#else:
			#print("Error parsing JSON: ", parse_result.error_string)
	else:
		print("Failed to fetch rooms, code: ", response_code)

func populate_rooms(room_list):
	# Clear existing buttons
	for child in rooms_container.get_children():
		child.queue_free()
	for room in room_list:
		var item = room_item_scene.instantiate()
		item.setup(room["id"], room["name"])
		item.room_pressed.connect(_on_room_selected)
		rooms_container.add_child(item)

func _on_room_selected(room_id):
	# Call backend to join room or move to game scene
	room_selected.emit(room_id)
