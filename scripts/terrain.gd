class_name Terrain
extends Node3D
## Terrain de bataille : relief doux, sol peint, herbe, bosquets et rochers.
## Le champ jouable mesure 1600 × 1000 pas (320 × 200 m). Le terrain déborde autour pour cadrer la vue.

const S := 0.2                       # mètres par pas
const FIELD := Vector2(1600, 1000)   # en pas
const HALF := Vector2(160.0, 100.0)  # demi-champ en mètres
const EXT := Vector2(300.0, 220.0)   # demi-étendue du terrain modélisé

var noise := FastNoiseLite.new()
var hills := []   # [Vector2 centre (m), rayon, hauteur]
var quality := 1  # 0 = économie, 1 = élevé

func setup(seed_value: int, q: int) -> void:
	quality = q
	noise.seed = seed_value
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.frequency = 0.012
	noise.fractal_octaves = 3
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	# deux ou trois collines placées sur les flancs, loin des zones de déploiement
	for k in 3:
		var c := Vector2(rng.randf_range(-120, 120), rng.randf_range(-25, 25))
		hills.append([c, rng.randf_range(30, 50), rng.randf_range(5.0, 10.0)])
	_build_ground()
	_build_grass(rng)
	_build_trees(rng)
	_build_rocks(rng)

## Hauteur du sol (m) au point monde (x, z).
func height(x: float, z: float) -> float:
	var h := noise.get_noise_2d(x, z) * 1.6
	for hl in hills:
		var d: float = Vector2(x, z).distance_to(hl[0]) / hl[1]
		if d < 1.6:
			h += hl[2] * exp(-d * d * 1.6)
	# bord extérieur qui remonte un peu (cuvette de la table)
	var e := maxf(absf(x) - HALF.x - 20.0, absf(z) - HALF.y - 20.0)
	if e > 0.0:
		h += e * 0.07 + noise.get_noise_2d(x * 3.0, z * 3.0) * minf(e * 0.05, 3.0)
	return h

func height_pas(p: Vector2) -> float:
	return height((p.x - FIELD.x * 0.5) * S, (p.y - FIELD.y * 0.5) * S)

static func to_world2(p: Vector2) -> Vector2:
	return Vector2((p.x - FIELD.x * 0.5) * S, (p.y - FIELD.y * 0.5) * S)

static func to_pas(x: float, z: float) -> Vector2:
	return Vector2(x / S + FIELD.x * 0.5, z / S + FIELD.y * 0.5)

func world(p: Vector2, lift := 0.0) -> Vector3:
	var w := to_world2(p)
	return Vector3(w.x, height(w.x, w.y) + lift, w.y)

func normal_at(x: float, z: float) -> Vector3:
	var e := 0.8
	return Vector3(height(x - e, z) - height(x + e, z), 2.0 * e, height(x, z - e) - height(x, z + e)).normalized()

func _build_ground() -> void:
	var step := 2.0 if quality == 1 else 3.0
	var nx := int(EXT.x * 2.0 / step)
	var nz := int(EXT.y * 2.0 / step)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var hs := PackedFloat32Array()
	hs.resize((nx + 1) * (nz + 1))
	for j in nz + 1:
		for i in nx + 1:
			hs[j * (nx + 1) + i] = height(-EXT.x + i * step, -EXT.y + j * step)
	for j in nz + 1:
		for i in nx + 1:
			var x := -EXT.x + i * step
			var z := -EXT.y + j * step
			var hl := hs[j * (nx + 1) + maxi(i - 1, 0)]
			var hr := hs[j * (nx + 1) + mini(i + 1, nx)]
			var hd := hs[maxi(j - 1, 0) * (nx + 1) + i]
			var hu := hs[mini(j + 1, nz) * (nx + 1) + i]
			st.set_normal(Vector3(hl - hr, 2.0 * step, hd - hu).normalized())
			st.set_uv(Vector2(x, z) * 0.05)
			st.add_vertex(Vector3(x, hs[j * (nx + 1) + i], z))
	for j in nz:
		for i in nx:
			var a := j * (nx + 1) + i
			var b := a + 1
			var c := a + nx + 1
			var d := c + 1
			st.add_index(a); st.add_index(b); st.add_index(c)
			st.add_index(b); st.add_index(d); st.add_index(c)
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://shaders/terrain.gdshader")
	mat.set_shader_parameter("noise_big", _noise_tex(512, 0.008, 7))
	mat.set_shader_parameter("noise_small", _noise_tex(256, 0.05, 11))
	mat.set_shader_parameter("field_half", HALF)
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func _noise_tex(size: int, freq: float, s: int) -> NoiseTexture2D:
	var n := FastNoiseLite.new()
	n.seed = s
	n.frequency = freq
	n.fractal_octaves = 4
	var t := NoiseTexture2D.new()
	t.width = size
	t.height = size
	t.seamless = true
	t.noise = n
	t.generate_mipmaps = true
	return t

func _build_grass(rng: RandomNumberGenerator) -> void:
	var count := 42000 if quality == 1 else 9000
	if OS.has_feature("mobile"):
		count = mini(count, 14000)
	var quad := QuadMesh.new()
	quad.size = Vector2(0.55, 0.32)
	quad.center_offset = Vector3(0, 0.15, 0)
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://shaders/grass.gdshader")
	quad.material = mat
	# deux plans croisés
	var mesh := ArrayMesh.new()
	var arr := quad.get_mesh_arrays()
	for k in 2:
		var a := arr.duplicate(true)
		var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		var nrm: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
		var b := Basis(Vector3.UP, PI * 0.5 * k + 0.4)
		for q in v.size():
			v[q] = b * v[q]
			nrm[q] = b * nrm[q]
		a[Mesh.ARRAY_VERTEX] = v
		a[Mesh.ARRAY_NORMAL] = nrm
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
		mesh.surface_set_material(k, mat)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = mesh
	mm.instance_count = count
	var placed := 0
	var tries := 0
	while placed < count and tries < count * 4:
		tries += 1
		var x := rng.randf_range(-EXT.x + 10, EXT.x - 10)
		var z := rng.randf_range(-EXT.y + 10, EXT.y - 10)
		# touffes regroupées : densité modulée par le bruit
		if noise.get_noise_2d(x * 2.3, z * 2.3) < -0.15 + rng.randf() * 0.3:
			continue
		var s := rng.randf_range(0.7, 1.5)
		var t := Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.8, 1.3), s)), Vector3(x, height(x, z) - 0.03, z))
		mm.set_instance_transform(placed, t)
		mm.set_instance_color(placed, Color(rng.randf(), 0, 0))
		placed += 1
	mm.visible_instance_count = placed
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.visibility_range_end = 140.0 if quality == 1 else 70.0
	mmi.visibility_range_end_margin = 20.0
	mmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	add_child(mmi)

func _tree_meshes() -> Array:
	var out := []
	# pin : tronc + trois cônes
	var pine := ArrayMesh.new()
	var trunk_mat := StandardMaterial3D.new()
	trunk_mat.albedo_color = Color("#5b4530")
	trunk_mat.roughness = 0.9
	var leaf_mat := StandardMaterial3D.new()
	leaf_mat.albedo_color = Color("#3c5a32")
	leaf_mat.roughness = 0.85
	var trunk := CylinderMesh.new()
	trunk.top_radius = 0.18; trunk.bottom_radius = 0.3; trunk.height = 2.4; trunk.radial_segments = 6
	_append(pine, trunk, Transform3D(Basis(), Vector3(0, 1.2, 0)), trunk_mat)
	for k in 3:
		var cone := CylinderMesh.new()
		cone.top_radius = 0.0; cone.bottom_radius = 2.2 - k * 0.55; cone.height = 3.0 - k * 0.4; cone.radial_segments = 7
		_append(pine, cone, Transform3D(Basis(), Vector3(0, 3.2 + k * 1.55, 0)), leaf_mat)
	out.append(pine)
	# feuillu : tronc + houppier facetté
	var oak := ArrayMesh.new()
	var leaf2 := StandardMaterial3D.new()
	leaf2.albedo_color = Color("#56703a")
	leaf2.roughness = 0.85
	_append(oak, trunk, Transform3D(Basis(), Vector3(0, 1.2, 0)), trunk_mat)
	for k in 3:
		var blob := SphereMesh.new()
		blob.radius = 1.9 - k * 0.25; blob.height = 3.2 - k * 0.4; blob.radial_segments = 7; blob.rings = 4
		var off: Vector3 = [Vector3(0, 3.6, 0), Vector3(0.9, 3.1, 0.4), Vector3(-0.7, 3.3, -0.6)][k]
		_append(oak, blob, Transform3D(Basis(), off), leaf2)
	out.append(oak)
	return out

func _append(target: ArrayMesh, src: PrimitiveMesh, xf: Transform3D, mat: Material) -> void:
	var a := src.get_mesh_arrays()
	var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var n: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
	for i in v.size():
		v[i] = xf * v[i]
		n[i] = xf.basis * n[i]
	a[Mesh.ARRAY_VERTEX] = v
	a[Mesh.ARRAY_NORMAL] = n
	a[Mesh.ARRAY_TANGENT] = null
	target.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	target.surface_set_material(target.get_surface_count() - 1, mat)

## Décors 3D (Tripo) : chaque fichier est une variante ; hauteur 1, base au sol.
const DECOR := {
	"chene": ["res://decor/decor-chene-1.glb", "res://decor/decor-chene-2.glb", "res://decor/decor-chene-3.glb"],
	"sapin": ["res://decor/decor-sapin-1.glb", "res://decor/decor-sapin-2.glb"],
	"rochers": ["res://decor/decor-rochers-1.glb", "res://decor/decor-rochers-2.glb"],
	"buisson": ["res://decor/decor-buisson-1.glb", "res://decor/decor-buisson-2.glb"],
	"muret": ["res://decor/decor-muret-1.glb"],
}

## Correction de teinte par essence : les textures Tripo sortent trop claires (chênes)
## ou cyan (sapins) sous la lumière chaude du champ de bataille.
const DECOR_TINT := {
	"chene": Color(0.62, 0.74, 0.52),
	"sapin": Color(0.55, 0.62, 0.34),
	"rochers": Color(0.92, 0.88, 0.76),
	"buisson": Color(0.85, 0.9, 0.8),
	"muret": Color(0.9, 0.88, 0.82),
}

func _decor_meshes(kind: String) -> Array:
	var out := []
	for path in DECOR[kind]:
		if not ResourceLoader.exists(path):
			continue
		var sc: Node = load(path).instantiate()
		var mi: MeshInstance3D = sc.find_child("*", true, false) as MeshInstance3D
		if mi == null:
			for c in sc.find_children("*", "MeshInstance3D", true, false):
				mi = c
				break
		if mi != null and mi.mesh != null:
			var m: Mesh = mi.mesh.duplicate()
			for si in m.get_surface_count():
				var src := m.surface_get_material(si)
				if src == null:
					src = mi.get_active_material(si)
				if src is StandardMaterial3D:
					var mat: StandardMaterial3D = src.duplicate()
					mat.albedo_color = mat.albedo_color * DECOR_TINT.get(kind, Color.WHITE)
					mat.roughness = maxf(mat.roughness, 0.85)
					mat.metallic = 0.0
					m.surface_set_material(si, mat)
			out.append(m)
		sc.free()
	return out

## Une MultiMesh par variante. items : [indice de variante, Transform3D]
func _scatter(meshes: Array, items: Array, shadows := true, vis_end := 0.0) -> void:
	var per := []
	for m in meshes:
		per.append([])
	for it in items:
		per[it[0]].append(it[1])
	for m in meshes.size():
		if per[m].is_empty():
			continue
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = meshes[m]
		mm.instance_count = per[m].size()
		for i in per[m].size():
			mm.set_instance_transform(i, per[m][i])
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		if not shadows:
			mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if vis_end > 0.0:
			mmi.visibility_range_end = vis_end
			mmi.visibility_range_end_margin = 15.0
			mmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
		add_child(mmi)

func _ground_xf(p: Vector2, yaw: float, sc: Vector3, sink: float) -> Transform3D:
	# légèrement penché selon la pente pour ne pas flotter sur les flancs
	var n := normal_at(p.x, p.y)
	var up := Vector3.UP.lerp(n, 0.5).normalized()
	var b := Basis(Vector3.UP, yaw)
	var tilt := Basis(Quaternion(Vector3.UP, up))
	return Transform3D((tilt * b).scaled(sc), Vector3(p.x, height(p.x, p.y) - sink, p.y))

func _build_trees(rng: RandomNumberGenerator) -> void:
	var oaks := _decor_meshes("chene")
	var firs := _decor_meshes("sapin")
	var old_meshes := _tree_meshes() if (oaks.is_empty() or firs.is_empty()) else []
	var spots := []
	# bosquets en bordure et sur les flancs, jamais dans les zones de déploiement
	var groves := []
	for k in 16:
		var side := rng.randi() % 4
		var c := Vector2.ZERO
		match side:
			0: c = Vector2(rng.randf_range(-EXT.x + 20, EXT.x - 20), rng.randf_range(-EXT.y + 15, -HALF.y - 6))
			1: c = Vector2(rng.randf_range(-EXT.x + 20, EXT.x - 20), rng.randf_range(HALF.y + 6, EXT.y - 15))
			2: c = Vector2(rng.randf_range(-EXT.x + 15, -HALF.x - 4), rng.randf_range(-EXT.y + 20, EXT.y - 20))
			3: c = Vector2(rng.randf_range(HALF.x + 4, EXT.x - 15), rng.randf_range(-EXT.y + 20, EXT.y - 20))
		# chaque bosquet a son essence dominante (feuillus en plaine, résineux sur les bords)
		groves.append([c, rng.randf_range(12, 30), rng.randf_range(0.2, 0.85)])
	# deux petits bois sur le champ, au centre-gauche et au centre-droit
	groves.append([Vector2(rng.randf_range(-140, -95), rng.randf_range(-20, 20)), 11.0, 0.8])
	groves.append([Vector2(rng.randf_range(95, 140), rng.randf_range(-20, 20)), 9.0, 0.8])
	var per := 22 if quality == 1 else 12
	if OS.has_feature("mobile"):
		per = mini(per, 16)
	var items_oak := []
	var items_fir := []
	var bush_spots := []
	for g in groves:
		for k in per:
			var a := rng.randf() * TAU
			var r: float = sqrt(rng.randf()) * g[1]
			var p: Vector2 = g[0] + Vector2(cos(a), sin(a)) * r
			var yaw := rng.randf() * TAU
			if rng.randf() < g[2]:
				var h := rng.randf_range(5.5, 8.5)
				items_oak.append([rng.randi() % maxi(oaks.size(), 1), _ground_xf(p, yaw, Vector3(h, h * rng.randf_range(0.9, 1.1), h), 0.08 * h)])
			else:
				var h := rng.randf_range(7.5, 12.0)
				items_fir.append([rng.randi() % maxi(firs.size(), 1), _ground_xf(p, yaw, Vector3(h, h, h), 0.05 * h)])
		# lisière : buissons autour du bosquet
		for k in int(per * 0.4):
			var a := rng.randf() * TAU
			bush_spots.append(g[0] + Vector2(cos(a), sin(a)) * g[1] * rng.randf_range(0.85, 1.2))
	if old_meshes.is_empty():
		_scatter(oaks, items_oak)
		_scatter(firs, items_fir)
	else:
		_scatter([old_meshes[1]], items_oak.map(func(it): return [0, it[1].scaled_local(Vector3.ONE / 7.0)]))
		_scatter([old_meshes[0]], items_fir.map(func(it): return [0, it[1].scaled_local(Vector3.ONE / 9.0)]))
	_build_bushes(rng, bush_spots)
	_build_walls(rng)

func _build_bushes(rng: RandomNumberGenerator, spots: Array) -> void:
	var bushes := _decor_meshes("buisson")
	if bushes.is_empty():
		return
	# quelques buissons isolés sur les flancs du champ, hors des couloirs de déploiement
	for k in 40:
		var x := rng.randf_range(-EXT.x + 15, EXT.x - 15)
		var z := rng.randf_range(-EXT.y + 15, EXT.y - 15)
		if absf(z) < HALF.y + 4 and absf(x) < HALF.x - 20 and absf(z) > 30:
			z = signf(z) * rng.randf_range(HALF.y + 6, EXT.y - 15)
		spots.append(Vector2(x, z))
	var items := []
	for p in spots:
		var w := rng.randf_range(2.2, 4.0)
		items.append([rng.randi() % bushes.size(), _ground_xf(p, rng.randf() * TAU, Vector3(w, w * rng.randf_range(0.8, 1.3), w * rng.randf_range(0.8, 1.1)), 0.04 * w)])
	_scatter(bushes, items, false, 160.0 if quality == 1 else 90.0)

## Murets et clôtures en ligne, hors du champ jouable (les troupes ne s'y heurtent pas).
func _build_walls(rng: RandomNumberGenerator) -> void:
	var walls := _decor_meshes("muret")
	if walls.is_empty():
		return
	var items := []
	for k in 7:
		var c := Vector2.ZERO
		if rng.randf() < 0.5:
			c = Vector2(rng.randf_range(-EXT.x + 40, EXT.x - 40), signf(rng.randf() - 0.5) * rng.randf_range(HALF.y + 12, EXT.y - 30))
		else:
			c = Vector2(signf(rng.randf() - 0.5) * rng.randf_range(HALF.x + 10, EXT.x - 30), rng.randf_range(-EXT.y + 40, EXT.y - 40))
		var dir := rng.randf() * TAU
		var seg := rng.randi_range(2, 5)
		var L := 9.0
		for s in seg:
			# la ligne serpente un peu d'un segment à l'autre
			dir += rng.randf_range(-0.25, 0.25)
			var p := c + Vector2(cos(dir), sin(dir)) * L * (s - seg * 0.5)
			var xf := _ground_xf(p, -dir + rng.randf_range(-0.05, 0.05), Vector3(L * 1.04, 6.0, 5.0), 0.15)
			if rng.randf() < 0.5:
				xf.basis = xf.basis * Basis(Vector3.UP, PI)
			items.append([0, xf])
	_scatter(walls, items)

func _build_rocks(rng: RandomNumberGenerator) -> void:
	var rocks := _decor_meshes("rochers")
	var n := 70
	var items := []
	for i in n:
		var x := rng.randf_range(-EXT.x + 15, EXT.x - 15)
		var z := rng.randf_range(-EXT.y + 15, EXT.y - 15)
		if absf(z) > 40 and absf(z) < HALF.y + 4 and absf(x) < HALF.x:
			z = signf(z) * rng.randf_range(HALF.y + 6, EXT.y - 15)
		var s := rng.randf_range(1.0, 3.6)
		items.append([0 if rocks.is_empty() else rng.randi() % rocks.size(), _ground_xf(Vector2(x, z), rng.randf() * TAU, Vector3(s * rng.randf_range(0.9, 1.3), s * rng.randf_range(0.7, 1.05), s), 0.06 * s)])
	if not rocks.is_empty():
		_scatter(rocks, items)
		return
	var rock := SphereMesh.new()
	rock.radial_segments = 6
	rock.rings = 3
	rock.radius = 0.5
	rock.height = 0.65
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#8a8276")
	mat.roughness = 1.0
	rock.material = mat
	_scatter([rock], items)
