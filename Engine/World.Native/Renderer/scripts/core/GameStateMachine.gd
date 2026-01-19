extends Node
class_name GameStateMachine

signal changed(new_state: int, old_state: int)

enum State { DISCONNECTED, LOBBY, COUNTDOWN, PLAYING }

var state: int = State.DISCONNECTED

func set_state(next: int) -> void:
	if next == state:
		return
	var old := state
	state = next
	emit_signal("changed", next, old)

func is_disconnected() -> bool: return state == State.DISCONNECTED
func is_lobby() -> bool: return state == State.LOBBY
func is_countdown() -> bool: return state == State.COUNTDOWN
func is_playing() -> bool: return state == State.PLAYING
