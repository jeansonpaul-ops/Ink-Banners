shader_type spatial;
render_mode unshaded, cull_disabled, depth_test_disabled, blend_mix, shadows_disabled;
// Tracés d'encre, anneaux de sélection : toujours visibles, couleur par sommet.
void fragment() {
	ALBEDO = COLOR.rgb;
	ALPHA = COLOR.a;
}
