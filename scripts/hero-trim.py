# 主角圖最後一步（由 scripts/hero.mjs 呼叫）：把去背好的姿勢裁到人物、所有姿勢用同一個比例、底部對齊、放進正方形。
#   python hero-trim.py <去背資料夾> <輸出資料夾> <姿勢...>
# 存檔時跟姿勢表切的主角一樣減色成 256 色的調色盤 PNG（scripts/png_pack.py）。
import json
import sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
import png_pack

work, out, poses = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
SIZE = 512          # 輸出邊長
MARGIN = 0.04       # 四周留一點白，描邊濾鏡才不會被切

# 補洞的設定寫在 src/anim/heroes/<主角>.json 的 fill（沒寫就不補），座標都是去背圖（768×768）上的點：
#   base   洞裡完全沒有顏色時填什麼（預設白）
#   lower  下半身的洞改填這個顏色（小恐龍的黃肚子；上半身的洞是牙齒，照 base 填白）
#   keep   { 姿勢: [[x, y]…] } 這幾點所在的洞是真的空隙（發條圈中間、梯子的格子），不補
#   boost  { 姿勢: [x0, y0, x1, y1] } 這一塊整個變淡了（外星人的星星），把不透明度拉回來；第五個數字是雜點的門檻（預設 7）
#   drop   { 姿勢: [x0, y0, x1, y1] } 這一塊清掉（腳下的影子）
cfg_file = Path(__file__).resolve().parent.parent / 'src/anim/heroes' / f'{out.name}.json'
FILL = json.loads(cfg_file.read_text()).get('fill') if cfg_file.exists() else None

def fill_holes(img, pose):
    """
    去背模型會把白肚子、白衣服當成背景挖掉，角色身上就有一塊透明，背景一深就穿幫。
    被身體整個圍住、又不夠不透明的地方就是洞：還留著一點顏色的照原色還原，全空的填設定的顏色。
    去背圖的顏色已經乘過不透明度，所以原色是「顏色 ÷ 不透明度」。
    """
    if not FILL:
        return img
    px = np.array(img).astype(float)
    if pose in FILL.get('drop', {}):
        x0, y0, x1, y1 = FILL['drop'][pose]
        px[y0:y1, x0:x1] = 0
    alpha = px[..., 3].copy()
    raw = np.clip(px[..., :3] * 255 / np.maximum(alpha, 1)[..., None], 0, 255)
    if pose in FILL.get('boost', {}):
        x0, y0, x1, y1, *floor = FILL['boost'][pose]
        part = np.s_[y0:y1, x0:x1]
        strong = np.clip((alpha[part] - (floor[0] if floor else 7)) * 12, 0, 255)
        px[part][..., :3] = np.where((alpha[part] < 250)[..., None], raw[part], px[part][..., :3])
        px[part][..., 3] = np.maximum(alpha[part], strong)
        alpha = px[..., 3].copy()
    h, w = alpha.shape
    # 從外框往裡淹，淹不到的低不透明度就是洞。四周多一圈，角色碰到邊也淹得過去
    wall = Image.fromarray(np.where(np.pad(alpha, 1) < 128, 255, 0).astype('uint8')).copy()
    ImageDraw.floodfill(wall, (0, 0), 128)
    for x, y in FILL.get('keep', {}).get(pose, []):
        ImageDraw.floodfill(wall, (x + 1, y + 1), 128)
    outside = np.array(wall)[1:-1, 1:-1] == 128
    # 外面那一圈柔邊不要動：離外面 2 像素以內的不算洞
    edge = outside.copy()
    for _ in range(2):
        edge = edge | np.roll(edge, 1, 0) | np.roll(edge, -1, 0) | np.roll(edge, 1, 1) | np.roll(edge, -1, 1)
    hole = (alpha < 250) & ~edge
    rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
    base = np.broadcast_to(rgb(FILL.get('base', '#FFFFFF')), px[..., :3].shape).copy()
    if 'lower' in FILL:
        ys = np.nonzero((alpha > 128).any(1))[0]
        base[int(ys[0] + (ys[-1] - ys[0]) * 0.42):] = rgb(FILL['lower'])
    # 不透明度很低時顏色不準，慢慢換成設定的顏色
    k = np.clip((alpha - 6) / 50, 0, 1)[..., None]
    px[..., :3] = np.where(hole[..., None], raw * k + base * (1 - k), px[..., :3])
    px[..., 3] = np.where(hole, 255, alpha)
    return Image.fromarray(np.clip(px, 0, 255).astype('uint8'), 'RGBA')

def drop_shadows(img):
    """
    模型常在腳下畫一圈淡淡的影子，去背後留成一塊跟人物分開的灰色（例如小老鼠 happy）。
    跟最大那塊（人物）分開、幾乎沒有顏色、很透明、又在人物底部附近的色塊，就是影子，清掉。
    2026-10-21 掃過所有主角的姿勢，只有 mouse/happy 與 alien/surprised 符合，其他都不受影響。
    """
    px = np.array(img)
    alpha = px[..., 3]
    mask = alpha > 24
    h, w = mask.shape
    seen = np.zeros((h, w), bool)
    parts = []
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]:
            continue
        seen[y, x] = True
        q, pts = deque([(y, x)]), []
        while q:
            cy, cx = q.popleft()
            pts.append((cy, cx))
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    q.append((ny, nx))
        parts.append(pts)
    if len(parts) < 2:
        return img
    parts.sort(key=len, reverse=True)
    bottom = max(p[0] for p in parts[0])
    for pts in parts[1:]:
        ys = np.array([p[0] for p in pts]); xs = np.array([p[1] for p in pts])
        rgb = px[ys, xs, :3] / 255
        sat = (rgb.max(1) - rgb.min(1)).mean()
        if len(pts) > 200 and sat < 0.05 and px[ys, xs, 3].mean() < 120 and ys.min() > bottom - 40:
            px[ys, xs, 3] = 0
    return Image.fromarray(px)

def clean(img, pose):
    # 去背留下的淡淡雜點、腳下的影子不算進人物範圍
    img = drop_shadows(fill_holes(img.convert('RGBA'), pose))
    a = img.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    return img, a.getbbox()

crops = {}
for pose in poses:
    src = work / f'{pose}.png'
    if not src.exists():
        continue
    img, box = clean(Image.open(src), pose)
    if not box:
        print(f'  {pose}：去背後是空的，跳過'); continue
    crops[pose] = img.crop(box)

if not crops:
    sys.exit(0)
side = max(max(im.width, im.height) for im in crops.values())
canvas = int(side * (1 + MARGIN * 2))
scale = SIZE / canvas
out.mkdir(parents=True, exist_ok=True)
for pose, im in crops.items():
    sheet = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    # 底部對齊：腳站在同一條線上，上面留空；置中
    x = (canvas - im.width) // 2
    y = canvas - int(side * MARGIN) - im.height
    sheet.paste(im, (x, y), im)
    sheet = sheet.resize((SIZE, SIZE), Image.LANCZOS)
    png_pack.save(sheet, out / f'{pose}.png')
    print(f'  {pose}：{im.width}×{im.height} → {SIZE}×{SIZE}（比例 {scale:.2f}）')
