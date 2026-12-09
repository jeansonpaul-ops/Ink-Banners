"""Bannière peinte d'un seul côté : recopie les UV du côté peint sur le côté nu.

Tripo ne texture que la face visible dans l'image de départ ; une bannière
fine a deux couches de faces, l'autre couche reçoit une teinte sombre unie.
On sépare les deux couches par le signe de la normale selon l'axe le plus fin,
on garde la couche la plus détaillée (écart-type des couleurs) et chaque sommet
de l'autre couche prend l'UV de son plus proche voisin peint.

usage : python3 mirror_flag_uv.py in.glb out.glb ymin ymax [zmax]
(boîte de la bannière dans le repère du GLB, Y vers le haut)
"""
import io, sys
import numpy as np
from PIL import Image
from rigid_weapon import load, save, view


def main():
    src, dst, ymin, ymax = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
    zmax = float(sys.argv[5]) if len(sys.argv) > 5 else 9.0
    j, binb = load(src)
    pr = j["meshes"][0]["primitives"][0]
    P, _, _ = view(j, binb, pr["attributes"]["POSITION"])
    N, _, _ = view(j, binb, pr["attributes"]["NORMAL"])
    UVv, uoff, _ = view(j, binb, pr["attributes"]["TEXCOORD_0"])
    UV = UVv.astype(float).copy()
    mat = j["materials"][pr.get("material", 0)]
    img = j["images"][j["textures"][mat["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]]
    bv = j["bufferViews"][img["bufferView"]]
    o = bv.get("byteOffset", 0)
    T = np.asarray(Image.open(io.BytesIO(bytes(binb[o:o + bv["byteLength"]]))).convert("RGB")).astype(float)
    reg = (P[:, 1] >= ymin) & (P[:, 1] <= ymax) & (P[:, 2] <= zmax)
    Q = P[reg]
    _, _, vt = np.linalg.svd(Q - Q.mean(0), full_matrices=False)
    thin = vt[2]
    s = N[reg] @ thin
    A = np.where(reg)[0][s > 0.3]
    B = np.where(reg)[0][s < -0.3]

    def detail(ix):
        px = (np.clip(UV[ix, 0], 0, 1) * (T.shape[1] - 1)).astype(int)
        py = (np.clip(UV[ix, 1], 0, 1) * (T.shape[0] - 1)).astype(int)
        c = T[py, px]
        return c.std(0).mean() + c.mean() * 0.2

    da, db = detail(A), detail(B)
    good, bad = (A, B) if da >= db else (B, A)
    # voisin le plus proche dans le plan de la bannière
    ax = vt[:2]
    G2 = P[good] @ ax.T
    for i in bad:
        p2 = P[i] @ ax.T
        k = np.argmin(((G2 - p2) ** 2).sum(1))
        UV[i] = UV[good[k]]
    binb[uoff:uoff + UV.size * 4] = UV.astype(np.float32).tobytes()
    save(dst, j, binb)
    print("couche peinte %d sommets (détail %.1f), couche nue %d sommets (détail %.1f) -> UV recopiées"
          % (len(good), max(da, db), len(bad), min(da, db)))


if __name__ == "__main__":
    main()
