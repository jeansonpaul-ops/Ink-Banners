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

func _build_trees(rng: RandomNumberGenerator) -> void:
	var meshes := _tree_meshes()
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
		groves.append([c, rng.randf_range(12, 30)])
	# deux petits bois sur le champ, au centre-gauche et au centre-droit
	groves.append([Vector2(rng.randf_range(-140, -95), rng.randf_range(-20, 20)), 11.0])
	groves.append([Vector2(rng.randf_range(95, 140), rng.randf_range(-20, 20)), 9.0])
	var per := 22 if quality == 1 else 12
	for g in groves:
		for k in per:
			var a := rng.randf() * TAU
			var r: float = sqrt(rng.randf()) * g[1]
			var p: Vector2 = g[0] + Vector2(cos(a), sin(a)) * r
			spots.append(p)
	var buckets := [[], []]
	for p in spots:
		buckets[0 if rng.randf() < 0.55 else 1].append(p)
	for m in 2:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = meshes[m]
		mm.instance_count = buckets[m].size()
		for i in buckets[m].size():
			var p: Vector2 = buckets[m][i]
			var s := rng.randf_range(0.8, 1.35)
			mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.9, 1.25), s)), Vector3(p.x, height(p.x, p.y) - 0.2, p.y)))
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		add_child(mmi)

func _build_rocks(rng: RandomNumberGenerator) -> void:
	var rock := SphereMesh.new()
	rock.radial_segments = 6
	rock.rings = 3
	rock.radius = 1.0
	rock.height = 1.3
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#8a8276")
	mat.roughness = 1.0
	rock.material = mat
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = rock
	var n := 70
	mm.instance_count = n
	for i in n:
		var x := rng.randf_range(-EXT.x + 15, EXT.x - 15)
		var z := rng.randf_range(-EXT.y + 15, EXT.y - 15)
		if absf(z) > 40 and absf(z) < HALF.y + 4 and absf(x) < HALF.x:
			z = signf(z) * rng.randf_range(HALF.y + 6, EXT.y - 15)
		var s := rng.randf_range(0.3, 1.4)
		var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s * rng.randf_range(0.8, 1.6), s * 0.7, s))
		mm.set_instance_transform(i, Transform3D(b, Vector3(x, height(x, z) - 0.1 * s, z)))
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	add_child(mmi)
