extends Node
class_name GameStateMachine

signal changed(new_state: int, old_state: int)

enum State {
	AUTH,
	DISCONNECTED,
	CONNECTING,
	CONNECTED,
	ROOM_SELECT,
	LOBBY,
	COUNTDOWN,
	PLAYING
}

var state: int = State.DISCONNECTED

func transition(next: int, _data := {}) -> void:
	if next == state:
		return
	var old := state
	state = next
	changed.emit(state, old)

func is_auth() -> bool: return state == State.AUTH
func is_disconnected() -> bool: return state == State.DISCONNECTED
func is_connecting() -> bool: return state == State.CONNECTING
func is_ws_connected() -> bool: return state == State.CONNECTED
func is_room_select() -> bool: return state == State.ROOM_SELECT
func is_lobby() -> bool: return state == State.LOBBY
func is_countdown() -> bool: return state == State.COUNTDOWN
func is_playing() -> bool: return state == State.PLAYING
