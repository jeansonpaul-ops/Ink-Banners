class_name Battle
extends Node3D
## Bataille : monde 3D, régiments, combat simplifié, IA adverse, ordres au stylet / à la souris / au doigt.

signal phase_changed(phase: String)
signal finished(won: bool)
signal selection_changed(r: Regiment)

const S := Terrain.S

var terrain: Terrain
var cam: CamRig
var sun: DirectionalLight3D
var world_env: WorldEnvironment
var regs: Array = []
var mats := {}
var rng := RandomNumberGenerator.new()
var phase := "deploy"      # deploy, battle, end
var clock := 0.0
var time_scale := 1.0
var selected: Regiment = null
var quality := 1
var facs := ["japon", "rome"]
var ai_sides := [1]

# projectiles
var arrows := []           # [from:Vector3, to:Vector3, t:float, dur:float, apex:float]
var arrow_mm: MultiMesh
var volleys := []          # dégâts en attente : [time, shooter, target, dmg]

# tracés
var ink: ImmediateMesh
var stroke := PackedVector2Array()
var drawing_for: Regiment = null

# saisie
var touches := {}
var press_pos := Vector2.ZERO
var press_reg: Regiment = null
var press_ground: Variant = null
var dragging_cam := false
var mouse_down := false
var rot_drag := false
var pan_drag := false
var pinch_d := 0.0
var pinch_a := 0.0
var pinch_c := Vector2.ZERO

func setup(player_fac: String, enemy_fac: String, q: int, seed_value := 0) -> void:
	facs = [player_fac, enemy_fac]
	quality = q
	rng.seed = seed_value if seed_value != 0 else int(Time.get_unix_time_from_system())
	_build_env()
	terrain = Terrain.new()
	terrain.name = "Terrain"
	add_child(terrain)
	terrain.setup(rng.randi() % 100000 + 1, quality)
	cam = CamRig.new()
	cam.terrain = terrain
	add_child(cam)
	_build_materials()
	_build_armies()
	_build_projectiles()
	_build_ink()
	var c := Vector3(0, 0, 40)
	c.y = terrain.height(c.x, c.z)
	cam.target = c
	cam.dist = 105.0
	cam.pitch = deg_to_rad(46.0)
	cam.snap()

# ------------------------------------------------------------------ monde

func _build_env() -> void:
	var env := Environment.new()
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color("#6f8fb3")
	sm.sky_horizon_color = Color("#d9cbb0")
	sm.ground_bottom_color = Color("#4a3f32")
	sm.ground_horizon_color = Color("#d9cbb0")
	sm.sun_angle_max = 20.0
	sm.sky_curve = 0.12
	sky.sky_material = sm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.55
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	env.tonemap_exposure = 1.05
	env.ssao_enabled = quality == 1
	env.ssao_radius = 1.4
	env.ssao_intensity = 1.6
	env.ssao_power = 1.4
	env.glow_enabled = true
	env.glow_intensity = 0.35
	env.glow_bloom = 0.04
	env.glow_hdr_threshold = 1.2
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_light_color = Color("#d8c9ad")
	env.fog_sun_scatter = 0.25
	env.fog_depth_begin = 160.0
	env.fog_depth_end = 650.0
	env.fog_density = 0.6
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.08
	env.adjustment_contrast = 1.04
	world_env = WorldEnvironment.new()
	world_env.environment = env
	add_child(world_env)
	sun = DirectionalLight3D.new()
	sun.light_color = Color("#fff1d6")
	sun.light_energy = 1.65
	sun.rotation_degrees = Vector3(-42.0, -38.0, 0.0)
	sun.shadow_enabled = true
	sun.shadow_bias = 0.04
	sun.shadow_normal_bias = 1.2
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS if quality == 1 else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_max_distance = 260.0 if quality == 1 else 160.0
	sun.directional_shadow_blend_splits = quality == 1
	add_child(sun)

func _build_materials() -> void:
	var fs: Shader = preload("res://shaders/figure.gdshader")
	for s in 2:
		var m := ShaderMaterial.new()
		m.shader = fs
		m.set_shader_parameter("team_color", GameData.SIDE_COLORS[s])
		mats["fig%d" % s] = m
		var d := ShaderMaterial.new()
		d.shader = fs
		d.set_shader_parameter("team_color", GameData.SIDE_COLORS[s].darkened(0.35))
		d.set_shader_parameter("shade", 0.72)
		mats["dead%d" % s] = d
		var fl := preload("res://shaders/flag.gdshader")
		var fm := ShaderMaterial.new()
		fm.shader = fl
		fm.set_shader_parameter("cloth", GameData.SIDE_COLORS[s])
		fm.set_shader_parameter("emblem", load("res://assets/ui/f/%s.webp" % facs[s]))
		mats["flag%d_%s" % [s, facs[s]]] = fm
	var pole := StandardMaterial3D.new()
	pole.albedo_color = Color("#4a3423")
	pole.roughness = 0.8
	mats["pole"] = pole
	var gilt := StandardMaterial3D.new()
	gilt.albedo_color = Color("#c9a25e")
	gilt.metallic = 0.8
	gilt.roughness = 0.35
	mats["gilt"] = gilt

func _build_armies() -> void:
	var army: Array = GameData.base_army()
	var id := 0
	for s in 2:
		# ligne de front : infanterie au centre, tireurs devant, cavalerie aux ailes, général derrière
		var y0 := 790.0 if s == 0 else 210.0
		var fwd := -PI * 0.5 if s == 0 else PI * 0.5
		var dirv := -1.0 if s == 0 else 1.0
		var layout := {
			"taisho": [Vector2(800, y0 - dirv * 95)],
			"yari": [Vector2(640, y0), Vector2(960, y0)],
			"samu": [Vector2(800, y0)],
			"yumi": [Vector2(700, y0 + dirv * 85)],
			"teppo": [Vector2(900, y0 + dirv * 85)],
			"kiba": [Vector2(460, y0 + dirv * 20), Vector2(1140, y0 + dirv * 20)],
		}
		var used := {}
		for t in army:
			var k: int = used.get(t, 0)
			used[t] = k + 1
			var p: Vector2 = layout[t][min(k, layout[t].size() - 1)]
			var r := Regiment.new()
			r.setup(id, s, facs[s], t, p, fwd, self, terrain, mats, quality)
			regs.append(r)
			id += 1

func _build_projectiles() -> void:
	var box := BoxMesh.new()
	box.size = Vector3(0.05, 0.05, 1.1)
	var m := StandardMaterial3D.new()
	m.albedo_color = Color("#2b2118")
	box.material = m
	arrow_mm = MultiMesh.new()
	arrow_mm.transform_format = MultiMesh.TRANSFORM_3D
	arrow_mm.mesh = box
	arrow_mm.instance_count = 1500
	arrow_mm.visible_instance_count = 0
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = arrow_mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)

func _build_ink() -> void:
	ink = ImmediateMesh.new()
	var mi := MeshInstance3D.new()
	mi.mesh = ink
	var m := ShaderMaterial.new()
	m.shader = preload("res://shaders/overlay.gdshader")
	m.render_priority = 3
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

# ------------------------------------------------------------------ boucle

func start_battle() -> void:
	if phase != "deploy":
		return
	phase = "battle"
	phase_changed.emit(phase)

func _process(dt_real: float) -> void:
	var dt := dt_real * time_scale
	if phase == "battle":
		clock += dt
		var steps := int(ceil(dt / 0.05))
		for i in steps:
			_simulate(dt / steps)
	var tn := Time.get_ticks_msec() / 1000.0
	for r in regs:
		r.update_visuals(dt_real, tn)
	_update_arrows(dt)
	_draw_ink(tn)

func _simulate(dt: float) -> void:
	for r in regs:
		if r.state == "gone":
			continue
		r.cooldown = maxf(0.0, r.cooldown - dt)
		r.foes = r.foes.filter(func(f): return f.alive > 0 and f.state != "gone")
	if fmod(clock, 0.5) < dt:
		for r in regs:
			if ai_sides.has(r.side):
				_ai(r)
	_contacts()
	for r in regs:
		_step(r, dt)
	_resolve_volleys()
	_morale(dt)
	_check_end()

func enemies_of(r: Regiment) -> Array:
	return regs.filter(func(o): return o.side != r.side and o.is_active())

func _contacts() -> void:
	for a in regs:
		if not a.is_active():
			continue
		for b in regs:
			if b.side == a.side or b.alive <= 0 or b.state == "gone":
				continue
			var reach: float = (a.radius + b.radius) * 0.82
			if a.pos.distance_to(b.pos) < reach and not a.foes.has(b):
				# routés : seuls ceux qui les poursuivent les rattrapent
				if b.state == "rout" and a.target != b:
					continue
				a.foes.append(b)
				if b.is_active() and not b.foes.has(a):
					b.foes.append(a)
				_impact(a, b)
				_impact(b, a)

## Choc de la charge au moment du contact.
func _impact(att: Regiment, def: Regiment) -> void:
	att.contact_t = 0.0
	var chg := float(att.st.get("chg", 0))
	if chg <= 0.0 or att.speed_now < att.spd * 0.45:
		return
	var mult := _flank(att, def)
	# les lanciers de face brisent la charge
	if def.t == "yari" and mult < 1.2 and att.mounted:
		att.damage(chg * 0.35, true, rng)
		return
	var dealt := def.damage(chg * 0.55 * mult * _ratio(att), true, rng)
	def.morale -= dealt * 1.2
	if att.st.get("fear", false):
		def.morale -= 12.0

func _flank(att: Regiment, def: Regiment) -> float:
	var dirv: Vector2 = (att.pos - def.pos).normalized()
	var front := Vector2(cos(def.ang), sin(def.ang))
	var d := front.dot(dirv)
	if d < -0.5:
		return 1.6   # dos
	if d < 0.35:
		return 1.3   # flanc
	return 1.0

func _ratio(r: Regiment) -> float:
	return sqrt(float(r.alive) / float(r.n))

func _step(r: Regiment, dt: float) -> void:
	if r.state == "gone" or r.alive <= 0:
		if r.alive <= 0:
			r.state = "gone"
		return
	r.speed_now = 0.0
	if r.state == "rout":
		var home := Vector2(r.pos.x, 1150.0) if r.side == 0 else Vector2(r.pos.x, -150.0)
		_move_toward(r, home, r.spd * 1.15, dt)
		for f in r.foes:
			r.damage(float(f.st["mel"]) * 0.45 * dt * _ratio(f), false, rng)
		if r.pos.y > 1080 or r.pos.y < -80:
			r.state = "gone"
		return
	# mêlée
	var live_foes := r.foes.filter(func(f): return f.alive > 0)
	if not live_foes.is_empty():
		r.state = "melee"
		r.path.clear()
		r.contact_t += dt
		var f: Regiment = live_foes[0]
		r.ang = lerp_angle(r.ang, (f.pos - r.pos).angle(), minf(1.0, dt * 2.0))
		var dps: float = float(r.st["mel"]) * 0.3 * _ratio(r) / live_foes.size()
		for e in live_foes:
			var m := _flank(r, e)
			if r.t == "yari" and e.mounted:
				m *= 2.0
			var dealt: float = e.damage(dps * m * dt, true, rng)
			e.morale -= dealt * 0.9
			if r.st.get("fear", false):
				e.morale -= 3.0 * dt
		# légère poussée vers l'adversaire pour coller les lignes
		var gap := r.pos.distance_to(f.pos) - (r.radius + f.radius) * 0.7
		if gap > 0.0:
			_move_toward(r, f.pos, r.spd * 0.3, dt)
		return
	if r.state == "melee":
		r.state = "idle"
	# ordre d'attaque
	if r.target != null:
		if not r.target.is_active() and r.target.state != "rout":
			r.target = null
		elif r.is_ranged() and r.ammo > 0 and r.pos.distance_to(r.target.pos) < r.range_pas() * 0.92:
			r.path.clear()
		else:
			r.path = PackedVector2Array([r.target.pos])
	# déplacement
	if not r.path.is_empty():
		var p: Vector2 = r.path[0]
		if r.pos.distance_to(p) < 6.0:
			r.path.remove_at(0)
		else:
			_move_toward(r, p, r.spd, dt)
			r.state = "move"
	elif r.state == "move":
		r.state = "idle"
	# tir
	if r.is_ranged() and r.ammo > 0 and r.cooldown <= 0.0 and (r.speed_now < 1.0 or r.st.get("moveShoot", false)):
		var tgt: Regiment = null
		if r.target != null and r.target.alive > 0 and r.pos.distance_to(r.target.pos) <= r.range_pas():
			tgt = r.target
		else:
			var best := r.range_pas()
			for e in enemies_of(r):
				var d: float = r.pos.distance_to(e.pos)
				if d <= best:
					best = d
					tgt = e
		if tgt != null:
			_fire(r, tgt)

func _move_toward(r: Regiment, p: Vector2, speed: float, dt: float) -> void:
	var d := p - r.pos
	var l := d.length()
	if l < 0.01:
		return
	var want := d.angle()
	var turn := 3.0 if r.mounted else 2.2
	r.ang = rotate_toward(r.ang, want, turn * dt)
	# ralentit pendant les grands virages pour garder la formation
	var align := maxf(0.25, cos(angle_difference(r.ang, want)))
	var step := minf(l, speed * align * dt)
	var slope := absf(terrain.height_pas(r.pos + d / l * 8.0) - terrain.height_pas(r.pos)) / (8.0 * S)
	step *= clampf(1.0 - slope * 0.8, 0.55, 1.0)
	r.pos += d / l * step
	r.speed_now = step / maxf(dt, 0.0001)

func _fire(r: Regiment, tgt: Regiment) -> void:
	var gun := r.st.has("gun")
	var reload := float(r.st.get("reload", 2.6)) if gun else 2.6
	r.cooldown = reload * rng.randf_range(0.95, 1.1)
	r.ammo -= 1
	r.shots += 1
	r.on_fire()
	var d := r.pos.distance_to(tgt.pos)
	var base := float(r.st["gun"]) if gun else float(r.st.get("arr", 6.0))
	var acc := 1.0 - 0.35 * d / r.range_pas()
	var armor := float(tgt.st.get("armor", 1.0))
	if r.st.get("pierce", false):
		armor = 1.0
	var dmg := base * _ratio(r) * acc * armor * 0.55
	var fly := clampf(d * S / 40.0, 0.5, 2.0)
	if gun and r.t == "teppo" and r.st.get("smoke", false):
		fly = 0.12
		r.fire_smoke()
	else:
		_spawn_arrows(r, tgt, fly)
	volleys.append([clock + fly, r, tgt, dmg, gun])

func _spawn_arrows(r: Regiment, tgt: Regiment, fly: float) -> void:
	var k := mini(r.alive, 16)
	for i in k:
		var a := terrain.world(r.slot_pos(rng.randi() % maxi(r.alive, 1)), 1.6)
		var jitter := Vector2(rng.randf_range(-1, 1), rng.randf_range(-1, 1)) * tgt.radius * 0.9
		var b := terrain.world(tgt.pos + jitter, 0.2)
		arrows.append([a, b, -rng.randf() * 0.25, fly, a.distance_to(b) * 0.22])

func _resolve_volleys() -> void:
	var keep := []
	for v in volleys:
		if v[0] > clock:
			keep.append(v)
			continue
		var tgt: Regiment = v[2]
		if tgt.alive > 0 and tgt.state != "gone":
			var dealt := tgt.damage(v[3], false, rng)
			tgt.morale -= dealt * (1.6 if v[4] else 0.9)
	volleys = keep

func _update_arrows(dt: float) -> void:
	var keep := []
	var k := 0
	for a in arrows:
		a[2] += dt
		var u: float = a[2] / a[3]
		if u >= 1.0:
			continue
		keep.append(a)
		if u < 0.0 or k >= arrow_mm.instance_count:
			continue
		var p: Vector3 = (a[0] as Vector3).lerp(a[1], u) + Vector3(0, 4.0 * a[4] * u * (1.0 - u), 0)
		var vel: Vector3 = (a[1] - a[0]) / a[3] + Vector3(0, 4.0 * a[4] * (1.0 - 2.0 * u) / a[3], 0)
		var xf := Transform3D(Basis.looking_at(vel.normalized(), Vector3.UP), p)
		arrow_mm.set_instance_transform(k, xf)
		k += 1
	arrows = keep
	arrow_mm.visible_instance_count = k

func _morale(dt: float) -> void:
	for s in 2:
		var gen: Regiment = null
		for r in regs:
			if r.side == s and r.t == "taisho" and r.is_active():
				gen = r
		for r in regs:
			if r.side != s or not r.is_active():
				continue
			var regen := 0.0
			if r.foes.is_empty():
				regen = 1.0 if r.hp > r.hpmax * 0.5 else 0.3
			if gen != null and gen != r and gen.pos.distance_to(r.pos) < 220.0:
				regen += 3.0 if r.foes.is_empty() else 1.2
			r.morale = minf(100.0, r.morale + regen * dt)
			var fearless: bool = r.st.get("fearless", false)
			var floor_m := 5.0 if fearless else 15.0
			if r.morale < floor_m or r.hp < r.hpmax * (0.12 if fearless else 0.22):
				_rout(r)

func _rout(r: Regiment) -> void:
	r.state = "rout"
	r.path.clear()
	r.target = null
	for o in regs:
		o.foes.erase(r)
	if r.t == "taisho":
		for o in regs:
			if o.side == r.side and o != r:
				o.morale -= 30.0
	if r == selected:
		select(null)

func _check_end() -> void:
	var alive_side := [0, 0]
	for r in regs:
		if r.is_active():
			alive_side[r.side] += 1
	if alive_side[0] == 0 or alive_side[1] == 0:
		phase = "end"
		phase_changed.emit(phase)
		finished.emit(alive_side[0] > 0)

func strength(s: int) -> float:
	var tot := 0.0
	for r in regs:
		if r.side == s and r.is_active():
			tot += r.hp
	return tot

# ------------------------------------------------------------------ IA

func _ai(r: Regiment) -> void:
	if not r.is_active() or not r.foes.is_empty():
		return
	var foes := enemies_of(r)
	if foes.is_empty():
		return
	var center := Vector2.ZERO
	for f in foes:
		center += f.pos
	center /= foes.size()
	var nearest: Regiment = null
	var nd := INF
	for f in foes:
		var d: float = r.pos.distance_to(f.pos)
		if d < nd:
			nd = d
			nearest = f
	if r.t == "taisho":
		# le général suit son armée, en retrait
		var own := Vector2.ZERO
		var c := 0
		for o in regs:
			if o.side == r.side and o.is_active() and o != r:
				own += o.pos
				c += 1
		if c > 0:
			own /= c
			var back := (own - center).normalized() * 110.0
			r.target = null
			r.path = PackedVector2Array([own + back])
		return
	if r.is_ranged() and r.ammo > 0:
		r.target = nearest
		return
	if r.mounted or r.t == "kiba":
		# la cavalerie vise de préférence les tireurs, en contournant
		var best: Regiment = nearest
		for f in foes:
			if f.is_ranged() and r.pos.distance_to(f.pos) < nd * 1.8:
				best = f
		var side_off := Vector2(signf(r.pos.x - 800.0) * 120.0, 0)
		if r.pos.distance_to(best.pos) > 260.0:
			r.target = null
			r.path = PackedVector2Array([best.pos + side_off])
		else:
			r.target = best
		return
	r.target = nearest

# ------------------------------------------------------------------ ordres

func select(r: Regiment) -> void:
	if selected != null:
		selected.selected = false
	selected = r
	if r != null:
		r.selected = true
	selection_changed.emit(r)

func reg_at(p: Vector2, side := -1) -> Regiment:
	var best: Regiment = null
	var bd := INF
	for r in regs:
		if r.state == "gone" or r.alive <= 0 or (side >= 0 and r.side != side):
			continue
		var d: float = r.pos.distance_to(p)
		if d < r.radius * 1.35 and d < bd:
			bd = d
			best = r
	return best

func order_path(r: Regiment, pts: PackedVector2Array) -> void:
	if r == null or not r.is_active():
		return
	var clean := PackedVector2Array()
	var last := r.pos
	for p in pts:
		var q := Vector2(clampf(p.x, 20, 1580), clampf(p.y, 20, 980))
		if q.distance_to(last) > 14.0:
			clean.append(q)
			last = q
	if clean.is_empty() and not pts.is_empty():
		clean.append(pts[pts.size() - 1])
	r.target = null
	r.foes.clear()
	r.path = clean
	if phase == "deploy":
		_redeploy(r)

## Pendant le déploiement, le régiment se place directement au bout du tracé (zone de départ limitée).
func _redeploy(r: Regiment) -> void:
	if r.path.is_empty():
		return
	var end: Vector2 = r.path[r.path.size() - 1]
	end.y = clampf(end.y, 680.0, 960.0) if r.side == 0 else clampf(end.y, 40.0, 320.0)
	if r.path.size() >= 2:
		var a: Vector2 = r.path[r.path.size() - 2]
		if end.distance_to(a) > 4.0:
			r.ang = (end - a).angle()
	r.pos = end
	r.path.clear()

func order_attack(r: Regiment, tgt: Regiment) -> void:
	if r == null or tgt == null or not r.is_active() or phase == "deploy":
		return
	r.target = tgt
	r.path.clear()

func order_halt(r: Regiment) -> void:
	if r == null:
		return
	r.target = null
	r.path.clear()

func _to_pas(v: Vector3) -> Vector2:
	return Terrain.to_pas(v.x, v.z)

func _unhandled_input(ev: InputEvent) -> void:
	if phase == "end":
		return
	if ev is InputEventMouseButton:
		_mouse_button(ev)
	elif ev is InputEventMouseMotion:
		_mouse_motion(ev)
	elif ev is InputEventScreenTouch:
		_touch(ev)
	elif ev is InputEventScreenDrag:
		_touch_drag(ev)
	elif ev is InputEventMagnifyGesture:
		cam.zoom(1.0 / ev.factor)
	elif ev is InputEventPanGesture:
		cam.pan_screen(-ev.delta * 8.0)

# --- souris
func _mouse_button(ev: InputEventMouseButton) -> void:
	match ev.button_index:
		MOUSE_BUTTON_WHEEL_UP:
			if ev.pressed: cam.zoom(0.88)
		MOUSE_BUTTON_WHEEL_DOWN:
			if ev.pressed: cam.zoom(1.0 / 0.88)
		MOUSE_BUTTON_RIGHT:
			rot_drag = ev.pressed
		MOUSE_BUTTON_MIDDLE:
			pan_drag = ev.pressed
		MOUSE_BUTTON_LEFT:
			if ev.pressed:
				_pointer_down(ev.position)
			else:
				_pointer_up(ev.position)

func _mouse_motion(ev: InputEventMouseMotion) -> void:
	if rot_drag:
		cam.rotate_by(-ev.relative.x * 0.006)
		cam.tilt_by(ev.relative.y * 0.004)
	elif pan_drag:
		cam.pan_screen(ev.relative)
	elif mouse_down:
		_pointer_move(ev.position, ev.relative)

# --- doigts et stylet
func _touch(ev: InputEventScreenTouch) -> void:
	if ev.pressed:
		touches[ev.index] = ev.position
		if touches.size() == 1:
			_pointer_down(ev.position)
		elif touches.size() == 2:
			# deux doigts : on abandonne le tracé en cours, place aux gestes caméra
			mouse_down = false
			stroke.clear()
			drawing_for = null
			_pinch_reset()
	else:
		var was := touches.size()
		touches.erase(ev.index)
		if was == 1:
			_pointer_up(ev.position)
		elif touches.size() == 1:
			_pinch_reset()

func _touch_drag(ev: InputEventScreenDrag) -> void:
	touches[ev.index] = ev.position
	if touches.size() == 1:
		_pointer_move(ev.position, ev.relative)
	elif touches.size() >= 2:
		var ks := touches.keys()
		var a: Vector2 = touches[ks[0]]
		var b: Vector2 = touches[ks[1]]
		var d := a.distance_to(b)
		var ang := (b - a).angle()
		var c := (a + b) * 0.5
		if pinch_d > 0.0:
			cam.zoom(pinch_d / maxf(d, 1.0))
			cam.rotate_by(angle_difference(pinch_a, ang))
			cam.pan_screen(c - pinch_c)
		pinch_d = d
		pinch_a = ang
		pinch_c = c

func _pinch_reset() -> void:
	pinch_d = 0.0
	var ks := touches.keys()
	if ks.size() >= 2:
		var a: Vector2 = touches[ks[0]]
		var b: Vector2 = touches[ks[1]]
		pinch_d = a.distance_to(b)
		pinch_a = (b - a).angle()
		pinch_c = (a + b) * 0.5

# --- logique commune d'un pointeur (clic gauche, un doigt, stylet)
func _pointer_down(sp: Vector2) -> void:
	mouse_down = true
	press_pos = sp
	dragging_cam = false
	stroke.clear()
	drawing_for = null
	press_ground = cam.ground_at(sp)
	press_reg = null
	if press_ground != null:
		var p := _to_pas(press_ground)
		press_reg = reg_at(p, 0)
		if press_reg != null and press_reg.is_active():
			drawing_for = press_reg
			stroke.append(press_reg.pos)

func _pointer_move(sp: Vector2, rel: Vector2) -> void:
	if drawing_for != null:
		var g = cam.ground_at(sp)
		if g != null:
			var p := _to_pas(g)
			if stroke.is_empty() or stroke[stroke.size() - 1].distance_to(p) > 5.0:
				stroke.append(p)
	elif sp.distance_to(press_pos) > 8.0 or dragging_cam:
		dragging_cam = true
		cam.pan_screen(rel)

func _pointer_up(sp: Vector2) -> void:
	if not mouse_down:
		return
	mouse_down = false
	var moved := sp.distance_to(press_pos) > 10.0
	if drawing_for != null and moved and stroke.size() >= 2:
		select(drawing_for)
		var pts := stroke.slice(1)
		# un tracé qui finit sur un ennemi = ordre d'attaque
		var tgt := reg_at(pts[pts.size() - 1], 1)
		if tgt != null and phase == "battle":
			order_path(drawing_for, pts)
			drawing_for.target = tgt
		else:
			order_path(drawing_for, pts)
	elif not moved and not dragging_cam:
		_tap(sp)
	stroke.clear()
	drawing_for = null
	dragging_cam = false

func _tap(sp: Vector2) -> void:
	var g = cam.ground_at(sp)
	if g == null:
		return
	var p := _to_pas(g)
	var mine := reg_at(p, 0)
	if mine != null and mine.is_active():
		select(mine if selected != mine else null)
		return
	var foe := reg_at(p, 1)
	if foe != null and selected != null:
		order_attack(selected, foe)
		return
	if selected != null:
		order_path(selected, PackedVector2Array([p]))

# ------------------------------------------------------------------ encre

func _draw_ink(tn: float) -> void:
	ink.clear_surfaces()
	var any := false
	ink.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	var ink_col := Color(0.12, 0.09, 0.07, 0.82)
	for r in regs:
		if r.side != 0 or not r.is_active():
			continue
		if not r.path.is_empty():
			var pts := PackedVector2Array([r.pos])
			pts.append_array(r.path)
			_ribbon(pts, 0.32, ink_col, true)
			any = true
		if r.target != null and r.target.alive > 0 and not r.foes.has(r.target):
			_ribbon(PackedVector2Array([r.pos, r.target.pos]), 0.22, Color(0.62, 0.1, 0.08, 0.55), true)
			any = true
	if stroke.size() >= 2:
		var c := Color(0.12, 0.09, 0.07, 0.95)
		var last: Vector2 = stroke[stroke.size() - 1]
		if phase == "battle" and reg_at(last, 1) != null:
			c = Color(0.62, 0.1, 0.08, 0.95)
		_ribbon(stroke, 0.42, c, true)
		any = true
	if not any:
		_tri(Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Color(0, 0, 0, 0))
	ink.surface_end()

func _tri(a: Vector3, b: Vector3, c: Vector3, col: Color) -> void:
	ink.surface_set_color(col); ink.surface_add_vertex(a)
	ink.surface_set_color(col); ink.surface_add_vertex(b)
	ink.surface_set_color(col); ink.surface_add_vertex(c)

func _ribbon(pts: PackedVector2Array, width: float, col: Color, arrow: bool) -> void:
	# ré-échantillonnage pour épouser le relief
	var dense := PackedVector2Array()
	for i in pts.size() - 1:
		var a := pts[i]
		var b := pts[i + 1]
		var steps := maxi(1, int(a.distance_to(b) / 10.0))
		for k in steps:
			dense.append(a.lerp(b, float(k) / steps))
	dense.append(pts[pts.size() - 1])
	if dense.size() < 2:
		return
	var w := width
	for i in dense.size() - 1:
		var a := dense[i]
		var b := dense[i + 1]
		var dirv := (b - a).normalized()
		var nrm := Vector2(-dirv.y, dirv.x) * w / S
		var a1 := terrain.world(a + nrm, 0.3); var a2 := terrain.world(a - nrm, 0.3)
		var b1 := terrain.world(b + nrm, 0.3); var b2 := terrain.world(b - nrm, 0.3)
		_tri(a1, b1, a2, col)
		_tri(a2, b1, b2, col)
	if arrow:
		var e := dense[dense.size() - 1]
		var pr := dense[maxi(0, dense.size() - 3)]
		var dv := (e - pr).normalized()
		if dv != Vector2.ZERO:
			var nv := Vector2(-dv.y, dv.x)
			var tip := terrain.world(e + dv * 7.0, 0.3)
			var l := terrain.world(e + nv * 4.5, 0.3)
			var rr := terrain.world(e - nv * 4.5, 0.3)
			_tri(l, tip, rr, col)
