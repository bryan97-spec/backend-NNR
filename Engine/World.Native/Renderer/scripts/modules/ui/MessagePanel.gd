extends PanelContainer
class_name MessagePanel

@export var max_messages := 10
@export var message_lifetime := 10.0
@export var fade_time := 0.25

@onready var messages: VBoxContainer = $MarginContainer/Messages

func add_message(text: String, color: Color = Color.WHITE) -> void:
	var label := Label.new()
	label.text = text
	label.autowrap_mode = TextServer.AUTOWRAP_WORD
	label.modulate = color
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL

	messages.add_child(label)

	_schedule_removal(label)
	_trim_old_messages()

func _schedule_removal(label: Label) -> void:
	var timer := get_tree().create_timer(message_lifetime)
	timer.timeout.connect(_on_message_timeout.bind(label))

func _on_message_timeout(label: Object) -> void:
	if label == null:
		return

	if not is_instance_valid(label):
		return

	var ctrl := label as Control
	if ctrl == null:
		return

	_fade_and_remove(ctrl)

func _trim_old_messages() -> void:
	if messages.get_child_count() <= max_messages:
		return

	var old := messages.get_child(0)
	messages.remove_child(old)
	_fade_and_remove(old)

func _fade_and_remove(ctrl: Control) -> void:
	if !is_instance_valid(ctrl):
		return

	if ctrl.has_meta("removing"):
		return

	ctrl.set_meta("removing", true)

	var tween := create_tween()
	tween.tween_property(ctrl, "modulate:a", 0.0, fade_time)
	tween.tween_callback(Callable(ctrl, "queue_free"))
