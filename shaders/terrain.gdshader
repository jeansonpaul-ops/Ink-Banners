shader_type spatial;
render_mode diffuse_burley;
// Sol peint : herbe sèche et verte, terre battue, roche sur les pentes, liseré d'encre en bordure.
uniform sampler2D noise_big : filter_linear_mipmap, repeat_enable;
uniform sampler2D noise_small : filter_linear_mipmap, repeat_enable;
uniform vec3 grass_a : source_color = vec3(0.47, 0.53, 0.27);
uniform vec3 grass_b : source_color = vec3(0.33, 0.45, 0.22);
uniform vec3 dry : source_color = vec3(0.66, 0.6, 0.36);
uniform vec3 dirt : source_color = vec3(0.55, 0.43, 0.29);
uniform vec3 rock : source_color = vec3(0.47, 0.44, 0.4);
uniform vec2 field_half = vec2(160.0, 100.0);
varying vec3 wpos;
varying vec3 wnor;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wnor = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	float nb = texture(noise_big, wpos.xz * 0.006).r;
	float nm = texture(noise_big, wpos.xz * 0.011 + 0.3).r;
	float ns = texture(noise_small, wpos.xz * 0.22).r;
	vec3 g = mix(grass_b, grass_a, smoothstep(0.35, 0.7, nb));
	g = mix(g, dry, smoothstep(0.55, 0.9, nm) * 0.38);
	float trail = smoothstep(0.7, 0.86, texture(noise_big, wpos.xz * 0.009 + 1.7).r);
	g = mix(g, dirt, trail * 0.45);
	float slope = 1.0 - wnor.y;
	g = mix(g, rock, smoothstep(0.18, 0.38, slope));
	g *= 0.9 + ns * 0.18;
	// hors du champ de bataille : légèrement désaturé et assombri
	vec2 d = abs(wpos.xz) - field_half;
	float outside = smoothstep(0.0, 18.0, max(d.x, d.y));
	g = mix(g, g * vec3(0.82, 0.8, 0.74), outside);
	// liseré d'encre discret à la limite du terrain jouable
	float edge = 1.0 - smoothstep(0.0, 0.9, abs(max(d.x, d.y)));
	g = mix(g, vec3(0.16, 0.12, 0.09), edge * 0.55);
	ALBEDO = g;
	ROUGHNESS = 0.95;
	SPECULAR = 0.12;
}
