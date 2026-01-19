extends Node
class_name HashThreadService

var _thread: Thread
var _running := false
var _interval_ms := 100

var _world_svc: WorldService
var _on_hash_ready: Callable # MAIN THREAD callback: fn(tick:int, hash:String)

var _last_sent_tick: int = -1

func start(world_service: WorldService, interval_sec: float, on_hash_ready: Callable) -> void:
	stop()

	_world_svc = world_service
	_on_hash_ready = on_hash_ready
	_interval_ms = int(max(10.0, interval_sec * 1000.0))
	_last_sent_tick = -1

	_running = true
	_thread = Thread.new()
	_thread.start(Callable(self, "_thread_loop"))

func stop() -> void:
	_running = false
	if _thread != null:
		_thread.wait_to_finish()
		_thread = null

func _exit_tree() -> void:
	stop()

func _thread_loop() -> void:
	while _running:
		OS.delay_msec(_interval_ms)

		if _world_svc == null:
			continue

		# THREAD: read last hash (must be thread-safe on C++ side)
		var last := _world_svc.get_last_tick_hash()
		if last.is_empty():
			continue

		var tick := int(last.get("tick", -1))
		var hash_value := str(last.get("hash", ""))

		if tick < 0 or hash_value.is_empty():
			continue
		if tick == _last_sent_tick:
			continue

		_last_sent_tick = tick

		# MAIN THREAD: callback (WebRTC send must be main thread)
		call_deferred("_emit_hash_ready_main", tick, hash_value)

func _emit_hash_ready_main(tick: int, hash_val: String) -> void:
	if _on_hash_ready != null and _on_hash_ready.is_valid():
		_on_hash_ready.call(tick, hash_val)
