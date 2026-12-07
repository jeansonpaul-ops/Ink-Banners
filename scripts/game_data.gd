class_name GameData
## Données des unités et factions, extraites telles quelles du jeu web (index.html).

const ORDER := ["taisho", "yari", "samu", "yumi", "teppo", "kiba"]
const SIDE_COLORS := [Color("#2a4a8a"), Color("#b8342a")]   # indigo (côté 0), vermillon (côté 1)
const FACTION_IDS := ["japon", "mongols", "rome", "gaulois", "carthage", "chevaliers", "vikings"]

static var _raw: Dictionary = {}

static func raw() -> Dictionary:
	if _raw.is_empty():
		_raw = JSON.parse_string(FileAccess.get_file_as_string("res://data/units.json"))
	return _raw

static func base_army() -> Array:
	return raw()["base_army"]

static func faction_name(fac: String) -> String:
	return raw()["factions"][fac]["n"]

## Statistiques d'un type d'unité pour une faction (base + modificateurs + noms).
static func unit_stats(fac: String, t: String) -> Dictionary:
	var base: Dictionary = raw()["types"][t].duplicate(true)
	var f: Dictionary = raw()["factions"][fac]
	if f["mod"].has(t):
		for k in f["mod"][t]:
			base[k] = f["mod"][t][k]
	if f["units"].has(t):
		for k in f["units"][t]:
			base[k] = f["units"][t][k]
	return base

static func badge_path(fac: String, t: String, side: int) -> String:
	var p := "res://assets/ui/u/%s-%s-%s.webp" % [fac, t, "i" if side == 0 else "v"]
	if ResourceLoader.exists(p):
		return p
	return ""
