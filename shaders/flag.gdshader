shader_type spatial;
render_mode cull_disabled, diffuse_burley;
// Bannière de régiment : tissu aux couleurs de l'équipe, emblème de faction, ondulation.
uniform vec3 cloth : source_color = vec3(0.165, 0.29, 0.54);
uniform sampler2D emblem : source_color, filter_linear_mipmap;
uniform vec3 gilt : source_color = vec3(0.79, 0.64, 0.37);
uniform float phase = 0.0;

void vertex() {
	float a = UV.x;
	float w = sin(TIME * 3.2 + phase - UV.x * 5.5) * 0.18 * a + sin(TIME * 5.1 + phase - UV.y * 3.0) * 0.04 * a;
	VERTEX.z += w;
	NORMAL = normalize(vec3(-cos(TIME * 3.2 + phase - UV.x * 5.5) * 0.18 * a * 5.5, 0.0, 1.0));
}

void fragment() {
	vec2 uv = UV;
	vec3 c = cloth;
	// bordure dorée
	float b = min(min(uv.x, 1.0 - uv.x) * 1.6, min(uv.y, 1.0 - uv.y));
	c = mix(gilt, c, smoothstep(0.035, 0.05, b));
	// emblème centré
	vec2 e = (uv - vec2(0.5, 0.42)) * vec2(1.6, 1.25) + 0.5;
	if (e.x > 0.0 && e.x < 1.0 && e.y > 0.0 && e.y < 1.0) {
		vec4 t = texture(emblem, e);
		c = mix(c, t.rgb, t.a * 0.95);
	}
	// queue d'aronde en bas
	float notch = abs(uv.x - 0.5) * 2.0;
	if (uv.y > 0.86 + notch * 0.14) {
		discard;
	}
	ALBEDO = c;
	ROUGHNESS = 0.85;
	BACKLIGHT = c * 0.35;
}
