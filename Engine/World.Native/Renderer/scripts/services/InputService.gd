extends Node
class_name InputService

signal initiate(pos: Vector2)
signal attack(pos: Vector2)

var mouse: MouseManager

func setup(renderer: Node2D, w: int, h: int) -> void:
	mouse = MouseManager.new()
	add_child(mouse)
	mouse.setup(renderer, w, h)

	mouse.initiate_triggered.connect(func(p: Vector2): emit_signal("initiate", p))
	mouse.attack_triggered.connect(func(p: Vector2): emit_signal("attack", p))

func set_enabled(v: bool) -> void:
	if mouse:
		mouse.set_enabled(v)
