extends Node2D
class_name MouseManager

signal initiate_triggered(pos: Vector2)
signal attack_triggered(pos: Vector2)

var world_renderer: Node2D
var width: int
var height: int
var _enabled := true

@export var click_threshold := 6.0

var _pressed := false
var _press_pos := Vector2.ZERO
var _dragged := false

func setup(renderer: Node2D, world_width: int, world_height: int) -> void:
	world_renderer = renderer
	width = world_width
	height = world_height

func set_enabled(v: bool) -> void:
	_enabled = v

func _unhandled_input(event: InputEvent) -> void:
	if not _enabled:
		return

	# -------------------------
	# LEFT mouse press / release
	# -------------------------
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			_pressed = true
			_dragged = false
			_press_pos = event.position
		else:
			# Release → ATTACK if no drag
			if _pressed and not _dragged:
				_handle_attack_click()
			_pressed = false

	# -------------------------
	# Detect drag (cancel click)
	# -------------------------
	elif event is InputEventMouseMotion and _pressed:
		if event.position.distance_to(_press_pos) > click_threshold:
			_dragged = true

func _handle_attack_click() -> void:
	var mouse_pos := world_renderer.to_local(get_global_mouse_position())
	var x := int(mouse_pos.x)
	var y := int(mouse_pos.y)

	if x < 0 or y < 0 or x >= width or y >= height:
		return

	attack_triggered.emit(Vector2(x, y))
