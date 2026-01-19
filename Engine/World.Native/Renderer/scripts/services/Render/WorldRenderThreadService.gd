extends Node
class_name WorldRenderThreadService

# Public: renderer node (MAIN THREAD only)
var renderer: WorldRenderer

var _thread: Thread

var _running := false
var _interval_ms := 40
var _world_svc: WorldService

func start(world_service: WorldService, world_renderer: WorldRenderer, w: int, h: int, palette: PackedColorArray, interval_sec: float) -> void:
	stop()

	_world_svc = world_service
	renderer = world_renderer
	_interval_ms = int(max(1.0, interval_sec * 1000.0))

	_running = true
	_thread = Thread.new()
	_thread.start(Callable(self, "_thread_loop"))

func stop() -> void:
	_running = false
	if _thread != null:
		_thread.wait_to_finish()
		_thread = null

	if renderer != null:
		renderer.queue_free()
		renderer = null

func _exit_tree() -> void:
	stop()

func _thread_loop() -> void:
	while _running:
		var start_ms := Time.get_ticks_msec()

		# THREAD: snapshot only (must be thread-safe on C++ side)
		var raw := PackedByteArray()
		if _world_svc != null:
			raw = _world_svc.snapshot()

		# MAIN THREAD: apply
		if raw.size() > 0:
			call_deferred("_apply_frame_main", raw)

		var elapsed := Time.get_ticks_msec() - start_ms
		var sleep_ms := int(max(0, _interval_ms - elapsed))
		if sleep_ms > 0:
			OS.delay_msec(sleep_ms)

func _apply_frame_main(raw: PackedByteArray) -> void:
	# MAIN THREAD ONLY
	if renderer != null:
		renderer.update_world(raw)
