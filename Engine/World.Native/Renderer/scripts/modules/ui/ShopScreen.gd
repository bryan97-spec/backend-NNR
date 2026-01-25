extends Control
class_name ShopScreen

signal auth_required()   # tell Main to show login
signal purchase_success(item_id: int)

@onready var score_label: Label = $Margin/VBox/TopBar/ScoreLabel

@onready var grid_all: GridContainer = $Margin/VBox/GridMargin/HBox/AllItemsPanel/ScrollItems/GridAll
@onready var grid_owned: GridContainer = $Margin/VBox/GridMargin/HBox/OwnItemsPanel/ScrollOwnItems/OwnItems

@onready var popup: ItemPopup = $Margin/ItemPopup
@onready var cancel_btn: Button = $Margin/VBox/Buttons/CancelBtn

var _http: HTTPRequest
var _player_score: int = 0

# All shop items (static or from server)
var _items: Array[Dictionary] = []

# Owned item ids (set)
var _owned_ids := {} # { int: true }

# Keep one request type so we know how to parse response
enum ReqType { NONE, LOAD_ME, BUY }
var _req_type: int = ReqType.NONE

func _ready() -> void:
	_http = HTTPRequest.new()
	add_child(_http)
	_http.request_completed.connect(_on_request_completed)

	popup.buy_requested.connect(_on_buy_requested)
	cancel_btn.pressed.connect(hide)

	# Demo items (replace with server-provided items if you want)
	_items = [
		{"id": 101, "name": "Army Boost", "requiredScore": 1200, "desc": "Boost growth for 5 minutes.", "image": "res://assets/items/avatar/boost.png"},
		{"id": 102, "name": "Shield", "requiredScore": 800, "desc": "Reduce incoming damage for 60s.", "image": "res://assets/items/avatar/shield.png"},
		{"id": 103, "name": "Radar", "requiredScore": 500, "desc": "Reveal nearby enemies.", "image": "res://assets/items/avatar/radar.png"},
		{"id": 104, "name": "Army Boost", "requiredScore": 1200, "desc": "Boost growth for 5 minutes.", "image": "res://assets/items/avatar/boost.png"},
		{"id": 105, "name": "Shield", "requiredScore": 800, "desc": "Reduce incoming damage for 60s.", "image": "res://assets/items/avatar/shield.png"},
		{"id": 106, "name": "Radar", "requiredScore": 500, "desc": "Reveal nearby enemies.", "image": "res://assets/items/avatar/radar.png"},
		{"id": 107, "name": "Army Boost", "requiredScore": 1200, "desc": "Boost growth for 5 minutes.", "image": "res://assets/items/avatar/boost.png"},
		{"id": 108, "name": "Shield", "requiredScore": 800, "desc": "Reduce incoming damage for 60s.", "image": "res://assets/items/avatar/shield.png"},
		{"id": 109, "name": "Radar", "requiredScore": 500, "desc": "Reveal nearby enemies.", "image": "res://assets/items/avatar/radar.png"},
		{"id": 110, "name": "Army Boost", "requiredScore": 1200, "desc": "Boost growth for 5 minutes.", "image": "res://assets/items/avatar/boost.png"},
		{"id": 111, "name": "Shield", "requiredScore": 800, "desc": "Reduce incoming damage for 60s.", "image": "res://assets/items/avatar/shield.png"},
		{"id": 112, "name": "Radar", "requiredScore": 500, "desc": "Reveal nearby enemies.", "image": "res://assets/items/avatar/radar.png"},
		{"id": 113, "name": "Army Boost", "requiredScore": 1200, "desc": "Boost growth for 5 minutes.", "image": "res://assets/items/avatar/boost.png"},
		{"id": 114, "name": "Shield", "requiredScore": 800, "desc": "Reduce incoming damage for 60s.", "image": "res://assets/items/avatar/shield.png"},
		{"id": 115, "name": "Radar", "requiredScore": 500, "desc": "Reveal nearby enemies.", "image": "res://assets/items/avatar/radar.png"}
	]

	set_player_score(0)
	_render_all_items()
	_render_owned_items([])

# Call this when you show ShopScreen
func open() -> void:
	show()
	fetch_me()

func set_player_score(score: int) -> void:
	_player_score = score
	score_label.text = "Score: %d" % _player_score

func set_items(items: Array) -> void:
	_items = items
	_render_all_items()
	_render_owned_items(_get_owned_items_from_ids())

# -------------------------------
# Fetch balance + owned items
# -------------------------------
func fetch_me() -> void:
	var token := _get_token_or_auth()
	if token.is_empty():
		return

	score_label.text = "Loading..."

	var url := Constants.API_BASE_URL + "/api/shop/me"  # <-- implement this
	var headers := PackedStringArray([
		"Authorization: Bearer " + token
	])

	_req_type = ReqType.LOAD_ME
	var err := _http.request(url, headers, HTTPClient.METHOD_GET)
	if err != OK:
		score_label.text = "Load failed"
		push_error("ShopScreen: fetch_me request failed: %s" % str(err))

func _get_token_or_auth() -> String:
	var token := _AuthState.token if _AuthState.load_token() else ""
	if token.is_empty():
		_AuthState.clear_token()
		auth_required.emit()
	return token

# -------------------------------
# Render
# -------------------------------
func _render_all_items() -> void:
	for c in grid_all.get_children():
		c.queue_free()

	for item in _items:
		var card := _create_item_card(item)
		grid_all.add_child(card)

func _render_owned_items(owned_items: Array[Dictionary]) -> void:
	for c in grid_owned.get_children():
		c.queue_free()

	for item in owned_items:
		# You can use a different card style; reusing ItemCard is fine
		var card := _create_item_card(item)
		# Owned list: clicking can show details without buy
		card.selected.connect(func(it: Dictionary):
			popup.open(it, _player_score)
		)
		grid_owned.add_child(card)

func _create_item_card(item: Dictionary) -> ItemCard:
	var card_scene := preload("res://scenes/ItemCard.tscn")
	var card := card_scene.instantiate() as ItemCard
	card.setup(item)

	var id := int(item.get("id", -1))
	var is_owned := _owned_ids.has(id)

	# Optional: if your ItemCard supports it, mark owned
	if card.has_method("set_owned"):
		card.set_owned(is_owned)

	# All-items list: selecting opens popup
	card.selected.connect(_on_item_selected)
	return card

func _get_owned_items_from_ids() -> Array[Dictionary]:
	var arr: Array[Dictionary] = []
	for item in _items:
		var id := int(item.get("id", -1))
		if _owned_ids.has(id):
			arr.append(item)
	return arr

func _on_item_selected(item: Dictionary) -> void:
	popup.open(item, _player_score)

# -------------------------------
# Buy flow
# -------------------------------
func _on_buy_requested(item: Dictionary) -> void:
	var token := _get_token_or_auth()
	if token.is_empty():
		return

	popup.set_error("")

	var item_id := int(item.get("id", -1))
	if item_id < 0:
		popup.set_error("Invalid item.")
		return

	var url := Constants.API_BASE_URL + "/api/shop/buy"  # <-- your endpoint
	var body := JSON.stringify({ "itemId": item_id })

	var headers := PackedStringArray([
		"Content-Type: application/json",
		"Authorization: Bearer " + token
	])

	_req_type = ReqType.BUY
	var err := _http.request(url, headers, HTTPClient.METHOD_POST, body)
	if err != OK:
		popup.set_error("Failed to send request: %s" % str(err))

func _on_request_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	var text := body.get_string_from_utf8()
	var data: Variant = JSON.parse_string(text)

	# 401/403 means token invalid/expired
	if response_code == 401 or response_code == 403:
		_AuthState.clear_token()
		popup.hide()
		auth_required.emit()
		return

	if result != HTTPRequest.RESULT_SUCCESS:
		if _req_type == ReqType.LOAD_ME:
			score_label.text = "Load failed"
		else:
			popup.set_error("Network error (%d)" % response_code)
		return

	if typeof(data) != TYPE_DICTIONARY:
		if _req_type == ReqType.LOAD_ME:
			score_label.text = "Bad response"
		else:
			popup.set_error("Bad response")
		return

	var d := data as Dictionary

	# Your .NET returns 200 + {success:false}
	var ok := bool(d.get("success", true)) # some endpoints might not include success
	if d.has("success") and not ok:
		# token expired via body error code
		var ec := String(d.get("ErrorCode", d.get("errorCode", ""))).to_lower()
		if ec.find("token") != -1 or ec.find("unauthor") != -1:
			_AuthState.clear_token()
			popup.hide()
			auth_required.emit()
			return

		var msg := String(d.get("message", "Request failed"))
		popup.set_error(msg)
		return

	# Parse based on request type
	match _req_type:
		ReqType.LOAD_ME:
			# expected: { success:true, balance:int, ownedItemIds:[...] }
			var balance := int(d.get("balance", d.get("Score", 0)))
			set_player_score(balance)

			_owned_ids.clear()
			var owned: Array = d.get("ownedItemIds", d.get("OwnedItemIds", []))
			for id in owned:
				_owned_ids[int(id)] = true

			_render_all_items()
			_render_owned_items(_get_owned_items_from_ids())

		ReqType.BUY:
			# Buy succeeded
			var bought_id := int(d.get("itemId", d.get("ItemId", -1)))
			popup.hide()
			if bought_id != -1:
				purchase_success.emit(bought_id)

			# best: refresh from server so balance/owned is correct
			fetch_me()

		_:
			pass

	_req_type = ReqType.NONE
