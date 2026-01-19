extends Panel
class_name ActionPopup

var popup_pos: Vector2

signal action_selected(action: int, pos: Vector2)

@onready var btn_action1: Button = $VBoxContainer/BtnAction1
@onready var btn_action2: Button = $VBoxContainer/BtnAction2
@onready var btn_action3: Button = $VBoxContainer/BtnAction3
@onready var btn_action4: Button = $VBoxContainer/BtnAction4

func _ready() -> void:
	# Stop mouse from passing through popup
	mouse_filter = Control.MOUSE_FILTER_STOP

	btn_action1.pressed.connect(_on_action1_pressed)
	btn_action2.pressed.connect(_on_action2_pressed)
	btn_action3.pressed.connect(_on_action3_pressed)
	btn_action4.pressed.connect(_on_action4_pressed)
	for btn in [btn_action1, btn_action2, btn_action3, btn_action4]:
		btn.mouse_filter = Control.MOUSE_FILTER_STOP
	hide()

# Show popup at screen-space position (mouse position)
func show_at(screen_pos: Vector2) -> void:
	position = screen_pos
	popup_pos = screen_pos
	show()

func hide_popup() -> void:
	hide()

func _on_action1_pressed() -> void:
	action_selected.emit(1, popup_pos)
	hide()

func _on_action2_pressed() -> void:
	action_selected.emit(2, popup_pos)
	hide()

func _on_action3_pressed() -> void:
	action_selected.emit(3, popup_pos)
	hide()

func _on_action4_pressed() -> void:
	action_selected.emit(4, popup_pos)
	hide()
