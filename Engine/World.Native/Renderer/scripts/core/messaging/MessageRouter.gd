extends Node
class_name MessageRouter

# String -> Callable
var _handlers: Dictionary = {}

func register(msg_type: String, fn: Callable) -> void:
	_handlers[msg_type] = fn

func route(obj: Dictionary) -> void:
	var t: String = str(obj.get("type", ""))
	var fn: Variant = _handlers.get(t, null)
	if fn is Callable and (fn as Callable).is_valid():
		(fn as Callable).call(obj)
