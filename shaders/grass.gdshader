shader_type spatial;
render_mode cull_disabled, diffuse_burley;
// Touffes d'herbe : brins dessinés dans l'UV, balancement au vent.
uniform vec3 base_col : source_color = vec3(0.33, 0.42, 0.19);
uniform vec3 tip_col : source_color = vec3(0.6, 0.62, 0.33);
uniform float wind = 1.0;

void vertex() {
	float h = 1.0 - UV.y;
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float s = sin(TIME * 1.7 + wp.x * 0.35 + wp.z * 0.21) + 0.5 * sin(TIME * 3.1 + wp.z * 0.9);
	VERTEX.x += s * 0.08 * h * h * wind;
	VERTEX.z += s * 0.05 * h * h * wind;
	NORMAL = vec3(0.0, 1.0, 0.0);
}

void fragment() {
	float x = UV.x * 7.0;
	float blade = abs(fract(x) - 0.5) * 2.0;
	float hgt = 1.0 - UV.y;
	float lim = 1.0 - hgt * (0.65 + 0.35 * fract(sin(floor(x) * 12.9898) * 43758.5453));
	if (blade > lim || hgt > 0.98) {
		discard;
	}
	ALBEDO = mix(base_col, tip_col, hgt) * (0.85 + 0.15 * COLOR.r);
	ROUGHNESS = 0.9;
	SPECULAR = 0.1;
	BACKLIGHT = vec3(0.25, 0.3, 0.1);
}
