extends Panel
class_name ItemPopup

signal buy_requested(item: Dictionary)
signal cancelled()

@onready var name_label: Label = $Margin/VBox/Header/NameLabel
@onready var close_btn: Button = $Margin/VBox/Header/CloseBtn

@onready var icon: TextureRect = $Margin/VBox/Body/Panel/TextureRect
@onready var required_label: Label = $Margin/VBox/Body/Info/Required
@onready var desc_label: Label = $Margin/VBox/Body/Info/Description

@onready var error_label: Label = $Margin/VBox/ErrorLabel
@onready var cancel_btn: Button = $Margin/VBox/Buttons/CancelBtn
@onready var buy_btn: Button = $Margin/VBox/Buttons/BuyBtn

var _item: Dictionary = {}
var _player_score: int = 0

func _ready() -> void:
	hide()
	error_label.text = ""

	close_btn.pressed.connect(_on_cancel)
	cancel_btn.pressed.connect(_on_cancel)
	buy_btn.pressed.connect(_on_buy)

func open(item: Dictionary, player_score: int) -> void:
	_item = item
	_player_score = player_score
	error_label.text = ""

	name_label.text = String(item.get("name", "Item"))
	desc_label.text = String(item.get("desc", ""))

	var req := int(item.get("requiredScore", 0))
	required_label.text = "Required score: %d (You: %d)" % [req, player_score]

	var img_path := String(item.get("image", ""))
	if not img_path.is_empty() and ResourceLoader.exists(img_path):
		icon.texture = load(img_path)
	else:
		icon.texture = null

	# disable buy if not enough score
	buy_btn.disabled = player_score < req

	show()

func set_error(msg: String) -> void:
	error_label.text = msg

func _on_cancel() -> void:
	hide()
	cancelled.emit()

func _on_buy() -> void:
	# Extra safety check
	var req := int(_item.get("requiredScore", 0))
	if _player_score < req:
		set_error("Not enough score.")
		return

	buy_requested.emit(_item)
