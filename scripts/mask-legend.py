"""Repaint the Yanis V18 legend/credits/trailer-thumbnail panel (east edge of the image) in ocean blue.
The panel holds trailer frames (Rockstar copyright), so we do not ship it. Credit is given in the app instead.
Everything east of game X = 3500 m is repainted. Run once over public/tiles/leonida (idempotent)."""
import glob, re
from PIL import Image
OCEAN = (44, 103, 164)
CUT_X = 3500.0
n = 0
for f in glob.glob("public/tiles/leonida/*/*.jpg"):
    z = int(f.split("/")[-2]); y, x = map(int, re.findall(r"(\d+),(\d+)\.jpg", f)[0])
    mppx = 32 / 2 ** z
    first_col = (CUT_X + 16384) / mppx - x * 256  # tile-local pixel where X == CUT_X
    if first_col >= 256: continue
    im = Image.open(f).convert("RGB"); c = max(0, int(first_col))
    im.paste(OCEAN, (c, 0, 256, 256)); im.save(f, quality=88); n += 1
print("masked", n, "tiles")
