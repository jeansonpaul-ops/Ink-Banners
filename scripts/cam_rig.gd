class_name CamRig
extends Node3D
## Caméra orbitale : souris (molette, clic droit, clic milieu, ZQSD/flèches) et doigts (pincer, pivoter, glisser à deux).

var target := Vector3.ZERO
var yaw := 0.0
var pitch := deg_to_rad(52.0)
var dist := 150.0
var _t := Vector3.ZERO
var _yaw := 0.0
var _pitch := 0.0
var _dist := 150.0
var cam: Camera3D
var terrain: Terrain
var bounds := Vector2(170, 115)

func _ready() -> void:
	cam = Camera3D.new()
	cam.fov = 42.0
	cam.near = 0.5
	cam.far = 1500.0
	add_child(cam)
	_t = target; _yaw = yaw; _pitch = pitch; _dist = dist
	_apply()

func snap() -> void:
	_t = target; _yaw = yaw; _pitch = pitch; _dist = dist
	_apply()

func _process(dt: float) -> void:
	var k := 1.0 - exp(-dt * 10.0)
	_t = _t.lerp(target, k)
	_yaw = lerp_angle(_yaw, yaw, k)
	_pitch = lerpf(_pitch, pitch, k)
	_dist = lerpf(_dist, dist, k)
	var mv := Vector2(Input.get_axis("ui_left", "ui_right"), Input.get_axis("ui_up", "ui_down"))
	if Input.is_physical_key_pressed(KEY_A): mv.x -= 1
	if Input.is_physical_key_pressed(KEY_D): mv.x += 1
	if Input.is_physical_key_pressed(KEY_W): mv.y -= 1
	if Input.is_physical_key_pressed(KEY_S): mv.y += 1
	if mv != Vector2.ZERO:
		pan_world(mv.normalized() * dist * 0.9 * dt)
	if Input.is_physical_key_pressed(KEY_Q): yaw += dt * 1.4
	if Input.is_physical_key_pressed(KEY_E): yaw -= dt * 1.4
	_apply()

func _apply() -> void:
	var off := Vector3(sin(_yaw) * cos(_pitch), sin(_pitch), cos(_yaw) * cos(_pitch)) * _dist
	var p := _t + off
	if terrain:
		p.y = maxf(p.y, terrain.height(p.x, p.z) + 3.0)
	cam.global_position = p
	cam.look_at(_t, Vector3.UP)

## Déplacement dans le plan, en mètres, relatif à l'orientation de la caméra.
func pan_world(d: Vector2) -> void:
	var fwd := Vector3(-sin(yaw), 0, -cos(yaw))
	var right := Vector3(cos(yaw), 0, -sin(yaw))
	target += right * d.x - fwd * d.y
	target.x = clampf(target.x, -bounds.x, bounds.x)
	target.z = clampf(target.z, -bounds.y, bounds.y)
	if terrain:
		target.y = terrain.height(target.x, target.z)

## Glisser à l'écran : le sol suit le doigt (approximation par la distance).
func pan_screen(rel: Vector2) -> void:
	var vp := get_viewport().get_visible_rect().size
	var m := 2.0 * dist * tan(deg_to_rad(cam.fov * 0.5)) / vp.y
	pan_world(Vector2(-rel.x, -rel.y / maxf(sin(pitch), 0.35)) * m)

func zoom(f: float) -> void:
	dist = clampf(dist * f, 22.0, 260.0)

func rotate_by(d: float) -> void:
	yaw += d

func tilt_by(d: float) -> void:
	pitch = clampf(pitch + d, deg_to_rad(22.0), deg_to_rad(82.0))

func focus(p: Vector3, d := -1.0) -> void:
	target = p
	if d > 0.0:
		dist = d

## Point du sol sous un point de l'écran (marche le long du rayon).
func ground_at(screen: Vector2) -> Variant:
	var o := cam.project_ray_origin(screen)
	var dir := cam.project_ray_normal(screen)
	var tt := 0.0
	var prev := o
	for i in 400:
		tt += 1.5 + tt * 0.01
		var p := o + dir * tt
		if p.y <= terrain.height(p.x, p.z):
			# affinage par dichotomie
			var a := prev
			var b := p
			for j in 10:
				var m := (a + b) * 0.5
				if m.y <= terrain.height(m.x, m.z): b = m
				else: a = m
			return b
		prev = p
	return null
