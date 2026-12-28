"""Re-dresses her avatar (her.glb) in a long maroon block-print kurta (anarkali):
- the short skirt is stretched down to the ankles and flared
- the clothes texture is repainted (maroon, gold buttis, navy-and-gold hem border, gold neck trim)
Usage: python3 tools/outfit_her.py <original-her.glb> <output-her.glb>"""
import json, struct, sys, io
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + jl])
bin_ = bytearray(b[20 + jl + 8:])

def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    ct = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]; nc = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return a, o, np.frombuffer(bin_, dtype=ct, count=a['count'] * nc, offset=o).reshape(-1, nc)

node = [n for n in j['nodes'] if n.get('name') == 'avaturn_look_0'][0]
pr = j['meshes'][node['mesh']]['primitives'][0]
aP, oP, P = acc(pr['attributes']['POSITION']); P = P.copy()
_, _, U = acc(pr['attributes']['TEXCOORD_0'])
_, _, I = acc(pr['indices']); I = I.reshape(-1, 3)

# ---- 1. a hip-length, gently flared kurta (the original skirt, shortened and a little looser) ---
Y0, HEM = 1.02, 0.68
S = (Y0 - HEM) / (Y0 - float(P[:, 1].min()))
skirt = P[:, 1] < Y0
newy = P[:, 1].copy()
newy[skirt] = Y0 - (Y0 - P[skirt, 1]) * S
u = np.clip((Y0 - newy) / (Y0 - HEM), 0, 1)
flare = 1 + 0.3 * u
P2 = P.copy(); P2[:, 1] = newy
P2[:, 0] = P[:, 0] * flare
P2[:, 2] = (P[:, 2] + 0.01) * flare - 0.01
bin_[oP:oP + aP['count'] * 12] = P2.astype('<f4').tobytes()
aP['min'] = P2.min(0).tolist(); aP['max'] = P2.max(0).tolist()

# ---- 2. texture: rasterise the mesh into UV space carrying world position --------------------
mat = [m for m in j['materials'] if m['name'] == 'avaturn_look_0_material'][0]
tex = j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]
img_i = tex['source']; bv_i = j['images'][img_i]['bufferView']; bv = j['bufferViews'][bv_i]
W = H = 1024
cover = np.zeros((H, W), bool)
wx = np.zeros((H, W), np.float32); wy = np.zeros((H, W), np.float32); wz = np.zeros((H, W), np.float32)
for t in I:
    uv = U[t] * [W, H]
    x0, y0 = np.floor(uv.min(0)).astype(int) - 1; x1, y1 = np.ceil(uv.max(0)).astype(int) + 1
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W - 1), min(y1, H - 1)
    if x1 <= x0 or y1 <= y0: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    (ax, ay), (bx, by), (cx, cy) = uv
    d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(d) < 1e-9: continue
    l1 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / d
    l2 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / d
    l3 = 1 - l1 - l2
    m = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
    pos = l1[..., None] * P2[t[0]] + l2[..., None] * P2[t[1]] + l3[..., None] * P2[t[2]]
    sl = (slice(y0, y1 + 1), slice(x0, x1 + 1))
    cover[sl] |= m
    wx[sl][m] = pos[..., 0][m]; wy[sl][m] = pos[..., 1][m]; wz[sl][m] = pos[..., 2][m]
# bleed the world position a few pixels outward so the seams have no dark edge
idx = ndi.distance_transform_edt(~cover, return_distances=False, return_indices=True)
wx, wy, wz = wx[idx[0], idx[1]], wy[idx[0], idx[1]], wz[idx[0], idx[1]]
dist = ndi.distance_transform_edt(cover)          # distance from the edge of each cut piece

rng = np.random.default_rng(3)
grain = rng.normal(0, 1, (H, W)).astype(np.float32)
grain = np.asarray(Image.fromarray(((grain * 40) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.4))).astype(np.float32) - 128
# a plain purple kurta: no print, just a little cloth texture and a slightly deeper tone at the hem
out = np.zeros((H, W, 3), np.float32)
base = np.array([100, 44, 128], np.float32)
out[:] = base + grain[..., None] * 0.3
img = Image.fromarray(out.clip(0, 255).astype(np.uint8))
img.save('/tmp/claude-0/out/her_look_new.png')
buf = io.BytesIO(); img.save(buf, 'JPEG', quality=92); new_img = buf.getvalue()

# ---- 3. repack ---------------------------------------------------------------------------------
chunks = []
for i, v in enumerate(j['bufferViews']):
    s = v.get('byteOffset', 0)
    chunks.append((i, new_img if i == bv_i else bytes(bin_[s:s + v['byteLength']])))
nb = bytearray()
for i, d in chunks:
    while len(nb) % 4: nb.append(0)
    j['bufferViews'][i]['byteOffset'] = len(nb); j['bufferViews'][i]['byteLength'] = len(d)
    nb += d
while len(nb) % 4: nb.append(0)
j['buffers'][0]['byteLength'] = len(nb)
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(dst, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(nb)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(nb)) + b'BIN\0' + bytes(nb))
print('ok')
