"""Rend une arme d'hast rigide dans un GLB riggé par Tripo.

Tripo répartit la lance entre les deux mains : quand les mains s'écartent
pendant une animation, la hampe se plie en V. On cherche la hampe (structure
longue, fine et droite) par RANSAC sur les sommets, puis on donne 100 % du
poids de ces sommets à une seule main : la lance bouge d'un bloc.

usage : python3 rigid_weapon.py in.glb out.glb [--min-len 0.45] [--plot x.png]
Écrit le GLB en place dans le même format (seuls les poids changent).
"""
import json, struct, sys
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def load(path):
    d = open(path, "rb").read()
    jl = struct.unpack("<I", d[12:16])[0]
    j = json.loads(d[20:20 + jl])
    o = 20 + jl
    bl = struct.unpack("<I", d[o:o + 4])[0]
    binb = bytearray(d[o + 8:o + 8 + bl])
    return j, binb


def save(path, j, binb):
    js = json.dumps(j, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    bb = bytes(binb) + b"\0" * ((4 - len(binb) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(bb)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        f.write(struct.pack("<II", len(bb), 0x004E4942) + bb)


def view(j, binb, ai):
    a = j["accessors"][ai]
    bv = j["bufferViews"][a["bufferView"]]
    dt = CT[a["componentType"]]
    n = NC[a["type"]]
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = bv.get("byteStride", 0)
    isz = np.dtype(dt).itemsize * n
    if stride and stride != isz:
        raise SystemExit("accesseur entrelacé non géré")
    arr = np.frombuffer(binb, dtype=dt, count=a["count"] * n, offset=off).reshape(a["count"], n)
    return arr, off, a.get("normalized", False)


def line_dist(P, a, d):
    v = P - a
    t = v @ d
    return np.linalg.norm(v - t[:, None] * d, axis=1), t


def main():
    args = sys.argv[1:]
    src, dst = args[0], args[1]
    min_len = float(args[args.index("--min-len") + 1]) if "--min-len" in args else 0.45
    plot = args[args.index("--plot") + 1] if "--plot" in args else None
    j, binb = load(src)
    skin = j["skins"][0]
    names = [j["nodes"][n].get("name", "") for n in skin["joints"]]
    ibm, _, _ = view(j, binb, skin["inverseBindMatrices"])
    jpos = np.array([np.linalg.inv(m.reshape(4, 4).T)[:3, 3] for m in ibm])
    prim = j["meshes"][0]["primitives"][0]
    P, _, _ = view(j, binb, prim["attributes"]["POSITION"])
    P = P.astype(float)
    J, _, _ = view(j, binb, prim["attributes"]["JOINTS_0"])
    Wv, woff, wnorm = view(j, binb, prim["attributes"]["WEIGHTS_0"])
    W = Wv.astype(float)
    if wnorm:
        W = W / np.iinfo(Wv.dtype).max
    H = P[:, 1].max() - P[:, 1].min()
    # îlots de maillage (sommets soudés par position, les coutures UV dupliquent les sommets)
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    I, _, _ = view(j, binb, prim["indices"])
    I = I.reshape(-1, 3)
    _, wid = np.unique(np.round(P, 5), axis=0, return_inverse=True)
    wid = wid.ravel()
    nw = wid.max() + 1
    e = wid[np.r_[I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]]
    _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(nw, nw)), directed=False)
    lab = lab[wid]
    jw = np.zeros((len(P), len(names)))
    np.add.at(jw, (np.repeat(np.arange(len(P)), 4), J.reshape(-1)), W.reshape(-1))
    hands = [ix for ix, n in enumerate(names) if n.endswith("LeftHand") or n.endswith("RightHand")]
    sel = np.zeros(len(P), bool)
    hand = None
    for c in np.unique(lab):
        m = lab == c
        if m.sum() < 8 or m.sum() > 0.3 * len(P):
            continue
        Q = P[m] - P[m].mean(0)
        _, ev, vt = np.linalg.svd(Q, full_matrices=False)
        ext = np.ptp(Q @ vt[0])
        if ext < min_len * H or ev[1] / ev[0] > 0.13:
            continue
        # main porteuse : la famille d'os (main + doigts + avant-bras) qui pèse le plus sur l'arme
        side = {}
        for hx in hands:
            pre = names[hx].replace("Hand", "")
            fam = [q for q, n in enumerate(names) if n.startswith(names[hx]) or n == pre + "ForeArm"]
            side[hx] = jw[m][:, fam].sum()
        hx = max(side, key=side.get)
        if side[hx] <= 0:
            # aucun poids de main : la main la plus proche de l'axe
            ax0 = P[m].mean(0)
            hx = min(hands, key=lambda q: line_dist(jpos[q:q + 1], ax0, vt[0])[0][0])
        hand = hx if hand is None else hand
        sel |= m
        print("arme : îlot de %d sommets, %.2f H, finesse %.3f -> %s (%s)" % (
            m.sum(), ext / H, ev[1] / ev[0], names[hx], {names[k]: round(v, 1) for k, v in side.items()}))
    if hand is None:
        print("pas d'arme d'hast trouvée")
        save(dst, j, binb)
        return
    J2 = J.copy()
    W2 = np.zeros_like(W)
    J2[sel] = 0
    J2[sel, 0] = hand
    W2[sel, 0] = 1.0
    W2[~sel] = W[~sel]
    # écriture en place
    Jv, joff, _ = view(j, binb, prim["attributes"]["JOINTS_0"])
    binb[joff:joff + J2.nbytes] = J2.astype(Jv.dtype).tobytes()
    if wnorm:
        W2 = np.round(W2 * np.iinfo(Wv.dtype).max)
    binb[woff:woff + W2.size * Wv.dtype.itemsize] = W2.astype(Wv.dtype).tobytes()
    save(dst, j, binb)
    if plot:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        fig, ax = plt.subplots(1, 2, figsize=(10, 6))
        for k, (x, y) in enumerate([(0, 1), (2, 1)]):
            ax[k].scatter(P[~sel, x], P[~sel, y], s=0.2, c="#bbb")
            ax[k].scatter(P[sel, x], P[sel, y], s=0.6, c="r")
            ax[k].scatter(*jpos[hand][[x, y]], c="b", s=30)
            ax[k].set_aspect("equal")
        fig.savefig(plot, dpi=70)


if __name__ == "__main__":
    main()
