extends SceneTree
## Bande de contrôle : une animation à N instants (repérer le moment du coup ou du tir).
## godot --path . -s tools/anim_strip.gd -- res://units/x.glb prefixe N /tmp/out.png
func _init() -> void:
	var args := OS.get_cmdline_user_args()
	var path: String = args[0]
	var pre: String = args[1]
	var nf := int(args[2])
	var out: String = args[3]
	var vp := SubViewport.new()
	vp.size = Vector2i(320, 320)
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	root.add_child(vp)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color(0.75, 0.78, 0.8)
	env.environment.ambient_light_color = Color(0.6, 0.6, 0.6)
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	vp.add_child(env)
	var sun := DirectionalLight3D.new()
	sun.rotation = Vector3(-0.8, 0.6, 0)
	vp.add_child(sun)
	var cam := Camera3D.new()
	vp.add_child(cam)
	var cp := Vector3(2.2, 0.55, 0.0)
	cam.transform = Transform3D(Basis.looking_at(Vector3(0, 0.45, 0) - cp), cp)
	cam.fov = 40
	var m: Node3D = load(path).instantiate()
	vp.add_child(m)
	var ap: AnimationPlayer = m.find_child("AnimationPlayer", true, false)
	var names: Array = []
	for nm in ap.get_animation_list():
		if String(nm).begins_with(pre):
			names.append(nm)
	var sheet := Image.create(320 * nf, 320 * names.size(), false, Image.FORMAT_RGBA8)
	for r in names.size():
		var anim: Animation = ap.get_animation(names[r])
		for cidx in nf:
			ap.play(names[r])
			ap.seek(anim.length * cidx / float(nf), true)
			ap.pause()
			await process_frame
			await RenderingServer.frame_post_draw
			await process_frame
			await RenderingServer.frame_post_draw
			var img := vp.get_texture().get_image()
			img.convert(Image.FORMAT_RGBA8)
			sheet.blit_rect(img, Rect2i(0, 0, 320, 320), Vector2i(cidx * 320, r * 320))
		print(names[r], " len=", ap.get_animation(names[r]).length)
	sheet.save_png(out)
	quit()
