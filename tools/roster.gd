extends SceneTree
## Planche « toutes les unités d'un clan » : godot --path . -s tools/roster.gd -- japon /tmp/roster.png
## Chaque unité Tripo est posée côte à côte, figée sur une image choisie de son animation.

const W := 2400
const H := 1100

# type, animation, instant (fraction), décalage de rotation
const ERAS := {"rome": "République romaine, IIe siècle av. J.-C.", "japon": "Japon, époque Sengoku (vers 1560)", "mongols": "Empire mongol, XIIIe siècle", "vikings": "Scandinavie, âge des Vikings (IXe–XIe siècle)", "gaulois": "Gaule celtique, IIe–Ier siècle av. J.-C.", "chevaliers": "Europe occidentale, guerre de Cent Ans (XIVe–XVe siècle)"}
## pose propre à un clan quand la pose commune cache l’arme (anim, instant, rotation)
const POSE_FAC := {"vikings": {"samu": ["chop", 0.25, 1.1], "kiba": ["slash", 0.12, -0.6]}, "chevaliers": {"teppo": ["walk", 0.0, -0.4], "yari": ["idle", 0.2, -0.5]}, "gaulois": {"teppo": ["idle", 0.3, -0.5]}}
const LINEUP := [
	["yumi", "fire|run", 0.45, -0.5],
	["teppo", "shoot|pitch", 0.4, 0.3],
	["yari", "idle", 0.2, 1.0],
	["samu", "idle", 0.3, 0.2],
	["taisho", "idle", 0.3, -0.45],
	["kiba", "run", 0.15, -1.0],
]

func _init() -> void:
	var args := OS.get_cmdline_user_args()
	var fac: String = args[0]
	var out: String = args[1]
	var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/units.json"))
	var fdat: Dictionary = data["factions"][fac]
	var types: Dictionary = {}
	for k in data["types"]:
		var st: Dictionary = data["types"][k].duplicate()
		st.merge(fdat.get("mod", {}).get(k, {}), true)
		types[k] = st

	var vp := SubViewport.new()
	vp.size = Vector2i(W, H)
	vp.msaa_3d = Viewport.MSAA_8X
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vp.transparent_bg = false
	root.add_child(vp)

	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.055, 0.05, 0.045)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.55, 0.52, 0.5)
	env.ambient_light_energy = 0.8
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	env.ssao_enabled = true
	env.glow_enabled = false
	env.fog_enabled = true
	env.fog_light_color = Color(0.055, 0.05, 0.045)
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_density = 1.0
	env.fog_depth_begin = 19.0
	env.fog_depth_end = 34.0
	env.fog_sky_affect = 0.0
	var we := WorldEnvironment.new()
	we.environment = env
	vp.add_child(we)

	var key := DirectionalLight3D.new()
	key.rotation = Vector3(deg_to_rad(-38), deg_to_rad(30), 0)
	key.light_energy = 2.3
	key.shadow_enabled = true
	key.directional_shadow_max_distance = 40.0
	vp.add_child(key)
	var rim := DirectionalLight3D.new()
	rim.rotation = Vector3(deg_to_rad(-20), deg_to_rad(200), 0)
	rim.light_energy = 0.7
	rim.light_color = Color(1.0, 0.86, 0.65)
	vp.add_child(rim)

	# sol sombre qui reçoit les ombres, fondu vers le fond
	var floor := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(400, 400)
	floor.mesh = pm
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(0.085, 0.08, 0.072)
	fm.roughness = 1.0
	floor.material_override = fm
	vp.add_child(floor)

	var cam := Camera3D.new()
	cam.fov = 26
	vp.add_child(cam)
	var cp := Vector3(0, 2.6, 15.0)
	cam.transform = Transform3D(Basis.looking_at(Vector3(0, 1.25, 0) - cp), cp)

	var xs := []
	var x := 0.0
	for i in LINEUP.size():
		if i > 0:
			var m1: bool = _mounted(types[LINEUP[i - 1][0]])
			var m2: bool = _mounted(types[LINEUP[i][0]])
			x += 2.75 if (m1 or m2) else 1.95
		xs.append(x)
	var anchors := []
	for i in LINEUP.size():
		var e: Array = LINEUP[i].duplicate()
		var t: String = e[0]
		var ov: Dictionary = POSE_FAC.get(fac, {})
		if ov.has(t):
			e = [t] + ov[t]
			e = [e[0], e[1], e[2], e[3]]
		var path := "res://units/%s-%s.glb" % [fac, t]
		if not ResourceLoader.exists(path):
			continue
		var st: Dictionary = types[t]
		var mounted := _mounted(st)
		var fig_h := 2.75 if mounted else 1.85
		var holder := Node3D.new()
		vp.add_child(holder)
		var m: Node3D = load(path).instantiate()
		holder.add_child(m)
		holder.position = Vector3(float(xs[i]) - x * 0.5, 0, -0.5 if mounted else 0.5)
		holder.rotation.y = float(e[3])
		var hh := Regiment.model_height(m)
		holder.scale = Vector3.ONE * fig_h * (1.0 / hh if hh < 0.95 else 1.0)
		var ap: AnimationPlayer = m.find_child("AnimationPlayer", true, false)
		if ap:
			var nm := ""
			for want in String(e[1]).split("|"):
				for a in ap.get_animation_list():
					if nm == "" and String(a).begins_with(want):
						nm = a
			if nm == "":
				for a in ap.get_animation_list():
					if String(a).begins_with("idle"):
						nm = a
			if nm != "":
				ap.play(nm)
				ap.seek(ap.get_animation(nm).length * float(e[2]), true)
				ap.pause()
		anchors.append([t, holder.position])

	# --- textes
	var layer := CanvasLayer.new()
	vp.add_child(layer)
	var f_title: FontFile = load("res://assets/fonts/cinzel-latin-700-normal.woff2")
	var f_body: FontFile = load("res://assets/fonts/eb-garamond-latin-500-normal.woff2")
	var f_ital: FontFile = load("res://assets/fonts/eb-garamond-latin-400-italic.woff2")
	_label(layer, "Ink & Banners", f_title, 54, Color(0.93, 0.88, 0.78), Vector2(70, 46))
	var bar := ColorRect.new()
	bar.color = Color(0.62, 0.12, 0.1)
	bar.position = Vector2(72, 122)
	bar.size = Vector2(380, 5)
	layer.add_child(bar)
	var sep := ColorRect.new()
	sep.color = Color(0.5, 0.47, 0.42)
	sep.position = Vector2(520, 50)
	sep.size = Vector2(2, 74)
	layer.add_child(sep)
	_label(layer, "%s — l'armée au complet" % fdat["n"], f_body, 50, Color(0.93, 0.88, 0.78), Vector2(560, 36))
	_label(layer, "%s · modèles 3D animés du jeu" % ERAS.get(fac, ""), f_ital, 32, Color(0.68, 0.64, 0.58), Vector2(562, 96))

	await process_frame
	await process_frame
	for a in anchors:
		var t: String = a[0]
		var p: Vector3 = a[1]
		var st: Dictionary = types[t]
		var sp := cam.unproject_position(p + Vector3(0, -0.15, 1.2 if _mounted(st) else 0.2))
		var name_s: String = fdat.get("units", {}).get(t, {}).get("n", st["n"])
		var kan: String = st.get("g", "")
		var n := int(st["cols"]) * int(st["rows"])
		var cnt := 0
		for u in data["base_army"]:
			if u == t: cnt += 1
		var sub := "%d hommes" % n + ("  ×%d régiments" % cnt if cnt > 1 else "")
		_label_c(layer, name_s, f_body, 40, Color(0.93, 0.88, 0.78), Vector2(sp.x, H - 150))
		_label_c(layer, sub, f_ital, 28, Color(0.66, 0.62, 0.56), Vector2(sp.x, H - 100))

	for i in 8:
		await process_frame
	await RenderingServer.frame_post_draw
	var img := vp.get_texture().get_image()
	img.save_png(out)
	print("saved ", out)
	quit()

func _label(layer: CanvasLayer, txt: String, f: Font, size: int, col: Color, pos: Vector2) -> Label:
	var l := Label.new()
	l.text = txt
	l.add_theme_font_override("font", f)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.position = pos
	layer.add_child(l)
	return l

func _label_c(layer: CanvasLayer, txt: String, f: Font, size: int, col: Color, center: Vector2) -> void:
	var l := _label(layer, txt, f, size, col, Vector2.ZERO)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.size = Vector2(420, size * 1.4)
	l.position = Vector2(center.x - 210, center.y)


static func _mounted(st: Dictionary) -> bool:
	return st.get("mount") != null and st.get("mount", "") != ""
