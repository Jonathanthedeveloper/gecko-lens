"""Builds the dApp Store listing images from the app icon and emulator screenshots.

  python3 store/make-assets.py                 # icon + banner
  python3 store/make-assets.py shots/*.png     # also frame screenshots to 9:16 (1080x1920)

Writes to store/out/.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
OUT = os.path.join(HERE, 'out')
FONTS = os.path.join(APP, 'node_modules/@expo-google-fonts/space-grotesk')
BOLD = os.path.join(FONTS, '700Bold/SpaceGrotesk_700Bold.ttf')
MEDIUM = os.path.join(FONTS, '500Medium/SpaceGrotesk_500Medium.ttf')

BG = (10, 10, 11)
FG = (242, 242, 243)
MUTED = (142, 142, 150)
LIME = (180, 240, 60)
os.makedirs(OUT, exist_ok=True)

icon = Image.open(os.path.join(APP, 'assets/images/icon.png')).convert('RGBA')


def vertical_gradient(size, top, bottom):
    w, h = size
    g = Image.new('RGB', (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        g.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return g.resize((w, h))


# 1. Store icon: 512x512, no transparency. Fill the rounded corners with the tile's own gradient.
tile = vertical_gradient(icon.size, (23, 37, 28), (15, 25, 19)).convert('RGBA')
tile.alpha_composite(icon)
tile.convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, 'icon-512.png'))

# 2. Banner: 1200x600. The store draws the app icon over its lower left, so text sits top-left
#    and the lens mark sits right.
W, H = 1200, 600
banner = Image.new('RGB', (W, H), BG)
glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse((700, 40, 1180, 520), fill=(180, 240, 60, 46))
banner.paste(glow.filter(ImageFilter.GaussianBlur(90)), (0, 0), glow.filter(ImageFilter.GaussianBlur(90)))
mark = icon.crop((215, 215, 815, 815)).resize((420, 420), Image.LANCZOS)
# Keep only the lens (drop the tile's dark background) by masking pixels close to the tile colour.
px = mark.load()
for y in range(mark.height):
    for x in range(mark.width):
        r, g, b, a = px[x, y]
        if r < 40 and g < 50 and b < 40 and not (x - 170) ** 2 + (y - 170) ** 2 < 125 ** 2:
            px[x, y] = (r, g, b, 0)
banner.paste(mark, (730, 90), mark)
d = ImageDraw.Draw(banner)
d.text((72, 92), 'Gecko Lens', font=ImageFont.truetype(MEDIUM, 34), fill=LIME)
d.text((68, 140), 'Is it a rug?', font=ImageFont.truetype(BOLD, 92), fill=FG)
small = ImageFont.truetype(MEDIUM, 30)
d.text((72, 266), 'Check any Solana token', font=small, fill=MUTED)
d.text((72, 306), 'before you buy.', font=small, fill=MUTED)
banner.save(os.path.join(OUT, 'banner-1200x600.png'))

# 3. Screenshots: fit each phone capture inside 1080x1920 (9:16) on the app background.
for i, path in enumerate(sys.argv[1:], start=1):
    shot = Image.open(path).convert('RGB')
    scale = min(1080 / shot.width, 1920 / shot.height)
    shot = shot.resize((round(shot.width * scale), round(shot.height * scale)), Image.LANCZOS)
    frame = Image.new('RGB', (1080, 1920), BG)
    frame.paste(shot, ((1080 - shot.width) // 2, (1920 - shot.height) // 2))
    frame.save(os.path.join(OUT, f'screenshot-{i}.png'), optimize=True)

print('wrote', sorted(os.listdir(OUT)))
