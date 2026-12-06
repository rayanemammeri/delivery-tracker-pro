"""Planche contact : python3 scripts/contact.py sortie.jpg img1 img2 ... (3 colonnes)"""
import sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
W, H = 640, 360
cols = 3; rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (W * cols, H * rows), 'black')
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((W, H))
    ImageDraw.Draw(im).text((8, 6), f.split('/')[-1], fill='yellow')
    sheet.paste(im, ((i % cols) * W, (i // cols) * H))
sheet.save(out, quality=85)
