extends Node2D
class_name WorldRenderer

var width: int
var height: int

var image: Image
var texture: ImageTexture
var palette_tex: ImageTexture
var sprite: Sprite2D
var shader_mat: ShaderMaterial
var _boundary_points: Dictionary = {}

# Update if your shader path differs
const SHADER_PATH := "res://shaders/owner_to_color.gdshader"

func setup(w: int, h: int, palette: PackedColorArray) -> void:
	width = w
	height = h

	image = Image.create(width, height, false, Image.FORMAT_R8)
	texture = ImageTexture.create_from_image(image)

	sprite = Sprite2D.new()
	sprite.texture = texture
	sprite.centered = false
	add_child(sprite)

	palette_tex = _create_palette_texture(palette)

	var shader := load(SHADER_PATH) as Shader
	shader_mat = ShaderMaterial.new()
	shader_mat.shader = shader
	shader_mat.set_shader_parameter("owner_tex", texture)
	shader_mat.set_shader_parameter("palette_tex", palette_tex)

	sprite.material = shader_mat

func set_boundaries(data: Dictionary) -> void:
	_boundary_points = data
	

func update_world(raw_bytes: PackedByteArray) -> void:
	if raw_bytes.size() != width * height:
		return
	image.set_data(width, height, false, Image.FORMAT_R8, raw_bytes)
	texture.update(image)

func _draw() -> void:
	for player in _boundary_points.keys():
		var color := _get_player_color(player)
		var points: PackedVector2Array = _boundary_points[player]

		for p in points:
			draw_rect(Rect2(p, Vector2.ONE), Color.BLACK)

func _get_player_color(player: int) -> Color:
	return Color.from_hsv(float(player % 12) / 12.0, 1.0, 1.0)

func set_palette(colors: PackedColorArray) -> void:
	palette_tex = _create_palette_texture(colors)
	if shader_mat:
		shader_mat.set_shader_parameter("palette_tex", palette_tex)

func _create_palette_texture(colors: PackedColorArray) -> ImageTexture:
	var img := Image.create(256, 1, false, Image.FORMAT_RGBA8)

	if colors.size() < 2:
		for i in range(256):
			img.set_pixel(i, 0, Color(1, 1, 1, 1))
		return ImageTexture.create_from_image(img)

	var segment_length := 256.0 / float(colors.size() - 1)

	for i in range(256):
		var segment := int(i / segment_length)
		var t := fmod(float(i), segment_length) / segment_length
		var c := colors[segment].lerp(colors[min(segment + 1, colors.size() - 1)], t)
		img.set_pixel(i, 0, c)

	return ImageTexture.create_from_image(img)
