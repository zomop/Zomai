#!/usr/bin/env python3
"""Render dump embed asli (dari `zomai preview`) jadi gambar mockup ala Discord.

Input : /tmp/preview.json  { emojis: {id: nama_ikon}, embeds: [...] }
Output: gambar PNG (default _review/preview_mockup.png)

Ini cuma alat review: teks & isi persis seperti yang dikirim bot, tipografinya
diperkirakan sendiri (bukan screenshot Discord).
"""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFont

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/preview.json'
OUT = sys.argv[2] if len(sys.argv) > 2 else '_review/preview_mockup.png'
ICON = 'assets/icons'

W = 900            # lebar kartu
PAD = 18
BG = (49, 51, 56)  # #313338
CARD = (43, 45, 49)
TEXT = (219, 222, 225)
MUTED = (148, 155, 164)
HOVER = (35, 37, 42)

def font(size, bold=False):
    base = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else '')
    try:
        return ImageFont.truetype(base, size)
    except Exception:
        return ImageFont.load_default()

TAG = re.compile(r'<:z_i_([a-z_]+):(\d+)>')
_icons = {}

def icon(name, size):
    key = (name, size)
    if key not in _icons:
        path = os.path.join(ICON, name + '.png')
        if os.path.exists(path):
            _icons[key] = Image.open(path).convert('RGBA').resize((size, size), Image.NEAREST)
        else:
            _icons[key] = None
    return _icons[key]

MD = re.compile(r'\*\*|__|`|~~|\*(?=\S)')
def strip_md(t):
    return MD.sub('', t)

def tokens(text, size):
    text = strip_md(text)
    """Pecah teks jadi potongan [(teks|None, ikon|None)]."""
    out, pos = [], 0
    for m in TAG.finditer(text):
        if m.start() > pos:
            out.append((text[pos:m.start()], None))
        out.append((None, icon(m.group(1), size)))
        pos = m.end()
    if pos < len(text):
        out.append((text[pos:], None))
    return out

def wrap(toks, fnt, maxw):
    """Bungkus token jadi baris, ikon ikut dihitung lebarnya."""
    lines, cur, curw = [], [], 0
    for text, ic in toks:
        if ic is not None:
            w = ic.width + 2
            if curw + w > maxw:
                lines.append(cur); cur, curw = [], 0
            cur.append((None, ic)); curw += w
            continue
        for word in re.split(r'(\s+)', text):
            if not word:
                continue
            w = fnt.getlength(word)
            if word.isspace() and curw == 0:
                continue
            if curw + w > maxw and curw > 0:
                lines.append(cur); cur, curw = [], 0
                if word.isspace():
                    continue
            cur.append((word, None)); curw += w
    if cur:
        lines.append(cur)
    return lines

def draw_line(d, x, y, toks, fnt, fill, size):
    cx = x
    for text, ic in toks:
        if ic is not None:
            d._image.paste(ic, (int(cx), int(y + (fnt.size * 0.75 - ic.height))), ic)
            cx += ic.width + 2
        else:
            d.text((cx, y), text, font=fnt, fill=fill)
            cx += fnt.getlength(text)

class Canvas:
    def __init__(self, w, h):
        self.img = Image.new('RGB', (w, h), BG)
        self.d = ImageDraw.Draw(self.img)
        self.d._image = self.img

def text_height(toks, fnt):
    return int(fnt.size * 1.35)

def main():
    data = json.load(open(SRC))
    embeds = data['embeds']

    # --- hitung tinggi total dulu ---
    blocks, total = [], 20
    for e in embeds:
        h = PAD * 2
        rows = []
        if e.get('author', {}).get('name'):
            rows.append(('author', e['author']['name']))
        if e.get('title'):
            rows.append(('title', e['title']))
        if e.get('description'):
            rows.append(('desc', e['description']))
        for f in e.get('fields', []):
            rows.append(('field', f['name'] + '\u2003' + f['value']))
        if e.get('footer', {}).get('text'):
            rows.append(('footer', e['footer']['text']))
        for kind, txt in rows:
            size = {'author': 15, 'title': 20, 'desc': 15, 'field': 14, 'footer': 12}[kind]
            fnt = font(size, bold=(kind in ('title', 'field')))
            lines = wrap(tokens(txt, size), fnt, W - PAD * 2 - 8)
            h += sum(text_height(t, fnt) for t in lines) + (10 if kind in ('title', 'desc') else 4)
        blocks.append((e, h))
        total += h + 14

    cv = Canvas(W + 60, total + 30)
    d, img = cv.d, cv.img
    d.text((24, 14), 'zomai  •  preview visual (pixel icons)', font=font(15, True), fill=MUTED)

    y = 46
    for e, h in blocks:
        accent = e.get('color') or 0x5865F2
        col = ((accent >> 16) & 255, (accent >> 8) & 255, accent & 255)
        x0, x1 = 24, 24 + W
        d.rounded_rectangle([x0, y, x1, y + h], 6, fill=CARD)
        d.rounded_rectangle([x0, y, x0 + 4, y + h], 2, fill=col)
        cy = y + PAD
        rows = []
        if e.get('author', {}).get('name'):
            rows.append(('author', e['author']['name'], 15, False, MUTED))
        if e.get('title'):
            rows.append(('title', e['title'], 20, True, TEXT))
        if e.get('description'):
            rows.append(('desc', e['description'], 15, False, (200, 205, 210)))
        for f in e.get('fields', []):
            rows.append(('field', f['name'] + '   ' + f['value'], 14, True, TEXT))
        if e.get('footer', {}).get('text'):
            rows.append(('footer', e['footer']['text'], 12, False, MUTED))
        for kind, txt, size, bold, fill in rows:
            fnt = font(size, bold)
            indent = 16 if txt.lstrip().startswith('▸') else 0
            lines = wrap(tokens(txt, size), fnt, W - PAD * 2 - 8 - indent)
            for i, ln in enumerate(lines):
                draw_line(d, x0 + PAD + 4 + (indent if i else 0), cy, ln, fnt, fill, size)
                cy += text_height(ln, fnt)
            cy += 10 if kind in ('title', 'desc') else 4
        y += h + 14

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.save(OUT)
    print('✅', OUT, img.size)

if __name__ == '__main__':
    main()
