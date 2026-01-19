extends Node
class_name RenderService

var boundary_thread: BoundaryThreadService
var world_thread: WorldRenderThreadService

func start_render_thread(world_service: WorldService, world_renderer: WorldRenderer, w: int, h: int, palette: PackedColorArray, interval_sec: float) -> void:
	boundary_thread = BoundaryThreadService.new()
	add_child(boundary_thread)
	world_thread = WorldRenderThreadService.new()
	add_child(world_thread)
	boundary_thread.start(world_service, world_renderer, interval_sec)
	world_thread.start(world_service, world_renderer, w, h,palette, interval_sec)

func stop() -> void:
	boundary_thread.stop()
	world_thread.stop()
