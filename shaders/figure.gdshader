shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
// Figurine : couleurs par sommet (linéaires), alpha = 0 sur la zone couleur d'équipe.
uniform vec3 team_color : source_color = vec3(0.165, 0.29, 0.54);
uniform float gain = 1.12;
uniform float shade = 1.0;      // < 1 pour les tombés
varying float v_tint;

void vertex() {
	v_tint = INSTANCE_CUSTOM.r;
}

void fragment() {
	vec3 c = COLOR.a < 0.5 ? team_color : min(COLOR.rgb * gain, vec3(1.0));
	ALBEDO = c * shade * mix(1.0, v_tint, step(0.001, v_tint));
	ROUGHNESS = 0.74;
	SPECULAR = 0.35;
	RIM = 0.22;
	RIM_TINT = 0.6;
	if (!FRONT_FACING) {
		NORMAL = -NORMAL;
	}
}
