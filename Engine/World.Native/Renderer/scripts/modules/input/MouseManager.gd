extends Node2D
class_name MouseManager

signal initiate_triggered(pos: Vector2)
signal attack_triggered(pos: Vector2)

var world_renderer: Node2D
var width: int
var height: int
var _enabled := true

func setup(renderer: Node2D, world_width: int, world_height: int) -> void:
	world_renderer = renderer
	width = world_width
	height = world_height
	set_process(true)  # Use _process to poll actions

func set_enabled(v: bool) -> void:
	_enabled = v
	
func _unhandled_input(event: InputEvent) -> void:
	if not _enabled:
		return

	var do_initiate := event.is_action_pressed("initiate_action")
	var do_attack := event.is_action_pressed("attack_action")
	if not (do_initiate or do_attack):
		return

	var mouse_pos := world_renderer.to_local(get_global_mouse_position())
	var x := int(mouse_pos.x)
	var y := int(mouse_pos.y)

	if x < 0 or y < 0 or x >= width or y >= height:
		return

	if do_initiate:
		emit_signal("initiate_triggered", Vector2(x, y))
	elif do_attack:
		emit_signal("attack_triggered", Vector2(x, y))
