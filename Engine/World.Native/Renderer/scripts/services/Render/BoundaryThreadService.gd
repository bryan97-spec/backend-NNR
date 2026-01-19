extends Node
class_name BoundaryThreadService

signal boundary_ready(render_data: Dictionary)

var _thread: Thread = Thread.new()
var _running: bool = false
var _interval_ms: int
var _world_service: WorldService
var _world_renderer: WorldRenderer


func start(world_service: WorldService, world_renderer: WorldRenderer, interval_sec: float) -> void:
	_world_service = world_service
	_world_renderer = world_renderer
	_interval_ms = int(max(1.0, interval_sec * 1000.0))
	if _running:
		return
	_running = true
	_thread.start(_thread_main)

func stop() -> void:
	_running = false
	if _thread.is_started():
		_thread.wait_to_finish()

func _thread_main() -> void:
	while _running:
		# 🔹 PULL snapshot from WorldService
		var boundary_snapshot := _world_service.get_boundaries_snapshot()
		if boundary_snapshot.is_empty():
			OS.delay_msec(2)
			continue

		call_deferred("draw_boundaries", boundary_snapshot)

		OS.delay_msec(_interval_ms) # throttle (~60Hz)

func draw_boundaries(boundary_snapshot: Dictionary) -> void:
	var _boundary_data_draw : Dictionary = _build_render_data(boundary_snapshot)
	_world_renderer.set_boundaries(boundary_snapshot)
# THREAD-SAFE COMPUTATION ONLY

func _build_render_data(boundary_dict: Dictionary) -> Dictionary:
	var result := {}

	for player in boundary_dict.keys():
		var points := PackedVector2Array()
		for index in boundary_dict[player]:
			points.append(_index_to_world(index))
		result[player] = points

	return result

func _index_to_world(index: int) -> Vector2:
	var x := index % Constants.WORLD_WIDTH
	var y := index / Constants.WORLD_HEIGHT
	return Vector2(x, y)
