shader_type canvas_item;
uniform sampler2D owner_tex;
uniform sampler2D palette_tex;

void fragment() {
	float owner_val = texture(owner_tex, UV).r;
	vec4 color = texture(palette_tex, vec2(owner_val, 0.0));
	COLOR = color;
}
