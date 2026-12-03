#!/usr/bin/env python3
"""Bikin tabel font pixel buat bot (runtime Node, tanpa dependency).

Sumber: Press Start 2P (OFL) — font arcade 8x8 piksel, monospace.
Tiap glyph dirender di ukuran native (8px), di-threshold jadi 1-bit,
lalu di-pack jadi base64 (8 byte per glyph) → masuk `src/utils/pixelfont.js`.

Jalanin: PYTHONPATH=/tmp/pil python3 tools/make-font.py [path-ttf]
"""
import base64
import os
import sys

from PIL import Image, ImageDraw, ImageFont

TTF = sys.argv[1] if len(sys.argv) > 1 else '/tmp/PressStart2P.ttf'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'utils', 'pixelfont.js')
SIZE = 8
CHARS = ''.join(chr(c) for c in range(32, 127))



# Karakter non-ASCII yang dipakai teks bot — digambar manual (8x8).
OVERRIDES = {
    '▸': ['........', '..#.....', '..##....', '..###...', '..####..', '..###...', '..##....', '..#.....'],
    '•': ['........', '........', '........', '...##...', '...##...', '........', '........', '........'],
    '—': ['........', '........', '........', '.######.', '........', '........', '........', '........'],
    '–': ['........', '........', '........', '..####..', '........', '........', '........', '........'],
    '→': ['........', '....#...', '.....#..', '########', '.....#..', '....#...', '........', '........'],
    '←': ['........', '...#....', '..#.....', '########', '..#.....', '...#....', '........', '........'],
    '✓': ['........', '......##', '.....##.', '....##..', '#..##...', '.###....', '..#.....', '........'],
    '✗': ['........', '.#....#.', '..#..#..', '...#....', '..#..#..', '.#....#.', '........', '........'],
    '…': ['........', '........', '........', '........', '........', '..#.#.#.', '........', '........'],
    '★': ['........', '...#....', '..###...', '.#####..', '..###...', '..#.#...', '........', '........'],
    '°': ['........', '..###...', '..#.#...', '..###...', '........', '........', '........', '........'],
    '×': ['........', '........', '.#...#..', '..#.#...', '...#....', '..#.#...', '.#...#..', '........'],
    '▱': ['........', '........', '.######.', '.#....#.', '.#....#.', '.######.', '........', '........'],
    '▰': ['........', '........', '.######.', '.######.', '.######.', '.######.', '........', '........'],
    '▸': ['........', '..#.....', '..##....', '..###...', '..####..', '..###...', '..##....', '..#.....'],
}


def render_override(rows):
    out = bytearray(8)
    for y, row in enumerate(rows):
        v = 0
        for x, ch in enumerate(row[:8]):
            if ch == '#':
                v |= 1 << (7 - x)
        out[y] = v
    return bytes(out)


def render(ch):
    fnt = ImageFont.truetype(TTF, SIZE)
    img = Image.new('L', (SIZE * 2, SIZE * 2), 0)
    d = ImageDraw.Draw(img)
    d.text((0, 0), ch, font=fnt, fill=255)
    img = img.crop((0, 0, SIZE, SIZE))
    out = bytearray(SIZE)
    for y in range(SIZE):
        row = 0
        for x in range(SIZE):
            if img.getpixel((x, y)) > 110:
                row |= 1 << (7 - x)  # MSB = piksel paling kiri
        out[y] = row
    return bytes(out)


def main():
    data = {ch: base64.b64encode(render(ch)).decode() for ch in CHARS}
    for ch, rows in OVERRIDES.items():
        data[ch] = base64.b64encode(render_override(rows)).decode()
    body = ',\n'.join('  %s: %s' % (repr(ch), repr(b)) if False else '  %r: %r' % (ch, b) for ch, b in data.items())
    js = """/**
 * 🔤 Font pixel 8x8 (Press Start 2P, SIL OFL) — sudah dibakar jadi bitmap.
 *
 * Dibuat pakai `tools/make-font.py`. Tiap glyph = 8 byte (64 bit, 1 = nyala),
 * disimpan base64 biar file-nya ringkas dan nggak butuh dependency apa pun
 * di runtime. Bot cuma nge-blit bitmap, jadi render-nya cepat & identik di semua device.
 */
'use strict';

const SIZE = %d;
const RAW = {
%s
};

const GLYPHS = new Map();
for (const [ch, b64] of Object.entries(RAW)) {
  GLYPHS.set(ch, Buffer.from(b64, 'base64'));
}

/** Bitmap 1-bit buat satu karakter (fallback: '?'). */
function glyph(ch) {
  return GLYPHS.get(ch) || GLYPHS.get('?');
}

module.exports = { SIZE, ADV: SIZE, glyph, GLYPHS };
""" % (SIZE, body)
    with open(OUT, 'w') as f:
        f.write(js)
    print('✅ %s — %d glyph, %d byte' % (os.path.relpath(OUT), len(data), os.path.getsize(OUT)))


if __name__ == '__main__':
    main()
