extends SceneTree
## Convertit les figurines allégées (.bin du jeu web) en maillages Godot (.res).
## Lancement : godot --headless --path . --script res://tools/build_figs.gd
## Repère de sortie : avant = -Z, haut = +Y, pieds à y = 0, hauteur = 1.
## Couleurs par sommet en linéaire ; alpha = 0 pour la zone « couleur d'équipe ».

const SRC := "res://assets/figs_src/"
const DST := "res://figs/"

func _init() -> void:
	var man: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(SRC + "figs.json"))
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(DST))
	var n := 0
	for key in man.keys():
		var info: Dictionary = man[key]
		_convert(key, info)
		_convert(key + "-lo", info["lo"])
		n += 2
	print("figurines converties : ", n)
	quit()

func _convert(name: String, info: Dictionary) -> void:
	var v: int = int(info["v"])
	var ni: int = int(info["i"])
	var buf := FileAccess.get_file_as_bytes(SRC + name + ".bin")
	var off := 0
	var pos := PackedVector3Array(); pos.resize(v)
	var nor := PackedVector3Array(); nor.resize(v)
	var col := PackedColorArray(); col.resize(v)
	for k in v:
		var x := buf.decode_float(off + k * 12)
		var y := buf.decode_float(off + k * 12 + 4)
		var z := buf.decode_float(off + k * 12 + 8)
		pos[k] = Vector3(z, y, -x)  # avant +X (web) -> -Z (Godot)
	off += v * 12
	for k in v:
		var nx := buf.decode_s8(off + k * 3) / 127.0
		var ny := buf.decode_s8(off + k * 3 + 1) / 127.0
		var nz := buf.decode_s8(off + k * 3 + 2) / 127.0
		nor[k] = Vector3(nz, ny, -nx).normalized()
	off += v * 3
	off += (4 - off % 4) % 4
	var idx := PackedInt32Array(); idx.resize(ni)
	for k in ni / 3:
		# inversion du sens des triangles (convention Godot)
		idx[k * 3] = buf.decode_u16(off + (k * 3) * 2)
		idx[k * 3 + 1] = buf.decode_u16(off + (k * 3 + 2) * 2)
		idx[k * 3 + 2] = buf.decode_u16(off + (k * 3 + 1) * 2)
	off += ni * 2
	off += (4 - off % 4) % 4
	var team_off := off + v * 3
	for k in v:
		var c := Color8(buf[off + k * 3], buf[off + k * 3 + 1], buf[off + k * 3 + 2]).srgb_to_linear()
		c.a = 0.0 if buf[team_off + k] == 1 else 1.0
		col[k] = c
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = pos
	arr[Mesh.ARRAY_NORMAL] = nor
	arr[Mesh.ARRAY_COLOR] = col
	arr[Mesh.ARRAY_INDEX] = idx
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	mesh.resource_name = name
	var err := ResourceSaver.save(mesh, DST + name + ".res", ResourceSaver.FLAG_COMPRESS)
	if err != OK:
		push_error("échec %s : %d" % [name, err])
