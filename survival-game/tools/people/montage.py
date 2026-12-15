import sys
from PIL import Image
out, cols, t = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
rows = (len(t) + cols - 1) // cols
W = Image.new('RGB', (cols * 560, rows * 720))
for i, f in enumerate(t): W.paste(Image.open(f).resize((560, 720)), ((i % cols) * 560, (i // cols) * 720))
W.save(out, quality=86)
