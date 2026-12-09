"""Rig + animations procédurales pour une cavalerie Tripo segmentée (cheval + cavalier).

Usage : python3 rig_horse.py -- in.glb out.glb joints.json
Le JSON donne, dans le repère Blender du modèle importé (tête du cheval vers -X, Z haut) :
  horse_parts, tail_parts, head_parts (accessoires de tête), legs {FL,FR,HL,HR: [top, knee, hoof]},
  hips [a,b], spine [a,b], neck [a,b], head [a,b], tail [a,b], saddle [a,b], head_x (x sous lequel un
  accessoire suit la tête).
Sortie : modèle ramené à 1 de haut, pieds à 0, regardant vers +Z glTF (comme les fantassins Tripo),
animations idle / walk / run / slash / fall.
"""
import bpy, sys, json, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion

argv = sys.argv[sys.argv.index("--") + 1:]
SRC, DST, CFG = argv[0], argv[1], argv[2]
cfg = json.load(open(CFG))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
def part(o):
    try:
        return int(o.name.split("_")[2].split(".")[0])
    except (IndexError, ValueError):
        return -1
for o in [o for o in bpy.data.objects if o.type == "MESH" and part(o) in cfg.get("delete_parts", [])]:
    bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
FWD = cfg.get("fwd_axis", "x")          # axe dont le négatif pointe vers la tête du cheval
FI = 0 if FWD == "x" else 1

# --- appliquer les transformations, normaliser (hauteur 1, pieds 0, centré, tête vers -Y Blender = +Z glTF)
for o in meshes:
    o.data.transform(o.matrix_world)
    o.matrix_world = Matrix.Identity(4)
    o.parent = None
if cfg.get("pre_rot_deg"):
    PR = Matrix.Rotation(math.radians(cfg["pre_rot_deg"]), 4, "Z")
    for o in meshes:
        o.data.transform(PR)
allv = np.concatenate([np.array([tuple(v.co) for v in o.data.vertices]) for o in meshes])
mn, mx = allv.min(0), allv.max(0)
H = cfg.get("height", mx[2]) - mn[2]
k = 1.0 / H
cx, cy = (mn[0] + mx[0]) * 0.5, (mn[1] + mx[1]) * 0.5
ROT = Matrix.Rotation(math.radians(90 if FWD == "x" else 0), 4, "Z")   # tête -> -Y
NORM = ROT @ Matrix.Scale(k, 4) @ Matrix.Translation((-cx, -cy, -mn[2]))
def T(p):
    return NORM @ Vector(p)
for o in meshes:
    o.data.transform(NORM)


# --- armature
arm_data = bpy.data.armatures.new("Rig")
arm = bpy.data.objects.new("Rig", arm_data)
bpy.context.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
eb = arm_data.edit_bones
def bone(name, a, b, parent=None, connect=False):
    e = eb.new(name)
    e.head, e.tail = T(a), T(b)
    e.roll = 0.0
    if parent:
        e.parent = eb[parent]
        e.use_connect = connect
    return e
c = cfg
hx = (c["hips"][0][0] + c["spine"][1][0]) * 0.5
bone("root", [hx, 0, 0], [hx, 0, 0.08])
bone("hips", c["hips"][0], c["hips"][1], "root")
bone("spine", c["spine"][0], c["spine"][1], "hips")
bone("neck", c["neck"][0], c["neck"][1], "spine")
bone("head", c["head"][0], c["head"][1], "neck")
bone("tail", c["tail"][0], c["tail"][1], "hips")
bone("saddle", c["saddle"][0], c["saddle"][1], "hips")
for leg, pts in c["legs"].items():
    par = "spine" if leg[0] == "F" else "hips"
    bone(leg + "_up", pts[0], pts[1], par)
    bone(leg + "_lo", pts[1], pts[2], leg + "_up", True)
bpy.ops.object.mode_set(mode="OBJECT")

# segments (repère normalisé) pour les poids
segs = {}
for b in arm_data.bones:
    segs[b.name] = (np.array(b.head_local), np.array(b.tail_local))
def seg_dist(P, a, b):
    ab = b - a
    t = np.clip(((P - a) @ ab) / max(ab @ ab, 1e-9), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)

def weights(P, names, power=4.0, top=2):
    D = np.stack([seg_dist(P, *segs[n]) for n in names], 1) + 1e-4
    W = 1.0 / D ** power
    idx = np.argsort(-W, 1)[:, :top]
    out = np.zeros_like(W)
    rows = np.arange(len(P))[:, None]
    out[rows, idx] = W[rows, idx]
    return out / out.sum(1, keepdims=True)

belly = T([0, 0, c["belly_z"]]).z
legs = [l + s for l in c["legs"] for s in ("_up", "_lo")]
body = ["hips", "spine", "neck", "head"] + (["tail"] if not c["tail_parts"] else [])
head_x = c["head_x"]

# --- joindre toutes les pièces en un maillage skinné
groups_all = [b.name for b in arm_data.bones if b.name != "root"]
for o in meshes:
    for n in groups_all:
        o.vertex_groups.new(name=n)
    P = np.array([tuple(v.co) for v in o.data.vertices])
    p = part(o)
    if p in c["horse_parts"]:
        # cheval : jambes sous le ventre, corps au-dessus, transition douce
        Wb = weights(P, body)
        # chaque sommet n'appartient qu'à UNE jambe (la plus proche) : sinon un sabot reçoit
        # un peu du poids de la jambe voisine et s'étire en éclat quand les jambes se croisent
        Dl = np.stack([seg_dist(P, *segs[n]) for n in legs], 1)
        nleg = len(c["legs"])
        Dleg = Dl.reshape(len(P), nleg, 2).min(2)
        # pièce entièrement sous le ventre (jambe isolée) : une seule jambe pour toute la pièce
        z = P[:, 2]
        if np.mean(z < belly + 0.03) > 0.85:
            own = np.full(len(P), np.bincount(Dleg.argmin(1), minlength=nleg).argmax())
        else:
            own = Dleg.argmin(1)
        Wl = np.zeros((len(P), len(legs)))
        Wi = 1.0 / (Dl + 1e-4) ** 6.0
        rows = np.arange(len(P))
        for k in range(2):
            Wl[rows, own * 2 + k] = Wi[rows, own * 2 + k]
        Wl /= Wl.sum(1, keepdims=True)
        dl = Dleg[rows, own]
        tleg = np.clip((belly + 0.03 - z) / 0.06, 0, 1) * (dl < 0.12)
        names = body + legs
        W = np.concatenate([Wb * (1 - tleg)[:, None], Wl * tleg[:, None]], 1)
        if c.get("rider_zmin") is not None:
            # cavalier fondu dans la pièce du cheval : au-dessus de rider_zmin il est rigide sur la selle
            oz = (np.linalg.inv(np.array(NORM)) @ np.c_[P, np.ones(len(P))].T).T[:, 2]
            ox = (np.linalg.inv(np.array(NORM)) @ np.c_[P, np.ones(len(P))].T).T[:, FI]
            rx = c.get("rider_x", [-9, 9])
            tr = np.clip((oz - c["rider_zmin"]) / 0.04, 0, 1) * ((ox > rx[0]) & (ox < rx[1]))
            names = names + ["saddle"]
            W = np.concatenate([W * (1 - tr)[:, None], tr[:, None]], 1)
    elif p in c["tail_parts"]:
        names = ["tail", "hips"]
        W = weights(P, names)
    else:
        # cavalier + accessoires : rigides sur la selle, sauf ce qui pend à la tête du cheval
        names = ["saddle", "head"]
        orig_x = (np.linalg.inv(np.array(NORM)) @ np.c_[P, np.ones(len(P))].T).T[:, FI]
        h = (orig_x < head_x).astype(float)
        if p not in c["head_parts"] and p not in c["rein_parts"]:
            h[:] = 0.0
        W = np.stack([1 - h, h], 1)
    for j, n in enumerate(names):
        vg = o.vertex_groups[n]
        for i in range(len(P)):
            w = float(W[i, j])
            if w > 1e-3:
                vg.add([i], w, "REPLACE")

bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.join()
body_obj = bpy.context.view_layer.objects.active
body_obj.name = "Cavalry"
mod = body_obj.modifiers.new("Armature", "ARMATURE")
mod.object = arm
body_obj.parent = arm

# --- animations
FPS = 30
bpy.context.scene.render.fps = FPS
pb = arm.pose.bones
for p in pb:
    p.rotation_mode = "QUATERNION"

def rest_angle(a, b):
    # angle par rapport à la verticale, positif vers l'avant (-Y Blender après normalisation)
    d = Vector(b) - Vector(a)
    return math.atan2(-d.y, -d.z)

leg_rest = {}
for leg in c["legs"]:
    u, l = arm_data.bones[leg + "_up"], arm_data.bones[leg + "_lo"]
    tu = rest_angle(u.head_local, u.tail_local)
    tl = rest_angle(l.head_local, l.tail_local)
    leg_rest[leg] = (tu, tl - tu)

AX = Vector((1, 0, 0))  # axe latéral (après rotation, l'avant est -Y : on tourne autour de X)
def set_rot(name, ang_world_x, frame):
    """Rotation de « ang » autour de l'axe latéral monde, exprimée dans le repère de l'os."""
    b = arm_data.bones[name]
    axis = b.matrix_local.to_3x3().inverted() @ AX
    q = Quaternion(axis.normalized(), ang_world_x)
    pb[name].rotation_quaternion = q
    pb[name].keyframe_insert("rotation_quaternion", frame=frame)

def set_loc(name, vec_world, frame):
    b = arm_data.bones[name]
    pb[name].location = b.matrix_local.to_3x3().inverted() @ Vector(vec_world)
    pb[name].keyframe_insert("location", frame=frame)

def set_rot_axis(name, axis_world, ang, frame):
    b = arm_data.bones[name]
    axis = b.matrix_local.to_3x3().inverted() @ Vector(axis_world)
    pb[name].rotation_quaternion = Quaternion(axis.normalized(), ang)
    pb[name].keyframe_insert("rotation_quaternion", frame=frame)

def new_action(name):
    for p in pb:
        p.rotation_quaternion = Quaternion()
        p.location = Vector()
    act = bpy.data.actions.new(name)
    arm.animation_data_create()
    arm.animation_data.action = act
    return act

# Sens : une rotation +a autour de +X fait tourner le vecteur « bas » (0,0,-1) vers (0,+sin a,..) = arrière.
# On veut un angle positif = jambe vers l'avant (-Y) : on tourne de -delta.
def leg_pose(leg, theta, phi, f):
    tu, pr = leg_rest[leg]
    set_rot(leg + "_up", -(theta - tu), f)
    set_rot(leg + "_lo", -(phi - pr), f)

def cycle(name, length, phases, amp, base_f, base_h, fold_f, fold_h, body_pitch, bob, neck_amp):
    new_action(name)
    n = int(length * FPS)
    for f in range(0, n + 1, 2):
        t = f / n
        for leg, ph in phases.items():
            p = (t + ph) % 1.0
            s = 2 * math.pi * p
            front = leg[0] == "F"
            th = (base_f if front else base_h) + amp * (1.0 if front else 0.9) * math.cos(s)
            fold = max(0.0, -math.sin(s))
            phi = (0.08 - fold_f * fold) if front else (-0.05 - fold_h * fold)
            leg_pose(leg, th, phi, f)
        set_rot("hips", body_pitch * math.sin(2 * math.pi * t), f)
        set_rot("neck", -neck_amp * math.sin(2 * math.pi * t + 0.6), f)
        set_rot("tail", 0.15 * math.sin(2 * math.pi * t + 1.2) - 0.25, f)
        set_loc("root", (0, 0, bob * abs(math.sin(2 * math.pi * t))), f)
        set_rot("spine", 0.0, f)
        set_rot("head", 0.0, f)
        set_rot("saddle", -body_pitch * 0.6 * math.sin(2 * math.pi * t), f)

# galop (transverse) : 0.6 s
cycle("run", 0.6, {"HR": 0.0, "HL": 0.12, "FR": 0.45, "FL": 0.57}, 0.55, 0.12, -0.12, 1.4, 0.9, 0.07, 0.025, 0.12)
# pas (4 temps) : 1.1 s
cycle("walk", 1.1, {"HL": 0.0, "FL": 0.25, "HR": 0.5, "FR": 0.75}, 0.28, 0.04, -0.06, 0.9, 0.5, 0.02, 0.006, 0.08)

# immobile : jambes droites, respiration, tête et queue
new_action("idle")
n = 3 * FPS
for f in range(0, n + 1, 3):
    t = f / n
    for leg in c["legs"]:
        leg_pose(leg, 0.03 if leg[0] == "F" else -0.04, 0.0 if leg[0] == "F" else -0.03, f)
    set_rot("hips", 0.0, f)
    set_rot("spine", 0.01 * math.sin(2 * math.pi * t * 2), f)
    set_rot("neck", 0.08 * math.sin(2 * math.pi * t) - 0.05, f)
    set_rot("head", 0.06 * math.sin(2 * math.pi * t + 1.0), f)
    set_rot("tail", 0.12 * math.sin(2 * math.pi * t * 2) - 0.2, f)
    set_loc("root", (0, 0, 0), f)
    set_rot("saddle", 0.0, f)

# mêlée : le cheval se cabre et piétine
new_action("slash")
n = int(1.2 * FPS)
for f in range(0, n + 1, 2):
    t = f / n
    s = math.sin(math.pi * t) ** 1.5
    paw = math.sin(2 * math.pi * t * 3)
    set_rot("hips", -0.32 * s, f)          # bascule vers l'arrière (avant qui monte)
    set_rot("saddle", 0.25 * s, f)
    set_rot("neck", 0.15 * s, f)
    set_rot("head", -0.1 * s, f)
    set_rot("spine", 0.0, f)
    set_rot("tail", -0.3, f)
    for leg in ("FL", "FR"):
        sgn = 1 if leg == "FL" else -1
        leg_pose(leg, 0.35 * s + 0.25 * s * paw * sgn, -1.2 * s, f)
    for leg in ("HL", "HR"):
        leg_pose(leg, -0.04 + 0.25 * s, -0.25 * s, f)
    set_loc("root", (0, 0, 0), f)

# mort : le cheval s'effondre sur le flanc
new_action("fall")
n = int(1.4 * FPS)
for f in range(0, n + 1, 2):
    t = min(1.0, f / (n * 0.85))
    e = t * t * (3 - 2 * t)
    set_rot_axis("root", (0, 1, 0), 1.45 * e, f)   # roulis
    set_loc("root", (0, 0, -0.02 * e), f)
    set_rot("hips", 0.0, f)
    set_rot("neck", -0.35 * e, f)
    set_rot("head", 0.2 * e, f)
    set_rot("tail", -0.1, f)
    set_rot("saddle", 0.0, f)
    set_rot("spine", 0.0, f)
    for leg in c["legs"]:
        front = leg[0] == "F"
        leg_pose(leg, (0.25 if front else -0.2) * e + (0.03 if front else -0.04) * (1 - e), -0.4 * e, f)

# NLA : une piste par action pour l'export
arm.animation_data.action = None
for act in bpy.data.actions:
    tr = arm.animation_data.nla_tracks.new()
    tr.name = act.name
    tr.strips.new(act.name, 0, act)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=DST, export_format="GLB", export_animations=True,
                          export_animation_mode="NLA_TRACKS", export_skins=True,
                          export_apply=False, export_yup=True)
print("OK", DST, "H=", H)
