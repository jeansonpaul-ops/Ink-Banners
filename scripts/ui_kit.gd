class_name UIKit
## Identité héraldique : parchemin, encre, cire bordeaux, or ancien (mêmes valeurs que le jeu web).

const WAX := Color("#5a1d2f")
const WAX2 := Color("#3a0f1d")
const GILT := Color("#c9a25e")
const GILT_L := Color("#e8cf95")
const PARCH := Color("#efe3c8")
const PARCH_D := Color("#d7bf96")
const INK := Color("#1b1a17")
const INK_SOFT := Color("#4a3a2a")

static var _theme: Theme
static var serif: FontFile
static var title_font: FontVariation

static func _font(paths: Array) -> FontFile:
	var f: FontFile = load(paths[0])
	var fb: Array[Font] = []
	for i in range(1, paths.size()):
		fb.append(load(paths[i]))
	f.fallbacks = fb
	return f

static func theme() -> Theme:
	if _theme != null:
		return _theme
	serif = _font(["res://assets/fonts/eb-garamond-latin-500-normal.woff2", "res://assets/fonts/eb-garamond-latin-ext-500-normal.woff2"])
	var cinzel := _font(["res://assets/fonts/cinzel-latin-700-normal.woff2", "res://assets/fonts/cinzel-latin-ext-700-normal.woff2"])
	title_font = FontVariation.new()
	title_font.base_font = cinzel
	var th := Theme.new()
	th.default_font = serif
	th.default_font_size = 20
	th.set_color("font_color", "Label", INK)
	th.set_stylebox("panel", "PanelContainer", panel_box())
	th.set_stylebox("panel", "Panel", panel_box())
	# boutons : cire et or
	th.set_stylebox("normal", "Button", wax_box(WAX))
	th.set_stylebox("hover", "Button", wax_box(WAX.lightened(0.1)))
	th.set_stylebox("pressed", "Button", wax_box(WAX2))
	th.set_stylebox("disabled", "Button", wax_box(Color("#6b5a52")))
	th.set_stylebox("focus", "Button", StyleBoxEmpty.new())
	th.set_color("font_color", "Button", GILT_L)
	th.set_color("font_hover_color", "Button", Color.WHITE)
	th.set_color("font_pressed_color", "Button", GILT_L)
	th.set_color("font_disabled_color", "Button", Color("#cbbba5"))
	th.set_font("font", "Button", title_font)
	th.set_font_size("font_size", "Button", 18)
	# boutons parchemin (secondaires)
	th.set_type_variation("ParchButton", "Button")
	th.set_stylebox("normal", "ParchButton", parch_box(PARCH))
	th.set_stylebox("hover", "ParchButton", parch_box(PARCH.lightened(0.3)))
	th.set_stylebox("pressed", "ParchButton", parch_box(PARCH_D))
	th.set_color("font_color", "ParchButton", INK)
	th.set_color("font_hover_color", "ParchButton", INK)
	th.set_color("font_pressed_color", "ParchButton", INK)
	th.set_font("font", "ParchButton", serif)
	th.set_font_size("font_size", "ParchButton", 19)
	th.set_type_variation("Title", "Label")
	th.set_font("font", "Title", title_font)
	th.set_font_size("font_size", "Title", 24)
	th.set_color("font_color", "Title", INK)
	th.set_type_variation("Small", "Label")
	th.set_font_size("font_size", "Small", 16)
	th.set_color("font_color", "Small", INK_SOFT)
	th.set_type_variation("ProgressThin", "ProgressBar")
	var bg := StyleBoxFlat.new()
	bg.bg_color = Color(0.1, 0.08, 0.06, 0.35)
	bg.set_corner_radius_all(3)
	th.set_stylebox("background", "ProgressBar", bg)
	th.set_constant("separation", "HBoxContainer", 10)
	th.set_constant("separation", "VBoxContainer", 6)
	_theme = th
	return th

static func panel_box(alpha := 0.96) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = Color(PARCH, alpha)
	s.border_color = GILT
	s.set_border_width_all(2)
	s.set_corner_radius_all(6)
	s.shadow_color = Color(0, 0, 0, 0.35)
	s.shadow_size = 6
	s.shadow_offset = Vector2(2, 3)
	s.set_content_margin_all(10)
	return s

static func wax_box(c: Color) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.border_color = GILT
	s.set_border_width_all(2)
	s.set_corner_radius_all(5)
	s.shadow_color = Color(0, 0, 0, 0.3)
	s.shadow_size = 3
	s.shadow_offset = Vector2(1, 2)
	s.content_margin_left = 18; s.content_margin_right = 18
	s.content_margin_top = 8; s.content_margin_bottom = 8
	return s

static func parch_box(c: Color) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.border_color = GILT
	s.set_border_width_all(1)
	s.set_corner_radius_all(5)
	s.content_margin_left = 12; s.content_margin_right = 12
	s.content_margin_top = 6; s.content_margin_bottom = 6
	return s

static func bar_fill(c: Color) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.set_corner_radius_all(3)
	return s

static func tex(path: String, size: Vector2) -> TextureRect:
	var r := TextureRect.new()
	if path != "" and ResourceLoader.exists(path):
		r.texture = load(path)
	r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	r.custom_minimum_size = size
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return r

static func label(text: String, variation := "", size := 0) -> Label:
	var l := Label.new()
	l.text = text
	if variation != "":
		l.theme_type_variation = variation
	if size > 0:
		l.add_theme_font_size_override("font_size", size)
	return l
