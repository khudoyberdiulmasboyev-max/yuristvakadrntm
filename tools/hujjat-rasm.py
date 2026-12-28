# 1-bet rasmi: python3 tools/hujjat-rasm.py <pdf> <chiqish.jpg> [--namuna]
import sys, subprocess, tempfile, os
from PIL import Image, ImageDraw, ImageFont
pdf, out = sys.argv[1], sys.argv[2]
with tempfile.TemporaryDirectory() as t:
    subprocess.run(['pdftoppm', '-r', '110', '-f', '1', '-l', '1', '-jpeg', pdf, os.path.join(t, 'p')], check=True)
    im = Image.open(os.path.join(t, sorted(os.listdir(t))[0])).convert('RGB')
im.thumbnail((900, 1300))
if '--namuna' in sys.argv:
    W, H = im.size
    # pastki yarmini xiralashtirib, "NAMUNA" yozuvi
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for y in range(int(H * .42), H):
        a = min(235, int((y - H * .42) / (H * .58) * 330)); d.line([(0, y), (W, y)], fill=(255, 255, 255, a))
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(W * .13))
    tx = Image.new('RGBA', (W * 2, H * 2), (0, 0, 0, 0)); td = ImageDraw.Draw(tx)
    for i in range(-2, 6):
        td.text((W * .2, i * W * .45), 'NAMUNA', font=f, fill=(27, 62, 152, 38))
    tx = tx.rotate(30, center=(W, H)).crop((W // 2, H // 2, W // 2 + W, H // 2 + H))
    im = Image.alpha_composite(Image.alpha_composite(im.convert('RGBA'), lay), tx).convert('RGB')
im.save(out, quality=82)
print(out, im.size)
