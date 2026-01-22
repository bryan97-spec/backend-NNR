extends Camera2D
class_name CameraController

@export var drag_button := MOUSE_BUTTON_LEFT
@export var drag_threshold := 6.0
@export var zoom_step := 0.1
@export var min_zoom := 0.5
@export var max_zoom := 3.0

var _press_pos := Vector2.ZERO
var _dragging := false

func _unhandled_input(event: InputEvent) -> void:
	# -------------------
	# Zoom (wheel)
	# -------------------
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			_apply_zoom(1.0 + zoom_step)
			return
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_apply_zoom(1.0 - zoom_step)
			return

	# -------------------
	# Drag start / end
	# -------------------
	if event is InputEventMouseButton and event.button_index == drag_button:
		if event.pressed:
			_press_pos = event.position
			_dragging = false
		else:
			_dragging = false

	# -------------------
	# Drag motion
	# -------------------
	elif event is InputEventMouseMotion:
		if event.button_mask & MOUSE_BUTTON_MASK_LEFT:
			if not _dragging and event.position.distance_to(_press_pos) > drag_threshold:
				_dragging = true

			if _dragging:
				position -= event.relative * zoom


func _apply_zoom(factor: float) -> void:
	var new_zoom := zoom.x * factor
	new_zoom = clamp(new_zoom, min_zoom, max_zoom)
	zoom = Vector2(new_zoom, new_zoom)
