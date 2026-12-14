#!/usr/bin/env python3
"""Builds the small instrument sound files Hearthreach's music plays.

Source: FluidR3_GM soundfont by Frank Wen, Creative Commons Attribution 3.0
(per-note MP3s from github.com/gleitz/midi-js-soundfonts). Only single recorded notes
are used; every tune is our own composition.

Each instrument becomes one mono MP3 "sprite": a few notes spaced a few semitones apart,
each in a fixed-length slot. The game pitch-shifts the nearest note to play any pitch.

usage: tools/build_instruments.py <cache dir> <out dir> <map js>
"""
import base64, json, os, re, subprocess, sys, tempfile, urllib.request

# game name: (soundfont name, lowest midi, highest midi, step, slot seconds)
INSTRUMENTS = {
    'fiddle': ('fiddle', 45, 89, 3, 2.6),
    'flute': ('flute', 64, 93, 3, 2.4),
    'lowwhistle': ('pan_flute', 52, 86, 3, 2.4),
    'accordion': ('accordion', 52, 86, 3, 2.2),
    'horn': ('french_horn', 43, 79, 4, 2.4),
    'guitar': ('acoustic_guitar_steel', 40, 88, 4, 2.2),
    'banjo': ('banjo', 48, 88, 4, 1.6),
    'harp': ('orchestral_harp', 48, 90, 4, 2.6),
    'bass': ('acoustic_bass', 28, 52, 4, 1.6),
    'taiko': ('taiko_drum', 45, 45, 1, 1.4),
}
NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
SR = 32000

def note_name(m): return NAMES[m % 12] + str(m // 12 - 1)

def main(cache, out, mapjs):
    os.makedirs(cache, exist_ok=True); os.makedirs(out, exist_ok=True)
    table = {}
    for game, (sf, lo, hi, step, slot) in INSTRUMENTS.items():
        path = os.path.join(cache, sf + '-mp3.js')
        if not os.path.exists(path):
            urllib.request.urlretrieve(f'https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM/{sf}-mp3.js', path)
        notes = dict(re.findall(r'"([A-G]b?\d)":\s*"data:audio/mp3;base64,([^"]+)"', open(path).read()))
        midis = list(range(lo, hi + 1, step))
        with tempfile.TemporaryDirectory() as tmp:
            parts = []
            for i, m in enumerate(midis):
                src = os.path.join(tmp, f'{i}.mp3'); open(src, 'wb').write(base64.b64decode(notes[note_name(m)]))
                wav = os.path.join(tmp, f'{i}.wav')
                # drop leading silence, fit the slot, fade the tail so slots never click
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', str(SR), '-af',
                                f'silenceremove=start_periods=1:start_threshold=-50dB,apad,atrim=0:{slot},afade=t=out:st={slot - 0.25}:d=0.25',
                                wav], check=True)
                # bring every note up to the same peak so the game controls the balance
                vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', wav, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
                peak = float(re.search(r'max_volume: (-?[\d.]+) dB', vd).group(1))
                norm = os.path.join(tmp, f'{i}n.wav')
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', f'volume={-3 - peak}dB', norm], check=True)
                parts.append(norm)
            lst = os.path.join(tmp, 'list.txt'); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-ac', '1', '-ar', str(SR),
                            '-c:a', 'libmp3lame', '-b:a', '48k', os.path.join(out, game + '.mp3')], check=True)
        table[game] = {'notes': midis, 'slot': slot}
        print(game, len(midis), 'notes', os.path.getsize(os.path.join(out, game + '.mp3')) // 1024, 'KB')
    with open(mapjs, 'w') as f:
        f.write('// Made by tools/build_instruments.py. Recorded single notes from the FluidR3_GM soundfont\n')
        f.write('// by Frank Wen, Creative Commons Attribution 3.0 (credited in the game Menu).\n')
        f.write('export const SAMPLE_MAP = ' + json.dumps(table) + ';\n')

if __name__ == '__main__':
    main(*sys.argv[1:4])
