"""Renders the Curbsy 9:16 ads from AI clips, real app screens, voiceover and captions.

python3 render.py <timeline.json> <out.mp4>
"""
import json, subprocess, sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS = 1080, 1920, 30
AD = os.path.dirname(os.path.abspath(__file__))
BG = (245, 243, 238)
GREEN = (22, 128, 61)
FONT_B = '/usr/share/fonts/truetype/inter/Inter-Bold.ttf'
FONT_X = '/usr/share/fonts/truetype/inter/Inter-ExtraBold.ttf'
FONT_M = '/usr/share/fonts/truetype/inter/Inter-Medium.ttf'


def font(path, size):
    for p in [path, path.replace('/inter/', '/Inter/')]:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    out = subprocess.run(['fc-match', '-f', '%{file}', 'Inter:' + ('extrabold' if 'Extra' in path else 'bold' if 'Bold' in path else 'medium')], capture_output=True, text=True).stdout
    return ImageFont.truetype(out, size)


def clip_frames(path, start, dur):
    cmd = ['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(dur), '-i', path,
           '-vf', f'scale={W}:{H}:flags=lanczos,fps={FPS}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    raw = subprocess.run(cmd, capture_output=True).stdout
    n = len(raw) // (W * H * 3)
    return [Image.frombuffer('RGB', (W, H), raw[i * W * H * 3:(i + 1) * W * H * 3]) for i in range(n)]


def rounded(im, r):
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, im.width - 1, im.height - 1], r, fill=255)
    out = im.convert('RGBA'); out.putalpha(m)
    return out


_phone_cache = {}


def phone(screen_path, ph=1400):
    key = (screen_path, ph)
    if key in _phone_cache:
        return _phone_cache[key]
    s = Image.open(screen_path).convert('RGB')
    pw = round(s.width * ph / s.height)
    s = s.resize((pw, ph), Image.LANCZOS)
    bezel = 14
    body = Image.new('RGBA', (pw + bezel * 2, ph + bezel * 2), (0, 0, 0, 0))
    ImageDraw.Draw(body).rounded_rectangle([0, 0, body.width - 1, body.height - 1], 92, fill=(22, 22, 22, 255))
    body.alpha_composite(rounded(s, 80), (bezel, bezel))
    shadow = Image.new('RGBA', (body.width + 120, body.height + 120), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([60, 80, 60 + body.width, 80 + body.height], 92, fill=(0, 0, 0, 60))
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    _phone_cache[key] = (body, shadow, s.width / Image.open(screen_path).width)
    return _phone_cache[key]


def ease(t):
    return 0.5 - 0.5 * math.cos(math.pi * max(0, min(1, t)))


def screen_frames(seg):
    body, shadow, k = phone(os.path.join(AD, seg['screen']))
    n = round(seg['dur'] * FPS)
    frames = []
    for i in range(n):
        t = i / FPS
        bg = Image.new('RGBA', (W, H), BG + (255,))
        # gentle push-in, and an optional zoom toward a point late in the shot
        z = 1.0 + 0.025 * (t / seg['dur'])
        x0 = (W - body.width) // 2
        y0 = 440
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        layer.alpha_composite(shadow, (x0 - 60, y0 - 60))
        layer.alpha_composite(body, (x0, y0))
        tap = seg.get('tap')
        if tap and t >= tap['at']:
            p = (t - tap['at']) / 0.45
            if p < 1:
                cx, cy = x0 + 14 + tap['x'] * k, y0 + 14 + tap['y'] * k
                r = 40 + 30 * p
                d = ImageDraw.Draw(layer)
                d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, int(150 * (1 - p))), outline=(0, 0, 0, int(70 * (1 - p))), width=3)
        bg.alpha_composite(layer)
        im = bg.convert('RGB')
        if z != 1:
            zw, zh = round(W / z), round(H / z)
            fx, fy = seg.get('focus', (0.5, 0.45))
            l = int((W - zw) * fx); tp = int((H - zh) * fy)
            im = im.crop((l, tp, l + zw, tp + zh)).resize((W, H), Image.LANCZOS)
        frames.append(im)
    return frames


def end_frames(seg):
    icon = Image.open(os.path.join(AD, 'assets/icon.png')).convert('RGB').resize((300, 300), Image.LANCZOS)
    icon = rounded(icon, 68)
    n = round(seg['dur'] * FPS)
    f1, f2, f3 = font(FONT_X, 120), font(FONT_M, 54), font(FONT_B, 50)
    frames = []
    for i in range(n):
        t = i / FPS
        a = ease(t / 0.35)
        im = Image.new('RGBA', (W, H), BG + (255,))
        y = int(560 + 30 * (1 - a))
        im.alpha_composite(icon, ((W - 300) // 2, y))
        d = ImageDraw.Draw(im)
        def center(text, f, yy, fill):
            w = d.textlength(text, font=f)
            d.text(((W - w) / 2, yy), text, font=f, fill=fill)
        center('Curbsy', f1, y + 350, (20, 20, 20))
        center(seg.get('line1', 'Free stuff near you'), f2, y + 500, (90, 90, 90))
        # App Store line in a plain green button shape
        label = seg.get('line2', 'Free on the App Store')
        bw = d.textlength(label, font=f3) + 110
        bx, by = (W - bw) / 2, y + 640
        d.rounded_rectangle([bx, by, bx + bw, by + 120], 60, fill=GREEN)
        center(label, f3, by + 30, (255, 255, 255))
        frames.append(im.convert('RGB'))
    return frames


def wrap(d, text, f, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        nxt = (cur + ' ' + w).strip()
        if d.textlength(nxt, font=f) <= maxw:
            cur = nxt
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines


def caption_layer(text, y_center, size=64):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    f = font(FONT_X, size)
    lines = wrap(d, text, f, W - 180)
    lh = size * 1.22
    y0 = y_center - lh * len(lines) / 2
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh); y = y0
    for ln in lines:
        w = sd.textlength(ln, font=f)
        sd.text(((W - w) / 2, y + 4), ln, font=f, fill=(0, 0, 0, 150), stroke_width=8, stroke_fill=(0, 0, 0, 150))
        y += lh
    layer.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    y = y0
    for ln in lines:
        w = d.textlength(ln, font=f)
        d.text(((W - w) / 2, y), ln, font=f, fill=(255, 255, 255), stroke_width=5, stroke_fill=(17, 17, 17))
        y += lh
    return layer


def main():
    tl = json.load(open(sys.argv[1]))
    out = sys.argv[2]
    frames, clip_audio = [], []
    t0 = 0.0
    for seg in tl['segments']:
        if seg['kind'] == 'clip':
            fr = clip_frames(os.path.join(AD, 'clips', seg['clip']), seg.get('start', 0), seg['dur'])
            clip_audio.append((seg['clip'], seg.get('start', 0), seg['dur'], t0, seg.get('vol', 0.35)))
        elif seg['kind'] == 'screen':
            fr = screen_frames(seg)
        else:
            fr = end_frames(seg)
        seg['t0'] = t0
        frames += fr
        t0 += len(fr) / FPS
    total = len(frames) / FPS
    caps = [(c['t'], c['t'] + c['dur'], caption_layer(c['text'], c.get('y', 1240), c.get('size', 68))) for c in tl['captions']]
    tmp = out + '.video.mp4'
    if os.environ.get('KEEP') and os.path.exists(tmp):
        frames = []
    if frames:
      enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
      for i, im in enumerate(frames):
        t = i / FPS
        im = im.convert('RGBA')
        for a, b, layer in caps:
            if a <= t < b:
                im.alpha_composite(layer)
        enc.stdin.write(im.convert('RGB').tobytes())
      enc.stdin.close(); enc.wait()
    # Audio: clip ambience (quiet) + voiceover lines
    inputs, filters, n = [], [], 0
    for clip, start, dur, at, vol in clip_audio:
        inputs += ['-ss', str(start), '-t', str(dur), '-i', os.path.join(AD, 'clips', clip)]
        filters.append(f'[{n+1}:a]aresample=48000,volume={vol},afade=t=in:d=0.15,afade=t=out:st={dur - 0.2}:d=0.2,adelay={int(at * 1000)}:all=1[a{n}]'); n += 1
    for v in tl['vo']:
        inputs += ['-i', os.path.join(AD, 'vo', v['line'] + '.wav')]
        filters.append(f'[{n+1}:a]aresample=48000,volume=1.6,adelay={int(v["t"] * 1000)}:all=1[a{n}]'); n += 1
    mix = ''.join(f'[a{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0,apad,atrim=0:{total},loudnorm=I=-14:TP=-1.5[aout]'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp] + inputs + ['-filter_complex', ';'.join(filters + [mix]),
                    '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out], check=True)
    print(out, round(total, 2), 's')


if __name__ == '__main__':
    main()
