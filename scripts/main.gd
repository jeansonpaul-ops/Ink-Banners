extends Node
## Écran d'accueil (choix des armées, graphismes), HUD de bataille et écran de fin.

var battle: Battle
var ui: CanvasLayer
var menu: Control
var hud: Control
var end_panel: Control
var player_fac := "japon"
var enemy_fac := "rome"
var quality := 1
var fac_buttons := [[], []]
var cards := {}
var clock_lbl: Label
var phase_lbl: Label
var bar_me: ProgressBar
var bar_foe: ProgressBar
var go_btn: Button
var speed_btn: Button
var hint: PanelContainer
var sel_panel: PanelContainer
var sel_name: Label
var sel_info: Label

func _ready() -> void:
	var mobile := OS.has_feature("mobile")
	quality = 0 if mobile and OS.get_name() == "Android" else 1
	ui = CanvasLayer.new()
	ui.layer = 10
	add_child(ui)
	var args := OS.get_cmdline_user_args()
	if args.has("--shots"):
		_autotest()
		return
	_show_menu()

# ------------------------------------------------------------------ menu

func _show_menu() -> void:
	if battle != null:
		battle.queue_free()
		battle = null
	for c in ui.get_children():
		c.queue_free()
	menu = Control.new()
	menu.theme = UIKit.theme()
	menu.set_anchors_preset(Control.PRESET_FULL_RECT)
	ui.add_child(menu)
	var bg := TextureRect.new()
	bg.texture = load("res://assets/brand/ib-fond-scriptorium.webp")
	bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	menu.add_child(bg)
	var veil := ColorRect.new()
	veil.color = Color(0.08, 0.05, 0.04, 0.45)
	veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	menu.add_child(veil)
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	menu.add_child(center)
	var col := VBoxContainer.new()
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 14)
	center.add_child(col)
	var logo := UIKit.tex("res://assets/brand/ib-logo-detoure.webp", Vector2(520, 250))
	col.add_child(logo)
	var panel := PanelContainer.new()
	col.add_child(panel)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	panel.add_child(v)
	for s in 2:
		var title := UIKit.label("Ton armée" if s == 0 else "L'adversaire", "Title", 20)
		title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		v.add_child(title)
		var row := HBoxContainer.new()
		row.alignment = BoxContainer.ALIGNMENT_CENTER
		row.add_theme_constant_override("separation", 8)
		v.add_child(row)
		fac_buttons[s] = []
		for f in GameData.FACTION_IDS:
			var b := Button.new()
			b.theme_type_variation = "ParchButton"
			b.toggle_mode = true
			b.custom_minimum_size = Vector2(108, 132)
			b.icon = load("res://assets/ui/f/%s.webp" % f)
			b.expand_icon = true
			b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
			b.vertical_icon_alignment = VERTICAL_ALIGNMENT_TOP
			b.text = GameData.faction_name(f)
			b.add_theme_font_size_override("font_size", 14)
			b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			b.button_pressed = f == (player_fac if s == 0 else enemy_fac)
			b.pressed.connect(_pick_fac.bind(s, f))
			row.add_child(b)
			fac_buttons[s].append(b)
	var opts := HBoxContainer.new()
	opts.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(opts)
	opts.add_child(UIKit.label("Graphismes :", "", 19))
	var q := OptionButton.new()
	q.theme_type_variation = "ParchButton"
	q.add_item("Économie", 0)
	q.add_item("Élevés", 1)
	q.select(quality)
	q.item_selected.connect(func(i): quality = i)
	opts.add_child(q)
	var go := Button.new()
	go.text = "À la bataille"
	go.custom_minimum_size = Vector2(320, 56)
	go.add_theme_font_size_override("font_size", 22)
	go.pressed.connect(_start)
	var gc := CenterContainer.new()
	gc.add_child(go)
	col.add_child(gc)

func _pick_fac(s: int, f: String) -> void:
	if s == 0:
		player_fac = f
	else:
		enemy_fac = f
	for b in fac_buttons[s]:
		b.button_pressed = b.text == GameData.faction_name(f)

func _start() -> void:
	for c in ui.get_children():
		c.queue_free()
	battle = Battle.new()
	add_child(battle)
	battle.setup(player_fac, enemy_fac, quality)
	battle.phase_changed.connect(_on_phase)
	battle.finished.connect(_on_finished)
	battle.selection_changed.connect(_on_select)
	_build_hud()

# ------------------------------------------------------------------ HUD

func _build_hud() -> void:
	hud = Control.new()
	hud.theme = UIKit.theme()
	hud.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(hud)
	# barre du haut
	var top := PanelContainer.new()
	top.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top.offset_left = 10; top.offset_right = -10; top.offset_top = 8
	hud.add_child(top)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 14)
	top.add_child(h)
	var menu_b := Button.new()
	menu_b.theme_type_variation = "ParchButton"
	menu_b.text = "☰ Menu"
	menu_b.pressed.connect(_show_menu)
	h.add_child(menu_b)
	var tb := VBoxContainer.new()
	tb.add_theme_constant_override("separation", 0)
	clock_lbl = UIKit.label("Bataille 00:00", "Title", 20)
	phase_lbl = UIKit.label("Déploiement — place tes troupes", "Small", 15)
	tb.add_child(clock_lbl); tb.add_child(phase_lbl)
	h.add_child(tb)
	var sp1 := Control.new(); sp1.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(sp1)
	h.add_child(UIKit.tex("res://assets/ui/f/%s.webp" % player_fac, Vector2(36, 44)))
	var names := VBoxContainer.new()
	names.add_theme_constant_override("separation", 2)
	var nl := HBoxContainer.new()
	var a := UIKit.label(GameData.faction_name(player_fac), "", 17)
	var b := UIKit.label(GameData.faction_name(enemy_fac), "", 17)
	var mid := Control.new(); mid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	nl.add_child(a); nl.add_child(mid); nl.add_child(b)
	names.add_child(nl)
	var bars := HBoxContainer.new()
	bars.add_theme_constant_override("separation", 3)
	bar_me = _bar(GameData.SIDE_COLORS[0], 170)
	bar_foe = _bar(GameData.SIDE_COLORS[1], 170)
	bar_foe.fill_mode = ProgressBar.FILL_END_TO_BEGIN
	bars.add_child(bar_me); bars.add_child(bar_foe)
	names.add_child(bars)
	h.add_child(names)
	h.add_child(UIKit.tex("res://assets/ui/f/%s.webp" % enemy_fac, Vector2(36, 44)))
	var sp2 := Control.new(); sp2.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(sp2)
	speed_btn = Button.new()
	speed_btn.theme_type_variation = "ParchButton"
	speed_btn.text = "Vitesse ×1"
	speed_btn.pressed.connect(_toggle_speed)
	h.add_child(speed_btn)
	go_btn = Button.new()
	go_btn.text = "Commencer la bataille"
	go_btn.pressed.connect(func(): battle.start_battle())
	h.add_child(go_btn)
	# consigne de déploiement
	hint = PanelContainer.new()
	hint.set_anchors_preset(Control.PRESET_CENTER_TOP)
	hint.offset_top = 92
	hint.grow_horizontal = Control.GROW_DIRECTION_BOTH
	hud.add_child(hint)
	var hv := VBoxContainer.new()
	hint.add_child(hv)
	for line in ["Déploiement : trace un chemin depuis un régiment pour le placer, puis touche « Commencer la bataille ».",
			"Stylet / clic gauche : tracer un ordre · Toucher un ennemi : attaquer · Glisser sur le sol : déplacer la vue",
			"Deux doigts : zoom et rotation · Souris : molette = zoom, clic droit = rotation, ZQSD = déplacer"]:
		var first := hv.get_child_count() == 0
		var l := UIKit.label(line, "" if first else "Small", 18 if first else 16)
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		hv.add_child(l)
	# fiche du régiment sélectionné
	sel_panel = PanelContainer.new()
	sel_panel.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	sel_panel.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	sel_panel.grow_vertical = Control.GROW_DIRECTION_BEGIN
	sel_panel.offset_right = -12; sel_panel.offset_bottom = -132
	sel_panel.visible = false
	hud.add_child(sel_panel)
	var sv := VBoxContainer.new()
	sel_panel.add_child(sv)
	sel_name = UIKit.label("", "Title", 19)
	sel_info = UIKit.label("", "Small", 15)
	sel_info.custom_minimum_size = Vector2(300, 0)
	sel_info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sv.add_child(sel_name); sv.add_child(sel_info)
	var halt := Button.new()
	halt.text = "Tenir la position"
	halt.icon = load("res://assets/ui/i/tenir_position.webp")
	halt.expand_icon = false
	halt.add_theme_constant_override("icon_max_width", 26)
	halt.pressed.connect(func(): battle.order_halt(battle.selected))
	sv.add_child(halt)
	# cartes des régiments
	var bottom := PanelContainer.new()
	bottom.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	bottom.offset_left = 10; bottom.offset_right = -10; bottom.offset_bottom = -8
	bottom.grow_vertical = Control.GROW_DIRECTION_BEGIN
	hud.add_child(bottom)
	var scroll := ScrollContainer.new()
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.custom_minimum_size = Vector2(0, 96)
	bottom.add_child(scroll)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	scroll.add_child(row)
	cards.clear()
	for r in battle.regs:
		if r.side != 0:
			continue
		row.add_child(_card(r))

func _bar(c: Color, w: float) -> ProgressBar:
	var p := ProgressBar.new()
	p.custom_minimum_size = Vector2(w, 10)
	p.show_percentage = false
	p.max_value = 1.0
	p.value = 1.0
	p.add_theme_stylebox_override("fill", UIKit.bar_fill(c))
	return p

func _card(r: Regiment) -> Control:
	var b := Button.new()
	b.theme_type_variation = "ParchButton"
	b.custom_minimum_size = Vector2(210, 88)
	b.toggle_mode = true
	b.pressed.connect(func():
		battle.select(r)
		battle.cam.focus(battle.terrain.world(r.pos)))
	var h := HBoxContainer.new()
	h.set_anchors_preset(Control.PRESET_FULL_RECT)
	h.offset_left = 8; h.offset_right = -8; h.offset_top = 6; h.offset_bottom = -6
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(h)
	var badge := GameData.badge_path(r.fac, r.t, 0)
	if badge != "":
		h.add_child(UIKit.tex(badge, Vector2(58, 58)))
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 2)
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.add_child(v)
	var name := UIKit.label(r.label, "", 18)
	name.clip_text = true
	v.add_child(name)
	var info := UIKit.label("", "Small", 14)
	v.add_child(info)
	var hpb := _bar(Color("#2a4a8a"), 120)
	var mob := _bar(Color("#c9a25e"), 120)
	mob.custom_minimum_size.y = 6
	v.add_child(hpb); v.add_child(mob)
	cards[r] = [b, info, hpb, mob]
	return b

func _toggle_speed() -> void:
	battle.time_scale = 2.0 if battle.time_scale < 1.5 else 1.0
	speed_btn.text = "Vitesse ×%d" % int(battle.time_scale)

func _process(_dt: float) -> void:
	if battle == null or hud == null or not is_instance_valid(hud):
		return
	var s := int(battle.clock)
	clock_lbl.text = "Bataille %02d:%02d" % [s / 60, s % 60]
	var m0 := 0.0
	var m1 := 0.0
	for r in battle.regs:
		if r.side == 0: m0 += r.hpmax
		else: m1 += r.hpmax
	bar_me.value = battle.strength(0) / maxf(m0, 1.0)
	bar_foe.value = battle.strength(1) / maxf(m1, 1.0)
	for r in cards:
		var c: Array = cards[r]
		var state_txt := {"idle": "Prêts", "move": "En marche", "melee": "Au combat", "shoot": "Tir", "rout": "En déroute", "gone": "Perdus"}
		var txt: String = "%d h. · %s" % [r.alive, state_txt.get(r.state, "")]
		if r.is_ranged():
			txt += " · %d tirs" % r.ammo
		c[1].text = txt
		c[2].value = r.hp / r.hpmax
		c[3].value = clampf(r.morale / 100.0, 0.0, 1.0)
		c[0].button_pressed = r.selected
		c[0].modulate = Color(1, 1, 1, 0.45) if not r.is_active() else Color.WHITE
	if battle.selected != null:
		var r: Regiment = battle.selected
		sel_name.text = r.label
		sel_info.text = "%s\nPV %d / %d · Moral %d · %d hommes" % [r.st.get("d", ""), int(r.hp), int(r.hpmax), int(r.morale), r.alive]

func _on_phase(p: String) -> void:
	if p == "battle":
		phase_lbl.text = "Combat — trace tes ordres"
		go_btn.visible = false
		hint.visible = false

func _on_select(r: Regiment) -> void:
	sel_panel.visible = r != null

func _on_finished(won: bool) -> void:
	end_panel = PanelContainer.new()
	end_panel.theme = UIKit.theme()
	end_panel.set_anchors_preset(Control.PRESET_CENTER)
	end_panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	end_panel.grow_vertical = Control.GROW_DIRECTION_BOTH
	ui.add_child(end_panel)
	var v := VBoxContainer.new()
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 12)
	end_panel.add_child(v)
	var seal := UIKit.tex("res://assets/ui/i/%s.webp" % ("victoire" if won else "defaite"), Vector2(120, 120))
	v.add_child(seal)
	var t := UIKit.label("Victoire" if won else "Défaite", "Title", 34)
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(t)
	var s := int(battle.clock)
	var lost := 0
	var killed := 0
	for r in battle.regs:
		if r.side == 0: lost += r.n - r.alive
		else: killed += r.n - r.alive
	var info := UIKit.label("Durée %02d:%02d · Pertes %d · Ennemis tombés %d" % [s / 60, s % 60, lost, killed], "", 19)
	info.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(info)
	var h := HBoxContainer.new()
	h.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(h)
	var again := Button.new()
	again.text = "Rejouer"
	again.pressed.connect(func():
		battle.queue_free(); battle = null
		_start())
	var back := Button.new()
	back.theme_type_variation = "ParchButton"
	back.text = "Changer d'armées"
	back.pressed.connect(_show_menu)
	h.add_child(again); h.add_child(back)

# ------------------------------------------------------------------ test automatique (captures)

func _send(ev: InputEvent) -> void:
	Input.parse_input_event(ev)
	await get_tree().process_frame

func _drag(points: Array, touch: bool) -> void:
	var prev: Vector2 = points[0]
	if touch:
		var t := InputEventScreenTouch.new(); t.index = 0; t.pressed = true; t.position = prev
		await _send(t)
	else:
		var b := InputEventMouseButton.new(); b.button_index = MOUSE_BUTTON_LEFT; b.pressed = true; b.position = prev
		await _send(b)
	for p in points.slice(1):
		if touch:
			var d := InputEventScreenDrag.new(); d.index = 0; d.position = p; d.relative = p - prev
			await _send(d)
		else:
			var m := InputEventMouseMotion.new(); m.position = p; m.relative = p - prev; m.button_mask = MOUSE_BUTTON_MASK_LEFT
			await _send(m)
		prev = p
	if touch:
		var t2 := InputEventScreenTouch.new(); t2.index = 0; t2.pressed = false; t2.position = prev
		await _send(t2)
	else:
		var b2 := InputEventMouseButton.new(); b2.button_index = MOUSE_BUTTON_LEFT; b2.pressed = false; b2.position = prev
		await _send(b2)

func _input_test(out: String) -> void:
	var cam := battle.cam.cam
	var r: Regiment = battle.regs[2]       # samouraïs
	var before := r.pos
	var a := cam.unproject_position(battle.terrain.world(r.pos))
	await _drag([a, a + Vector2(30, -10), a + Vector2(80, -20), a + Vector2(140, -30)], false)
	print("TEST déploiement souris : avant=%s après=%s déplacé=%s" % [before, r.pos, before.distance_to(r.pos) > 20.0])
	battle.start_battle()
	var r2: Regiment = battle.regs[1]      # lanciers
	var b := cam.unproject_position(battle.terrain.world(r2.pos))
	await _drag([b, b + Vector2(0, -40), b + Vector2(-60, -90), b + Vector2(-120, -140)], true)
	print("TEST ordre au doigt : chemin de %d points, état=%s" % [r2.path.size(), r2.state])
	await _shot(out + "/input_path.png")
	var foe: Regiment = battle.regs[10]
	print("TEST sélection après tracé=%s" % (battle.selected == r2))
	var e := cam.unproject_position(battle.terrain.world(foe.pos))
	await _drag([e], false)   # toucher un ennemi = attaque
	print("TEST toucher un ennemi -> cible=%s" % (r2.target == foe))
	var d0 := battle.cam.dist
	var z := InputEventMouseButton.new(); z.button_index = MOUSE_BUTTON_WHEEL_UP; z.pressed = true; z.position = Vector2(800, 500)
	await _send(z)
	print("TEST molette : distance %.0f -> %.0f" % [d0, battle.cam.dist])
	var t0 := InputEventScreenTouch.new(); t0.index = 0; t0.pressed = true; t0.position = Vector2(700, 500)
	var t1 := InputEventScreenTouch.new(); t1.index = 1; t1.pressed = true; t1.position = Vector2(900, 500)
	await _send(t0); await _send(t1)
	var dd := InputEventScreenDrag.new(); dd.index = 1; dd.position = Vector2(1000, 500); dd.relative = Vector2(100, 0)
	var d1 := battle.cam.dist
	await _send(dd)
	print("TEST pincer : distance %.0f -> %.0f, tracé annulé=%s" % [d1, battle.cam.dist, battle.stroke.is_empty()])

func _shot(path: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(path)
	print("capture ", path)

func _autotest() -> void:
	var out := "/tmp/ink_shots"
	DirAccess.make_dir_recursive_absolute(out)
	var args := OS.get_cmdline_user_args()
	for a in args:
		if a.begins_with("--fac="):
			var p := a.substr(6).split(",")
			player_fac = p[0]; enemy_fac = p[1]
		if a.begins_with("--q="):
			quality = int(a.substr(4))
	if args.has("--menu"):
		_show_menu()
		for i in 6: await get_tree().process_frame
		await _shot(out + "/menu.png")
		get_tree().quit()
		return
	_start()
	for i in 8: await get_tree().process_frame
	var close_t := ""
	for a in args:
		if String(a).begins_with("--close="):
			close_t = String(a).substr(8)
	if close_t != "":
		await _closeup_type(out, close_t)
		get_tree().quit()
		return
	if args.has("--terrain"):
		# vues de contrôle du décor : vue large, lisière de bois, flanc du champ
		var views := [[Vector3(0, 0, 0), 150.0, 38.0, 0.0], [Vector3(-120, 0, 0), 45.0, 22.0, 0.6],
			[Vector3(0, 0, -115), 55.0, 18.0, 0.2], [Vector3(175, 0, 60), 60.0, 20.0, -0.9]]
		for k in views.size():
			var v: Array = views[k]
			var c: Vector3 = v[0]
			c.y = battle.terrain.height(c.x, c.z)
			battle.cam.focus(c, v[1])
			battle.cam.pitch = deg_to_rad(v[2])
			battle.cam.yaw = v[3]
			battle.cam.snap()
			for i in 4: await get_tree().process_frame
			await _shot(out + "/terrain_%d.png" % k)
		get_tree().quit()
		return
	if args.has("--closeup"):
		var s: Regiment = battle.regs[2]
		battle.ai_sides = [1]
		battle.start_battle()
		var foe: Regiment = null
		for r in battle.regs:
			if r.side == 1 and r.t == "samu": foe = r
		battle.order_attack(s, foe)
		var k := 0
		var times := [1.5, 4.0]
		var melee_shot := false
		while battle.clock < 40.0 and k < 3:
			await get_tree().process_frame
			var tgt := battle.terrain.world(s.pos)
			battle.cam.focus(tgt, 13.0)
			battle.cam.pitch = deg_to_rad(16.0)
			battle.cam.yaw = PI + 0.6
			battle.cam.snap()
			if k < 2 and battle.clock >= times[k]:
				await _shot(out + "/close_%d.png" % k); k += 1
			elif k == 2 and s.state == "melee" and s.contact_t > 2.0:
				await _shot(out + "/close_melee.png"); k += 1
		get_tree().quit()
		return
	if args.has("--input-test"):
		await _input_test(out)
		get_tree().quit()
		return
	await _shot(out + "/deploy_wide.png")
	# vue rapprochée sur le centre du joueur
	var r0: Regiment = battle.regs[2]
	battle.cam.focus(battle.terrain.world(r0.pos), 34.0)
	battle.cam.pitch = deg_to_rad(28.0)
	battle.cam.yaw = 0.5
	battle.cam.snap()
	for i in 4: await get_tree().process_frame
	await _shot(out + "/deploy_close.png")
	battle.ai_sides = [0, 1]
	battle.time_scale = 1.0
	battle.start_battle()
	battle.cam.focus(Vector3(0, 0, 0), 120.0)
	battle.cam.pitch = deg_to_rad(42.0)
	battle.cam.yaw = 0.0
	battle.cam.snap()
	var t0 := Time.get_ticks_msec()
	var frames := 0
	var shot_at := [12.0, 24.0]
	var k := 0
	while battle.phase == "battle" and battle.clock < 150.0:
		await get_tree().process_frame
		frames += 1
		if k < shot_at.size() and battle.clock >= shot_at[k]:
			# cadrage sur la mêlée la plus dense
			var c := Vector2.ZERO
			var m := 0
			for r in battle.regs:
				if r.state == "melee":
					c += r.pos; m += 1
			if m > 0:
				battle.cam.focus(battle.terrain.world(c / m), 55.0 if k == 0 else 38.0)
				battle.cam.pitch = deg_to_rad(34.0 if k == 0 else 24.0)
				battle.cam.yaw = 0.35 * (k + 1)
				battle.cam.snap()
				for i in 3: await get_tree().process_frame
			await _shot(out + "/battle_%d.png" % k)
			k += 1
			battle.time_scale = 4.0
			if k >= shot_at.size() and args.has("--quick"):
				break
	var secs := (Time.get_ticks_msec() - t0) / 1000.0
	print("fin : phase=%s horloge=%.1f s images=%d (%.1f i/s en logiciel)" % [battle.phase, battle.clock, frames, frames / maxf(secs, 0.01)])
	for r in battle.regs:
		print("  %d %s %s alive=%d/%d hp=%.0f morale=%.0f state=%s ammo=%d" % [r.side, r.fac, r.t, r.alive, r.n, r.hp, r.morale, r.state, r.ammo])
	for i in 3: await get_tree().process_frame
	await _shot(out + "/end.png")
	get_tree().quit()


## Gros plan sur le premier régiment joueur du type donné (tests de rendu).
func _closeup_type(out: String, t: String) -> void:
	var s: Regiment = null
	for r in battle.regs:
		if r.side == 0 and r.t == t and s == null: s = r
	battle.ai_sides = [1]
	battle.start_battle()
	var foe: Regiment = null
	var best := 1e9
	for r in battle.regs:
		if r.side == 1 and r.pos.distance_to(s.pos) < best:
			best = r.pos.distance_to(s.pos); foe = r
	if not s.is_ranged():
		battle.order_attack(s, foe)
	var k := 0
	var acted := false
	while battle.clock < 60.0 and k < 3:
		await get_tree().process_frame
		battle.cam.focus(battle.terrain.world(s.pos), 12.0)
		battle.cam.pitch = deg_to_rad(15.0)
		battle.cam.yaw = s.ang + PI * 0.5 + 0.5
		battle.cam.snap()
		if k == 0 and battle.clock >= 0.6:
			await _shot(out + "/close_%s_0.png" % t); k += 1
		elif k == 1 and (s.speed_now > 5.0 or s.is_ranged()) and battle.clock > 2.5:
			await _shot(out + "/close_%s_1.png" % t); k += 1
		elif k == 2:
			if s.shoot_t > 0.6 and s.shoot_t < 1.2:
				acted = true
			if s.state == "melee" and s.contact_t > 2.0:
				acted = true
			if acted:
				await _shot(out + "/close_%s_2.png" % t); k += 1
