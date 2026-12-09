class_name Regiment
extends RefCounted
## Un régiment : état de combat (en pas, comme le jeu web) et rendu de ses figurines.

const S := Terrain.S

var id := 0
var side := 0
var fac := ""
var t := ""
var st: Dictionary
var label := ""
var n := 0
var cols := 1
var rows := 1
var sp := 9.0
var radius := 34.0
var spd := 34.0
var mounted := false
var fig_h := 1.8           # hauteur des figurines en mètres

var hp := 100.0
var hpmax := 100.0
var morale := 100.0
var ammo := 0
var cooldown := 0.0
var pos := Vector2.ZERO
var ang := 0.0              # direction du front dans le plan (0 = +x)
var path := PackedVector2Array()
var target: Regiment = null
var state := "idle"         # idle, move, melee, shoot, rout, gone
var foes: Array = []        # régiments au contact
var speed_now := 0.0
var contact_t := 0.0
var hit_flash := 0.0
var selected := false
var shots := 0

# soldats
var spos := PackedVector2Array()
var sdir := PackedFloat32Array()
var salive := PackedByteArray()
var sphase := PackedFloat32Array()
var sjit := PackedVector2Array()
var alive := 0
var dead_count := 0

# figurines animées (modèles Tripo avec squelette), sinon figurines statiques en MultiMesh
var anim_mode := false
var actors: Array = []          # un Node3D par soldat
var players: Array = []         # AnimationPlayer correspondant
var cur_anim := PackedStringArray()
var anim_names := {}            # "walk" -> nom réel dans le fichier
var shoot_t := 0.0              # > 0 : la ligne joue l'anim de tir
const MODEL_YAW := PI
# orientation propre à certains modèles Tripo (la cavalerie regarde vers -X)
const MODEL_YAWS := {}

# rendu
var root: Node3D
var mm_hi: MultiMesh
var mm_lo: MultiMesh
var mm_dead: MultiMesh
var banner: Node3D
var ring: MeshInstance3D
var smoke: CPUParticles3D
var terrain: Terrain

func setup(_id: int, _side: int, _fac: String, _t: String, p: Vector2, facing: float, parent: Node3D, ter: Terrain, mats: Dictionary, quality: int) -> void:
	id = _id; side = _side; fac = _fac; t = _t; terrain = ter
	st = GameData.unit_stats(fac, t)
	label = st["n"]
	cols = int(st["cols"]); rows = int(st["rows"])
	n = cols * rows
	sp = float(st["sp"]); radius = float(st["r"]); spd = float(st["spd"])
	mounted = st.get("mount") != null and st.get("mount", "") != ""
	var mount_kind: String = str(st.get("mount", "")) if mounted else ""
	fig_h = 3.6 if mount_kind == "elephant" else (2.75 if mounted else 1.85)
	hpmax = float(st["hp"]); hp = hpmax
	ammo = int(st.get("ammo", 0))
	pos = p; ang = facing
	spos.resize(n); sdir.resize(n); salive.resize(n); sphase.resize(n); sjit.resize(n)
	var rng := RandomNumberGenerator.new()
	rng.seed = id * 7919 + side * 31
	for i in n:
		salive[i] = 1
		sphase[i] = rng.randf() * TAU
		sjit[i] = Vector2(rng.randf_range(-0.12, 0.12), rng.randf_range(-0.12, 0.12)) * sp
		spos[i] = slot_pos(i)
		sdir[i] = ang
	alive = n
	_build_visuals(parent, mats, quality)

func slot_pos(slot: int) -> Vector2:
	var c := slot % cols
	var r := slot / cols
	var f := Vector2(cos(ang), sin(ang))
	var right := Vector2(-f.y, f.x)
	var lat := (c - (cols - 1) * 0.5) * sp
	var dep := r * sp - (rows - 1) * sp * 0.5
	return pos + right * lat - f * dep

func is_active() -> bool:
	return state != "rout" and state != "gone" and alive > 0

func is_ranged() -> bool:
	return st.has("rng")

func range_pas() -> float:
	return float(st.get("rng", 0))

# ---------------------------------------------------------------- rendu

func _build_visuals(parent: Node3D, mats: Dictionary, quality: int) -> void:
	root = Node3D.new()
	root.name = "R%d_%s_%s" % [id, fac, t]
	parent.add_child(root)
	var key := "%s-%s" % [fac, t]
	var glb := "res://units/%s.glb" % key
	if ResourceLoader.exists(glb):
		_build_actors(load(glb))
		_build_banner(mats)
		_build_ring()
		if t == "teppo":
			_build_smoke()
		return
	var hi: Mesh = load("res://figs/%s.res" % key)
	var lo: Mesh = load("res://figs/%s-lo.res" % key)
	var mat: ShaderMaterial = mats["fig%d" % side]
	var near := 75.0 if quality == 1 else 45.0
	mm_hi = _mm(hi, n)
	mm_lo = _mm(lo, n)
	var a := MultiMeshInstance3D.new()
	a.multimesh = mm_hi
	a.material_override = mat
	a.visibility_range_end = near
	a.visibility_range_end_margin = 6.0
	root.add_child(a)
	var b := MultiMeshInstance3D.new()
	b.multimesh = mm_lo
	b.material_override = mat
	b.visibility_range_begin = near
	b.visibility_range_begin_margin = 6.0
	root.add_child(b)
	mm_dead = _mm(lo, n)
	mm_dead.visible_instance_count = 0
	var d := MultiMeshInstance3D.new()
	d.multimesh = mm_dead
	d.material_override = mats["dead%d" % side]
	d.visibility_range_end = 220.0
	root.add_child(d)
	_build_banner(mats)
	_build_ring()
	if t == "teppo":
		_build_smoke()

func _build_actors(scene: PackedScene) -> void:
	anim_mode = true
	cur_anim.resize(n)
	var rng := RandomNumberGenerator.new()
	rng.seed = id * 131
	var norm := Transform3D.IDENTITY
	for i in n:
		var inner: Node3D = scene.instantiate()
		var a := Node3D.new()
		a.add_child(inner)
		root.add_child(a)
		var ap: AnimationPlayer = inner.find_child("AnimationPlayer", true, false)
		if i == 0:
			if ap == null:
				norm = _normalise(inner)
			else:
				# Tripo ramène la plus grande dimension à 1 : une longue lance rapetisse le soldat
				var hh := model_height(inner)
				var ks := 1.0 / hh if hh < 0.95 else 1.0
				norm = Transform3D(Basis(Vector3.UP, MODEL_YAW).scaled(Vector3.ONE * ks), Vector3.ZERO)
		inner.transform = norm
		if ap == null:
			# modèle statique (cavalerie Tripo non riggée) : animation procédurale
			actors.append(a)
			players.append(null)
			cur_anim[i] = ""
			continue
		if i == 0 or anim_names.is_empty():
			for nm in ap.get_animation_list():
				var base := String(nm).get_slice("_", 0).get_slice(".", 0)
				anim_names[base] = nm
			_alias_attacks(ap)
		actors.append(a)
		players.append(ap)
		cur_anim[i] = ""
		_play(i, "idle", rng.randf() * 5.0)

## Les préréglages Tripo donnent des noms d'attaque différents selon l'arme :
## « melee » = premier coup trouvé (slash, chop), « shoot » = premier tir (shoot, fire, pitch, aim).
## Chaque entrée : vitesse de lecture, instant de départ (fraction), boucle.
const MELEE_ANIMS := {"slash": [1.7, 0.0], "chop": [1.6, 0.05]}
const SHOOT_ANIMS := {"aim": [1.0, 0.0], "shoot": [1.4, 0.0], "fire": [1.0, 0.0], "pitch": [1.25, 0.08]}
var melee_spd := 1.0
var melee_from := 0.0
var shoot_spd := 1.0
var shoot_from := 0.0

## Unités dont la pose de modélisation est déjà la pose de tir (arbalète épaulée) :
## les préréglages Tripo retournent l'arme, on fabrique plutôt un tir depuis cette pose.
const REST_AIM := ["chevaliers-teppo"]

func _alias_attacks(ap: AnimationPlayer) -> void:
	if ("%s-%s" % [fac, t]) in REST_AIM and anim_names.has("idle"):
		_make_rest_aim(ap)
	for b in MELEE_ANIMS:
		if anim_names.has(b):
			anim_names["melee"] = anim_names[b]
			# les coups Tripo durent ~6,6 s (garde comprise) : on accélère ; ceux des chevaux riggés sont déjà courts
			melee_spd = MELEE_ANIMS[b][0] if ap.get_animation(anim_names[b]).length > 3.0 else 1.0
			melee_from = MELEE_ANIMS[b][1]
			break
	for b in SHOOT_ANIMS:
		if anim_names.has(b):
			anim_names["shoot"] = anim_names[b]
			shoot_spd = SHOOT_ANIMS[b][0]
			shoot_from = SHOOT_ANIMS[b][1]
			break
	for base in ["walk", "run", "idle", "melee"]:
		if anim_names.has(base):
			ap.get_animation(anim_names[base]).loop_mode = Animation.LOOP_LINEAR
	if anim_names.has("shoot"):
		ap.get_animation(anim_names["shoot"]).loop_mode = Animation.LOOP_NONE

## Animation « aim » : la pose de repos du squelette, avec un petit recul du buste au tir.
func _make_rest_aim(ap: AnimationPlayer) -> void:
	var lib := ap.get_animation_library("")
	if lib.has_animation("aim"):
		anim_names["aim"] = "aim"
		return
	var src: Animation = ap.get_animation(anim_names["idle"])
	var top: Node = ap.get_node(ap.root_node)
	var a := Animation.new()
	a.length = 1.4
	a.loop_mode = Animation.LOOP_NONE
	for tr in src.get_track_count():
		var ty := src.track_get_type(tr)
		if ty != Animation.TYPE_ROTATION_3D and ty != Animation.TYPE_POSITION_3D:
			continue
		var path := src.track_get_path(tr)
		var sk := top.get_node_or_null(NodePath(String(path.get_concatenated_names()))) as Skeleton3D
		if sk == null:
			continue
		var bone := String(path.get_concatenated_subnames())
		var bi := sk.find_bone(bone)
		if bi < 0:
			continue
		var rest := sk.get_bone_rest(bi)
		var nt := a.add_track(ty)
		a.track_set_path(nt, path)
		if ty == Animation.TYPE_POSITION_3D:
			a.position_track_insert_key(nt, 0.0, rest.origin)
			continue
		var q := rest.basis.get_rotation_quaternion()
		a.rotation_track_insert_key(nt, 0.0, q)
		if bone.ends_with("Spine2") or bone.ends_with("Neck"):
			# recul : le buste part un peu en arrière au déclic puis revient
			a.rotation_track_insert_key(nt, 0.08, q * Quaternion(Vector3.RIGHT, -0.10))
			a.rotation_track_insert_key(nt, 0.55, q)
	lib.add_animation("aim", a)
	anim_names["aim"] = "aim"

## Hauteur ramenée à 1, pieds à y=0, centré en XZ, avant du modèle tourné vers -Z.
func _normalise(inner: Node3D) -> Transform3D:
	var box := AABB()
	var first := true
	for mi in inner.find_children("*", "MeshInstance3D", true, false):
		var m: MeshInstance3D = mi
		var xf := _rel_xform(m, inner)
		var b := xf * m.get_aabb()
		box = b if first else box.merge(b)
		first = false
	if first or box.size.y <= 0.0:
		return Transform3D(Basis(Vector3.UP, MODEL_YAW), Vector3.ZERO)
	var k := 1.0 / box.size.y
	var c := box.get_center()
	var yaw: float = MODEL_YAWS.get(t, MODEL_YAW)
	var basis := Basis(Vector3.UP, yaw).scaled(Vector3.ONE * k)
	return Transform3D(basis, basis * Vector3(-c.x, -box.position.y, -c.z))

static func model_height(inner: Node3D) -> float:
	var top := 0.0
	var bot := 1e9
	for mi in inner.find_children("*", "MeshInstance3D", true, false):
		var m: MeshInstance3D = mi
		var b := _rel_xform(m, inner) * m.get_aabb()
		top = maxf(top, b.end.y)
		bot = minf(bot, b.position.y)
	return maxf(0.01, top - minf(bot, 0.0))

static func _rel_xform(n: Node3D, top: Node3D) -> Transform3D:
	var xf := Transform3D.IDENTITY
	var cur: Node = n
	while cur != null and cur != top:
		if cur is Node3D:
			xf = (cur as Node3D).transform * xf
		cur = cur.get_parent()
	return xf

func _play(i: int, what: String, seek := -1.0, spd_scale := 1.0) -> void:
	if players[i] == null:
		return
	if cur_anim[i] == what or not anim_names.has(what):
		return
	cur_anim[i] = what
	var ap: AnimationPlayer = players[i]
	ap.play(anim_names[what], 0.25, spd_scale)
	if seek >= 0.0:
		ap.seek(fmod(seek, ap.current_animation_length), true)

func _mm(mesh: Mesh, count: int) -> MultiMesh:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.mesh = mesh
	mm.instance_count = count
	for i in count:
		mm.set_instance_custom_data(i, Color(1, 0, 0, 0))
	return mm

func _build_banner(mats: Dictionary) -> void:
	banner = Node3D.new()
	root.add_child(banner)
	var pole_h := fig_h + 2.6
	var pole := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.045; cyl.bottom_radius = 0.06; cyl.height = pole_h; cyl.radial_segments = 6
	pole.mesh = cyl
	pole.material_override = mats["pole"]
	pole.position.y = pole_h * 0.5
	banner.add_child(pole)
	var tip := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 0.12; sph.height = 0.24; sph.radial_segments = 8; sph.rings = 4
	tip.mesh = sph
	tip.material_override = mats["gilt"]
	tip.position.y = pole_h + 0.08
	banner.add_child(tip)
	var flag := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.orientation = PlaneMesh.FACE_Z
	pm.size = Vector2(1.5, 2.0)
	pm.subdivide_width = 10
	pm.subdivide_depth = 6
	pm.center_offset = Vector3(0.75, -1.0, 0)
	flag.mesh = pm
	var fm: ShaderMaterial = mats["flag%d_%s" % [side, fac]]
	flag.material_override = fm
	flag.set_instance_shader_parameter("phase", float(id) * 1.7)
	flag.position = Vector3(0.05, pole_h - 0.05, 0)
	banner.add_child(flag)

func _build_ring() -> void:
	ring = MeshInstance3D.new()
	var tor := TorusMesh.new()
	var rad := radius * S * 1.25
	tor.inner_radius = rad - 0.35
	tor.outer_radius = rad
	tor.rings = 48
	tor.ring_segments = 4
	ring.mesh = tor
	ring.scale = Vector3(1, 0.06, 1)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.no_depth_test = true
	m.render_priority = 2
	m.albedo_color = Color(0.91, 0.81, 0.58, 0.85) if side == 0 else Color(0.85, 0.25, 0.2, 0.85)
	ring.material_override = m
	ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ring.visible = false
	root.add_child(ring)

func _build_smoke() -> void:
	smoke = CPUParticles3D.new()
	smoke.emitting = false
	smoke.one_shot = true
	smoke.amount = 40
	smoke.lifetime = 2.6
	smoke.explosiveness = 0.85
	smoke.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	smoke.emission_box_extents = Vector3(cols * sp * S * 0.5, 0.3, 0.4)
	smoke.direction = Vector3(0, 0.4, -1)
	smoke.spread = 25.0
	smoke.initial_velocity_min = 1.0
	smoke.initial_velocity_max = 2.4
	smoke.gravity = Vector3(0.3, 0.35, 0)
	smoke.damping_min = 0.8
	smoke.damping_max = 1.4
	smoke.scale_amount_min = 1.2
	smoke.scale_amount_max = 2.4
	var curve := Curve.new()
	curve.add_point(Vector2(0, 0.4)); curve.add_point(Vector2(0.4, 1.0)); curve.add_point(Vector2(1, 1.4))
	smoke.scale_amount_curve = curve
	var grad := Gradient.new()
	grad.set_color(0, Color(0.95, 0.93, 0.88, 0.75))
	grad.set_color(1, Color(0.85, 0.84, 0.8, 0.0))
	smoke.color_ramp = grad
	var q := QuadMesh.new()
	q.size = Vector2(1, 1)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.vertex_color_use_as_albedo = true
	m.albedo_texture = _puff_tex()
	q.material = m
	smoke.mesh = q
	root.add_child(smoke)

static var _puff: Texture2D
static func _puff_tex() -> Texture2D:
	if _puff == null:
		var g := Gradient.new()
		g.set_color(0, Color(1, 1, 1, 1))
		g.set_color(1, Color(1, 1, 1, 0))
		var gt := GradientTexture2D.new()
		gt.gradient = g
		gt.fill = GradientTexture2D.FILL_RADIAL
		gt.fill_from = Vector2(0.5, 0.5)
		gt.fill_to = Vector2(0.5, 0.0)
		gt.width = 64; gt.height = 64
		_puff = gt
	return _puff

## Appelé par la bataille à chaque salve : relance l'anim de tir.
func on_fire() -> void:
	if not anim_mode or not anim_names.has("shoot"):
		return
	# la ligne garde la pose de tir jusqu'à la salve suivante
	shoot_t = maxf(1.5, cooldown * 0.85)
	for i in n:
		if cur_anim[i] == "shoot":
			cur_anim[i] = ""

func fire_smoke() -> void:
	if smoke == null:
		return
	var front := slot_pos(cols / 2) + Vector2(cos(ang), sin(ang)) * sp * 0.6
	smoke.global_position = terrain.world(front, 1.3)
	smoke.rotation.y = _yaw(ang)
	smoke.restart()

static func _yaw(a: float) -> float:
	# yaw tel que l'avant (-Z) du modèle pointe vers la direction (cos a, sin a) du plan
	return atan2(-cos(a), -sin(a))

## Met à jour les positions des soldats et les instances. t_now en secondes.
func update_visuals(dt: float, t_now: float) -> void:
	if state == "gone":
		root.visible = false
		return
	var slot := 0
	var moving := speed_now > 1.0
	shoot_t = maxf(0.0, shoot_t - dt)
	var vmax := maxf(spd, 30.0) * 1.6 * dt
	var foe_dir := ang
	if state == "melee" and not foes.is_empty():
		var fp: Vector2 = foes[0].pos - pos
		foe_dir = fp.angle()
	var k := 0
	for i in n:
		if salive[i] == 0:
			continue
		var tgt := slot_pos(slot) + sjit[i]
		if state == "melee" and slot < cols * 2:
			var lunge := (0.35 + 0.3 * sin(t_now * 5.0 + sphase[i])) * sp
			tgt += Vector2(cos(foe_dir), sin(foe_dir)) * lunge * (1.0 if slot < cols else 0.5)
		var d := tgt - spos[i]
		var dl := d.length()
		var face := ang
		if state == "melee":
			face = foe_dir
		elif dl > sp * 0.6:
			face = d.angle()
		if dl > 0.01:
			spos[i] += d.limit_length(vmax)
		sdir[i] = lerp_angle(sdir[i], face, minf(1.0, dt * 6.0))
		var w := terrain.world(spos[i])
		var bob := 0.0
		var tilt := 0.0
		if moving or dl > sp * 0.4:
			var f := 9.0 if not mounted else 7.0
			bob = absf(sin(t_now * f + sphase[i])) * 0.06 * fig_h
			tilt = sin(t_now * f + sphase[i]) * 0.05
		elif state == "melee":
			tilt = sin(t_now * 5.0 + sphase[i]) * 0.12
		if anim_mode:
			var a: Node3D = actors[i]
			if players[i] == null:
				var gal := moving or dl > sp * 0.4
				var ph := t_now * (9.5 if gal else 1.3) + sphase[i]
				var by := (absf(sin(ph)) * 0.07 if gal else sin(ph) * 0.006) * fig_h
				var pitch := (sin(ph * 2.0) * 0.06 if gal else 0.0)
				if state == "melee" and slot < cols * 2:
					pitch = sin(t_now * 4.0 + sphase[i]) * 0.12
				var bs := Basis(Vector3.UP, _yaw(sdir[i])) * Basis(Vector3.RIGHT, pitch)
				a.transform = Transform3D(bs.scaled(Vector3.ONE * fig_h), w + Vector3(0, by, 0))
				slot += 1
				k += 1
				continue
			a.transform = Transform3D(Basis(Vector3.UP, _yaw(sdir[i])).scaled(Vector3.ONE * fig_h), w)
			if state == "melee" and slot < cols * 2 and anim_names.has("melee"):
				_play(i, "melee", sphase[i] * 2.0, melee_spd)
			elif shoot_t > 0.0 and not moving and dl < sp * 0.5:
				_play(i, "shoot", -1.0, shoot_spd)
				if cur_anim[i] == "shoot" and players[i].current_animation_position < 0.05:
					# léger décalage entre soldats pour éviter une salve mécanique
					players[i].seek(players[i].current_animation_length * shoot_from + fmod(sphase[i], 0.25), true)
			elif state == "melee" and slot < cols * 2:
				_play(i, "idle", sphase[i] * 3.0)
			elif moving or dl > sp * 0.5:
				_play(i, "run", sphase[i], clampf(maxf(speed_now, 20.0) / 34.0, 0.6, 1.4))
			else:
				_play(i, "idle", sphase[i] * 3.0)
			slot += 1
			k += 1
			continue
		var b := Basis(Vector3.UP, _yaw(sdir[i])) * Basis(Vector3.RIGHT, -absf(tilt) * 0.6) * Basis(Vector3.FORWARD, tilt * 0.5)
		var xf := Transform3D(b.scaled(Vector3.ONE * fig_h), w + Vector3(0, bob, 0))
		mm_hi.set_instance_transform(k, xf)
		mm_lo.set_instance_transform(k, xf)
		var tint := Color(1.0 + hit_flash * 0.5, 0, 0, 0)
		mm_hi.set_instance_custom_data(k, tint)
		mm_lo.set_instance_custom_data(k, tint)
		slot += 1
		k += 1
	if not anim_mode:
		mm_hi.visible_instance_count = k
		mm_lo.visible_instance_count = k
	hit_flash = maxf(0.0, hit_flash - dt * 3.0)
	# bannière : au centre du deuxième rang
	var bp := pos - Vector2(cos(ang), sin(ang)) * sp * 0.6
	banner.position = terrain.world(bp)
	banner.rotation.y = _yaw(ang) + PI * 0.5
	banner.visible = alive > 0
	ring.visible = selected and is_active()
	if ring.visible:
		ring.position = terrain.world(pos, 0.25)

## Tue un soldat (choisi au premier rang en mêlée), laisse un corps au sol.
func kill_one(front: bool, rng: RandomNumberGenerator) -> void:
	if alive <= 0:
		return
	var cands := []
	var slot := 0
	for i in n:
		if salive[i] == 0:
			continue
		if not front or slot < cols:
			cands.append(i)
		slot += 1
	if cands.is_empty():
		return
	var v: int = cands[rng.randi() % cands.size()]
	salive[v] = 0
	alive -= 1
	if anim_mode:
		cur_anim[v] = ""
		if players[v] == null:
			var a: Node3D = actors[v]
			var sf := 1.0 if rng.randf() < 0.5 else -1.0
			var bd := Basis(Vector3.UP, _yaw(sdir[v])) * Basis(Vector3.FORWARD, sf * PI * 0.47)
			a.transform = Transform3D(bd.scaled(Vector3.ONE * fig_h), terrain.world(spos[v]) + Vector3(0, 0.22 * fig_h, 0))
			return
		_play(v, "fall")
		return
	var w := terrain.world(spos[v])
	var side_fall := 1.0 if rng.randf() < 0.5 else -1.0
	var b := Basis(Vector3.UP, _yaw(sdir[v]) + rng.randf_range(-0.6, 0.6)) * Basis(Vector3.FORWARD, side_fall * PI * 0.48)
	var lift := 0.16 * fig_h if not mounted else 0.2 * fig_h
	mm_dead.set_instance_transform(dead_count, Transform3D(b.scaled(Vector3.ONE * fig_h), w + Vector3(0, lift, 0)))
	mm_dead.set_instance_custom_data(dead_count, Color(1, 0, 0, 0))
	dead_count += 1
	mm_dead.visible_instance_count = dead_count

## Applique des dégâts (en points de vie de régiment) et retire les soldats correspondants.
func damage(amount: float, front: bool, rng: RandomNumberGenerator) -> float:
	if alive <= 0 or amount <= 0.0:
		return 0.0
	var before := hp
	hp = maxf(0.0, hp - amount)
	hit_flash = minf(1.0, hit_flash + 0.15)
	var should := int(ceil(n * hp / hpmax))
	while alive > should:
		kill_one(front, rng)
	return before - hp
