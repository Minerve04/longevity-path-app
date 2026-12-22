"""Icônes et écrans de lancement des versions iPhone et Android, à partir de public/icon-1024.png."""
from glob import glob
from PIL import Image, ImageChops, ImageDraw

FOREST, GOLD, PAPER = (21, 40, 31), (217, 165, 91), (250, 250, 250)
icon = Image.open("public/icon-1024.png").convert("RGB")
red = icon.getchannel("R")
mask = red.point(lambda v: max(0, min(255, round((v - FOREST[0]) * 255 / (GOLD[0] - FOREST[0])))))
mask = mask.crop(mask.point(lambda v: 255 if v > 40 else 0).getbbox())


def helmet(height, color):
    m = mask.resize((round(mask.width * height / mask.height), height), Image.LANCZOS)
    layer = Image.new("RGBA", m.size, color + (0,))
    layer.putalpha(m)
    return layer


def center(size, background, height, color):
    base = Image.new("RGBA", size, background)
    h = helmet(height, color)
    base.alpha_composite(h, ((size[0] - h.width) // 2, (size[1] - h.height) // 2))
    return base


res = "android/app/src/main/res"
for path in glob(f"{res}/mipmap-*/ic_launcher*.png"):
    s = Image.open(path).size
    if "foreground" in path:
        out = center(s, (0, 0, 0, 0), round(s[1] * 0.42), GOLD)
    else:
        big = center((768, 768), FOREST + (255,), 440, GOLD)
        shape = Image.new("L", big.size, 0)
        draw = ImageDraw.Draw(shape)
        draw.ellipse((0, 0, 767, 767), 255) if "round" in path else draw.rounded_rectangle((0, 0, 767, 767), 150, 255)
        big.putalpha(ImageChops.multiply(big.getchannel("A"), shape))
        out = big.resize(s, Image.LANCZOS)
    out.save(path)
for path in glob(f"{res}/drawable*/splash.png"):
    s = Image.open(path).size
    center(s, PAPER + (255,), round(min(s) * 0.26), FOREST).convert("RGB").save(path)
import os
for density, s in {"mdpi": 24, "hdpi": 36, "xhdpi": 48, "xxhdpi": 72, "xxxhdpi": 96}.items():
    os.makedirs(f"{res}/drawable-{density}", exist_ok=True)
    center((s, s), (255, 255, 255, 0), round(s * 0.88), (255, 255, 255)).save(f"{res}/drawable-{density}/ic_stat_ulysse.png")

ios = "ios/App/App/Assets.xcassets"
icon.save(f"{ios}/AppIcon.appiconset/AppIcon-512@2x.png")
for path in glob(f"{ios}/Splash.imageset/*.png"):
    center((2732, 2732), PAPER + (255,), 330, FOREST).convert("RGB").save(path)
