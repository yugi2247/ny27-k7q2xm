"""Re-dresses his avatar (me.glb) in the brown suede jacket / cream tee / black baggy jeans look.
Usage: python3 tools/outfit_him.py <original-me.glb> <output-me.glb>
- repaints the clothes texture (jacket, cream tee showing at the front, black jeans)
- widens the legs of the jeans (baggy fit) by editing the vertex positions"""
import json, struct, sys, io
import numpy as np
from PIL import Image, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + jl])
bin_ = bytearray(b[20 + jl + 8:])

# ---- 1. texture --------------------------------------------------------------------------------
mat = [m for m in j['materials'] if m['name'] == 'avaturn_look_0_material'][0]
tex = j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]
img_i = tex['source']
bv_i = j['images'][img_i]['bufferView']
bv = j['bufferViews'][bv_i]
old = bytes(bin_[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])
im = Image.open(io.BytesIO(old)).convert('RGB')
A = np.asarray(im).astype(np.float32)
H, W, _ = A.shape
yy, xx = np.mgrid[0:H, 0:W]
rng = np.random.default_rng(7)
grain = rng.normal(0, 1, (H, W)).astype(np.float32)
grain = np.asarray(Image.fromarray(((grain * 40) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) - 128

lum = A.mean(axis=2)
from scipy import ndimage as ndi
neutral = (np.abs(A[..., 0] - A[..., 1]) <= 2) & (np.abs(A[..., 1] - A[..., 2]) <= 2) & (lum > 20) & (lum < 60)
extra = ndi.binary_dilation(neutral & (yy >= 598), iterations=4) & (A.mean(axis=2) < 70)    # the grey cloth pieces in the lower right
shirtzone = (yy <= 412) | ((xx >= 722) & (yy <= 552)) | extra
jeans = ~shirtzone & ((A[..., 2] - A[..., 0]) > 4) & (xx < 775)    # the navy denim (bluish)
jeans |= ~shirtzone & (xx < 735) & (lum > 20)                      # + its stitching / wear
from scipy import ndimage as ndi
upper = shirtzone
shirt = ndi.binary_closing((lum > 8) & upper, iterations=6)
shirt = ndi.binary_dilation(shirt, iterations=2) & upper
cloth = shirt & ~jeans                                              # the shirt pieces

out = A.copy()
# black washed denim: keep the wear pattern, drop the blue
l = lum[jeans]
out[jeans] = np.stack([l * 0.42 + 9, l * 0.43 + 10, l * 0.46 + 12], axis=1)

# brown suede jacket
base = np.array([112, 80, 56], np.float32)
out[cloth] = base + grain[cloth][:, None] * 0.35
# front panel: the open jacket shows a cream tee down the middle
fx0, fx1, fy0, fy1 = 315, 715, 0, 412
cx = 515
half = 40 - 16 * np.clip((yy - 40) / 360.0, 0, 1)       # V of the tee, narrower lower down
tee = (xx >= fx0) & (xx <= fx1) & (yy >= fy0) & (yy <= fy1) & (np.abs(xx - cx) < half) & (yy > 14) & cloth
cream = np.array([232, 226, 212], np.float32)
out[tee] = cream + grain[tee][:, None] * 0.25
# a zip / edge line beside the tee, and a darker ribbed hem
edge = (xx >= fx0) & (xx <= fx1) & (yy >= 30) & (yy <= fy1) & (np.abs(np.abs(xx - cx) - half) < 3.2) & cloth
out[edge] = np.array([58, 42, 30], np.float32)
hem = (xx >= 300) & (xx <= 720) & (yy >= 380) & (yy <= 412) & cloth
out[hem] = np.array([88, 62, 44], np.float32) + grain[hem][:, None] * 0.3
hemb = (xx >= 725) & (xx <= 1015) & (yy >= 515) & (yy <= 552) & cloth
out[hemb] = np.array([88, 62, 44], np.float32) + grain[hemb][:, None] * 0.3
Image.fromarray(out.clip(0, 255).astype(np.uint8)).save('/tmp/claude-0/out/him_look.png')
buf = io.BytesIO(); Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(buf, 'JPEG', quality=90)
new_img = buf.getvalue()

# ---- 2. baggy jeans -----------------------------------------------------------------------------
node = [n for n in j['nodes'] if n.get('name') == 'avaturn_look_0'][0]
pr = j['meshes'][node['mesh']]['primitives'][0]
a = j['accessors'][pr['attributes']['POSITION']]
abv = j['bufferViews'][a['bufferView']]
o = abv.get('byteOffset', 0) + a.get('byteOffset', 0)
P = np.frombuffer(bin_, dtype='<f4', count=a['count'] * 3, offset=o).reshape(-1, 3).copy()
y = P[:, 1]
legs = y < 0.93
# straight, wide, even legs: every height of each leg is pushed to the same radius around a fixed leg axis
RT = 0.092                       # radius of the baggy leg
ZC = -0.02
bins = np.arange(0.04, 0.96, 0.04)
w = np.clip((0.93 - y) / 0.2, 0, 1); w = w * w * (3 - 2 * w)      # eases in over the hips
for side in (1, -1):
    m = legs & (np.sign(P[:, 0]) == side)
    cxl = side * 0.1
    d = np.stack([P[m, 0] - cxl, P[m, 2] - ZC], axis=1)
    r = np.linalg.norm(d, axis=1) + 1e-6
    ym = y[m]
    rm = np.array([r[(ym >= b0 - 0.04) & (ym < b0 + 0.04)].mean() if ((ym >= b0 - 0.04) & (ym < b0 + 0.04)).any() else np.nan for b0 in bins])
    ok = ~np.isnan(rm)
    rmean = np.interp(ym, bins[ok], rm[ok])
    k = 1 + w[m] * (RT / rmean - 1)
    nd = d * k[:, None]
    nx = cxl + nd[:, 0]
    nx = np.where(side * nx < 0.012, side * 0.012, nx)          # never cross the middle
    P[m, 0] = nx
    P[m, 2] = ZC + nd[:, 1]
bin_[o:o + a['count'] * 12] = P.astype('<f4').tobytes()
a['min'] = P.min(0).tolist(); a['max'] = P.max(0).tolist()

# ---- 3. repack ----------------------------------------------------------------------------------
chunks = []
for i, v in enumerate(j['bufferViews']):
    s = v.get('byteOffset', 0)
    d = new_img if i == bv_i else bytes(bin_[s:s + v['byteLength']])
    chunks.append((i, d))
nb = bytearray()
for i, d in chunks:
    while len(nb) % 4: nb.append(0)
    j['bufferViews'][i]['byteOffset'] = len(nb); j['bufferViews'][i]['byteLength'] = len(d)
    nb += d
while len(nb) % 4: nb.append(0)
j['buffers'][0]['byteLength'] = len(nb)
js = json.dumps(j, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(nb)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(nb)) + b'BIN\0' + bytes(nb)
open(dst, 'wb').write(glb)
print('ok', len(glb))
