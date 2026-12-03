#!/usr/bin/env python3
"""
Zomai — generator ikon pixel art (deterministik, tanpa AI).

Prinsip konsistensi:
  1. Semua ikon digambar di kanvas 32x32 tanpa anti-alias (hard edge).
  2. Palet dikunci (12 warna, lihat PALETTE).
  3. Outline tebal dibuat OTOMATIS (dilate alpha) — jadi semua ikon punya garis luar
     yang sama tebalnya, inilah yang bikin kelihatan satu set.
  4. Di-scale 4x pakai NEAREST → 128x128, piksel tetap kotak.

Pakai:  python3 tools/make-icons.py
Output: assets/icons/<nama>.png  + assets/icons/preview.png
"""

import math
import os

from PIL import Image, ImageDraw, ImageFilter

S = 32  # kanvas kerja

PALETTE = {
    'K': (11, 15, 26, 255),      # outline
    'N': (27, 36, 54, 255),      # navy
    'S': (154, 164, 184, 255),   # baja
    'W': (244, 247, 255, 255),   # putih
    'G': (255, 207, 63, 255),    # emas
    'D': (201, 138, 18, 255),    # emas tua
    'C': (56, 224, 255, 255),    # cyan
    'B': (42, 107, 255, 255),    # biru
    'P': (176, 107, 255, 255),   # ungu
    'R': (255, 90, 90, 255),     # merah
    'E': (61, 220, 132, 255),    # hijau
    'O': (255, 140, 66, 255),    # oranye
    'H': (150, 96, 46, 255),     # kayu
    'Y': (255, 236, 150, 255),   # highlight emas
}


def star_points(cx, cy, r_out, r_in, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(rot + i * 180 / n)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def rounded(d, box, r, fill):
    d.rounded_rectangle(box, radius=r, fill=fill)


# ---------- ikon ----------

def coin(d):
    d.ellipse([5, 5, 27, 27], fill=PALETTE['D'])
    d.ellipse([6, 6, 26, 26], fill=PALETTE['G'])
    d.ellipse([9, 9, 23, 23], fill=PALETTE['D'])
    d.ellipse([10, 10, 22, 22], fill=PALETTE['G'])
    # huruf Z tebal
    z = [(12, 12), (21, 12), (21, 15), (15, 18), (15, 19), (21, 19), (21, 22), (12, 22), (12, 19), (18, 16), (18, 15), (12, 15)]
    d.polygon(z, fill=PALETTE['D'])
    d.ellipse([10, 8, 16, 12], fill=PALETTE['Y'])


def gem(d):
    d.polygon([(16, 4), (28, 13), (16, 29), (4, 13)], fill=PALETTE['C'])
    d.polygon([(16, 4), (22, 13), (16, 29), (10, 13)], fill=PALETTE['B'])
    d.polygon([(16, 4), (22, 13), (16, 13)], fill=(255, 255, 255, 120))
    d.line([(4, 13), (28, 13)], fill=PALETTE['K'], width=1)


def fish(d):
    d.ellipse([7, 10, 25, 22], fill=PALETTE['C'])
    d.polygon([(7, 16), (2, 10), (2, 22)], fill=PALETTE['C'])
    d.polygon([(14, 10), (19, 4), (21, 11)], fill=PALETTE['B'])
    d.ellipse([19, 13, 22, 16], fill=PALETTE['K'])
    d.ellipse([19, 13, 20, 14], fill=PALETTE['W'])
    d.arc([10, 13, 22, 21], 200, 340, fill=PALETTE['B'], width=1)


def pickaxe(d):
    # gagang
    d.line([(9, 27), (22, 7)], fill=PALETTE['H'], width=4)
    # kepala melengkung
    d.arc([2, 2, 30, 26], 200, 340, fill=PALETTE['S'], width=5)
    d.arc([2, 2, 30, 26], 200, 340, fill=PALETTE['W'], width=1)


def axe(d):
    d.line([(10, 28), (20, 8)], fill=PALETTE['H'], width=4)
    d.polygon([(17, 5), (27, 9), (27, 17), (17, 14)], fill=PALETTE['S'])
    d.polygon([(18, 6), (26, 9), (26, 12), (18, 10)], fill=PALETTE['W'])


def bag(d):
    # ransel: tali bahu + badan + flap + gesper
    d.arc([12, 2, 20, 10], 180, 360, fill=PALETTE['H'], width=2)
    rounded(d, [5, 8, 27, 28], 5, PALETTE['B'])
    rounded(d, [5, 8, 27, 18], 5, PALETTE['P'])
    d.rectangle([5, 16, 27, 18], fill=PALETTE['P'])
    rounded(d, [13, 15, 19, 21], 1, PALETTE['G'])
    d.rectangle([14, 17, 18, 19], fill=PALETTE['D'])
    d.rectangle([7, 20, 11, 26], fill=PALETTE['N'])
    d.rectangle([21, 20, 25, 26], fill=PALETTE['N'])


def shop(d):
    d.line([(4, 7), (8, 7), (11, 21)], fill=PALETTE['S'], width=2)
    d.polygon([(9, 10), (29, 10), (26, 20), (11, 20)], fill=PALETTE['W'])
    d.polygon([(11, 12), (27, 12), (25, 18), (12, 18)], fill=PALETTE['C'])
    d.ellipse([12, 21, 17, 26], fill=PALETTE['S'])
    d.ellipse([21, 21, 26, 26], fill=PALETTE['S'])


def crown(d):
    d.polygon([(5, 24), (5, 11), (11, 17), (16, 7), (21, 17), (27, 11), (27, 24)], fill=PALETTE['G'])
    d.rectangle([5, 24, 27, 27], fill=PALETTE['D'])
    d.ellipse([13, 18, 19, 23], fill=PALETTE['R'])
    d.ellipse([6, 8, 10, 12], fill=PALETTE['C'])
    d.ellipse([22, 8, 26, 12], fill=PALETTE['C'])


def dragon(d):
    d.polygon([(16, 3), (27, 8), (28, 18), (20, 28), (12, 28), (4, 18), (5, 8)], fill=PALETTE['E'])
    d.polygon([(16, 6), (24, 10), (24, 17), (18, 24), (14, 24), (8, 17), (8, 10)], fill=(0, 0, 0, 0))
    d.polygon([(16, 7), (23, 11), (23, 17), (17, 23), (15, 23), (9, 17), (9, 11)], fill=PALETTE['E'])
    d.polygon([(9, 6), (6, 1), (13, 4)], fill=PALETTE['G'])
    d.polygon([(23, 6), (26, 1), (19, 4)], fill=PALETTE['G'])
    d.ellipse([11, 13, 15, 17], fill=PALETTE['K'])
    d.ellipse([17, 13, 21, 17], fill=PALETTE['K'])
    d.ellipse([12, 13, 13, 15], fill=PALETTE['W'])
    d.ellipse([18, 13, 19, 15], fill=PALETTE['W'])
    d.line([(13, 20), (19, 20)], fill=PALETTE['K'], width=1)


def star(d):
    d.polygon(star_points(16, 16, 14, 6), fill=PALETTE['G'])
    d.polygon(star_points(16, 16, 8, 3.5), fill=PALETTE['Y'])


def trophy(d):
    d.arc([0, 8, 14, 20], 90, 270, fill=PALETTE['G'], width=2)
    d.arc([18, 8, 32, 20], 270, 90, fill=PALETTE['G'], width=2)
    d.polygon([(8, 6), (24, 6), (22, 19), (10, 19)], fill=PALETTE['G'])
    d.rectangle([14, 19, 18, 24], fill=PALETTE['D'])
    d.rectangle([10, 24, 22, 28], fill=PALETTE['D'])
    d.polygon([(11, 8), (16, 8), (14, 16), (11, 15)], fill=PALETTE['Y'])


def ticket(d):
    # voucher: badan putih, stub cyan di kiri, perforasi, bintang emas
    rounded(d, [4, 9, 28, 23], 2, PALETTE['W'])
    d.rectangle([4, 9, 11, 23], fill=PALETTE['C'])
    for y in range(10, 23, 3):
        d.rectangle([13, y, 13, y + 1], fill=PALETTE['S'])
    d.polygon(star_points(21, 16, 5, 2.2), fill=PALETTE['G'])


def shield(d):
    d.polygon([(16, 3), (28, 7), (27, 18), (16, 29), (5, 18), (4, 7)], fill=PALETTE['B'])
    d.polygon([(16, 6), (25, 9), (24, 17), (16, 26), (8, 17), (7, 9)], fill=PALETTE['C'])
    d.polygon([(16, 9), (18, 14), (23, 14), (19, 17), (21, 23), (16, 20), (11, 23), (13, 17), (9, 14), (14, 14)], fill=PALETTE['W'])


def flame(d):
    d.polygon([(16, 3), (24, 13), (25, 20), (21, 28), (11, 28), (7, 20), (8, 13)], fill=PALETTE['O'])
    d.polygon([(16, 10), (21, 17), (21, 23), (16, 27), (11, 23), (11, 17)], fill=PALETTE['G'])
    d.polygon([(16, 17), (18, 21), (18, 24), (16, 26), (14, 24), (14, 21)], fill=PALETTE['W'])


def leaf(d):
    d.polygon([(6, 26), (9, 12), (18, 5), (27, 6), (25, 16), (16, 25)], fill=PALETTE['E'])
    d.line([(7, 25), (24, 8)], fill=PALETTE['W'], width=1)
    d.line([(12, 20), (18, 20)], fill=PALETTE['W'], width=1)
    d.line([(15, 15), (21, 15)], fill=PALETTE['W'], width=1)


def check(d):
    d.line([(6, 17), (13, 24), (26, 8)], fill=PALETTE['E'], width=5)



def gift(d):
    d.rectangle([6, 14, 26, 28], fill=PALETTE['R'])
    d.rectangle([4, 10, 28, 16], fill=PALETTE['W'])
    d.rectangle([14, 10, 18, 28], fill=PALETTE['G'])
    d.arc([8, 3, 16, 11], 0, 180, fill=PALETTE['G'], width=2)
    d.arc([16, 3, 24, 11], 180, 360, fill=PALETTE['G'], width=2)


def medal(d):
    d.polygon([(9, 3), (15, 3), (12, 15), (6, 15)], fill=PALETTE['R'])
    d.polygon([(17, 3), (23, 3), (26, 15), (20, 15)], fill=PALETTE['B'])
    d.ellipse([6, 15, 26, 29], fill=PALETTE['G'])
    d.ellipse([9, 18, 23, 26], fill=PALETTE['D'])
    d.polygon(star_points(16, 22, 5, 2.2), fill=PALETTE['Y'])


def lock(d):
    d.arc([10, 5, 22, 19], 180, 360, fill=PALETTE['S'], width=3)
    rounded(d, [7, 14, 25, 28], 3, PALETTE['S'])
    rounded(d, [7, 14, 25, 28], 3, PALETTE['S'])
    d.rectangle([7, 14, 25, 19], fill=PALETTE['W'])
    d.ellipse([14, 19, 18, 23], fill=PALETTE['K'])
    d.rectangle([15, 22, 17, 25], fill=PALETTE['K'])


def person(d):
    d.ellipse([11, 4, 21, 14], fill=PALETTE['W'])
    d.polygon([(5, 28), (7, 18), (25, 18), (27, 28)], fill=PALETTE['B'])
    d.polygon([(9, 20), (16, 26), (23, 20)], fill=PALETTE['C'])


def cross(d):
    d.line([(8, 8), (24, 24)], fill=PALETTE['R'], width=6)
    d.line([(24, 8), (8, 24)], fill=PALETTE['R'], width=6)


def warning(d):
    d.polygon([(16, 4), (29, 27), (3, 27)], fill=PALETTE['G'])
    d.polygon([(16, 9), (25, 24), (7, 24)], fill=PALETTE['D'])
    d.rectangle([14, 13, 18, 20], fill=PALETTE['K'])
    d.rectangle([14, 22, 18, 24], fill=PALETTE['K'])


def bolt(d):
    d.polygon([(18, 3), (7, 18), (14, 18), (11, 29), (24, 13), (16, 13)], fill=PALETTE['G'])
    d.polygon([(18, 6), (11, 16), (15, 16), (13, 24), (21, 14), (16, 14)], fill=PALETTE['Y'])


def frame(d):
    d.rectangle([4, 7, 28, 25], fill=PALETTE['W'])
    d.rectangle([7, 10, 25, 22], fill=PALETTE['N'])
    d.polygon([(7, 22), (14, 13), (20, 22)], fill=PALETTE['C'])
    d.ellipse([19, 12, 23, 16], fill=PALETTE['G'])


def users(d):
    d.ellipse([4, 9, 12, 17], fill=PALETTE['C'])
    d.polygon([(1, 27), (2, 18), (14, 18), (15, 27)], fill=PALETTE['C'])
    d.ellipse([18, 6, 28, 16], fill=PALETTE['W'])
    d.polygon([(14, 28), (16, 17), (30, 17), (32, 28)], fill=PALETTE['B'])


def octo(d):
    d.polygon([(16, 4), (26, 8), (26, 14), (6, 14), (6, 8)], fill=PALETTE['W'])
    d.rectangle([6, 14, 26, 20], fill=PALETTE['W'])
    for x in (7, 12, 17, 22):
        d.rectangle([x, 20, x + 2, 26], fill=PALETTE['W'])
    d.rectangle([10, 10, 14, 13], fill=PALETTE['N'])
    d.rectangle([18, 10, 22, 13], fill=PALETTE['N'])


def speaker(d):
    d.polygon([(5, 12), (11, 12), (18, 6), (18, 26), (11, 20), (5, 20)], fill=PALETTE['W'])
    d.arc([16, 8, 28, 24], 300, 60, fill=PALETTE['C'], width=2)
    d.arc([19, 12, 31, 20], 300, 60, fill=PALETTE['C'], width=2)


def calendar(d):
    d.rectangle([5, 8, 27, 27], fill=PALETTE['W'])
    d.rectangle([5, 8, 27, 14], fill=PALETTE['R'])
    d.rectangle([10, 3, 13, 10], fill=PALETTE['K'])
    d.rectangle([19, 3, 22, 10], fill=PALETTE['K'])
    for x in (9, 14, 19, 24):
        d.rectangle([x, 17, x + 3, 20], fill=PALETTE['N'])
        d.rectangle([x, 22, x + 3, 25], fill=PALETTE['N'])


def gamepad(d):
    rounded(d, [3, 11, 29, 25], 6, PALETTE['N'])
    d.rectangle([9, 16, 11, 21], fill=PALETTE['W'])
    d.rectangle([7, 18, 13, 20], fill=PALETTE['W'])
    d.ellipse([19, 17, 23, 21], fill=PALETTE['R'])
    d.ellipse([24, 21, 28, 25], fill=PALETTE['C'])


def clock(d):
    d.ellipse([4, 4, 28, 28], fill=PALETTE['W'])
    d.ellipse([7, 7, 25, 25], fill=PALETTE['C'])
    d.line([(16, 16), (16, 9)], fill=PALETTE['N'], width=2)
    d.line([(16, 16), (21, 19)], fill=PALETTE['N'], width=2)
    d.ellipse([14, 14, 18, 18], fill=PALETTE['N'])


def question(d):
    d.ellipse([3, 3, 29, 29], fill=PALETTE['C'])
    # badan tanda tanya: kait atas + tangkai
    d.arc([11, 8, 22, 19], 170, 10, fill=PALETTE['W'], width=3)
    d.line([(16, 17), (16, 20)], fill=PALETTE['W'], width=3)
    d.rectangle([14, 24, 18, 27], fill=PALETTE['W'])


def robot(d):
    d.rectangle([15, 2, 17, 6], fill=PALETTE['S'])
    d.ellipse([13, 1, 19, 5], fill=PALETTE['G'])
    rounded(d, [5, 7, 27, 25], 4, PALETTE['S'])
    d.rectangle([8, 11, 24, 19], fill=PALETTE['N'])
    d.rectangle([10, 13, 13, 16], fill=PALETTE['C'])
    d.rectangle([19, 13, 22, 16], fill=PALETTE['C'])
    d.rectangle([11, 21, 21, 23], fill=PALETTE['G'])


def link(d):
    d.arc([3, 13, 19, 29], 0, 360, fill=PALETTE['C'], width=3)
    d.arc([13, 3, 29, 19], 0, 360, fill=PALETTE['C'], width=3)
    d.rectangle([14, 14, 18, 18], fill=PALETTE['W'])
    d.arc([6, 16, 16, 26], 280, 60, fill=PALETTE['W'], width=2)
    d.arc([16, 6, 26, 16], 280, 60, fill=PALETTE['W'], width=2)


def party(d):
    d.polygon([(6, 27), (13, 9), (23, 19)], fill=PALETTE['R'])
    d.polygon([(9, 24), (13, 13), (19, 18)], fill=PALETTE['Y'])
    d.ellipse([20, 5, 24, 9], fill=PALETTE['C'])
    d.ellipse([26, 12, 30, 16], fill=PALETTE['G'])
    d.ellipse([17, 2, 20, 5], fill=PALETTE['B'])


def chart(d):
    d.rectangle([5, 20, 10, 27], fill=PALETTE['C'])
    d.rectangle([13, 14, 18, 27], fill=PALETTE['G'])
    d.rectangle([21, 8, 26, 27], fill=PALETTE['R'])
    d.line([(5, 17), (14, 9), (22, 12), (28, 4)], fill=PALETTE['W'], width=2)
    d.polygon([(24, 3), (30, 3), (30, 9)], fill=PALETTE['W'])


def rocket(d):
    d.polygon([(16, 3), (22, 13), (22, 21), (10, 21), (10, 13)], fill=PALETTE['W'])
    d.ellipse([13, 11, 19, 17], fill=PALETTE['C'])
    d.polygon([(10, 15), (4, 24), (10, 24)], fill=PALETTE['R'])
    d.polygon([(22, 15), (28, 24), (22, 24)], fill=PALETTE['R'])
    d.polygon([(12, 22), (16, 30), (20, 22)], fill=PALETTE['O'])
    d.polygon([(14, 22), (16, 27), (18, 22)], fill=PALETTE['Y'])


def pin(d):
    d.polygon([(16, 29), (6, 15), (26, 15)], fill=PALETTE['R'])
    d.ellipse([6, 4, 26, 20], fill=PALETTE['R'])
    d.ellipse([12, 8, 20, 16], fill=PALETTE['W'])


def book(d):
    d.rectangle([4, 6, 15, 26], fill=PALETTE['R'])
    d.rectangle([17, 6, 28, 26], fill=PALETTE['C'])
    d.rectangle([4, 6, 28, 9], fill=PALETTE['W'])
    d.rectangle([13, 6, 19, 26], fill=PALETTE['S'])
    for y in (13, 18, 23):
        d.rectangle([20, y, 26, y + 2], fill=PALETTE['W'])


def gear(d):
    d.ellipse([6, 6, 26, 26], fill=PALETTE['S'])
    for a in range(0, 360, 45):
        import math
        cx, cy = 16 + 11 * math.cos(math.radians(a)), 16 + 11 * math.sin(math.radians(a))
        d.rectangle([cx - 2.5, cy - 2.5, cx + 2.5, cy + 2.5], fill=PALETTE['S'])
    d.ellipse([11, 11, 21, 21], fill=PALETTE['N'])
    d.ellipse([14, 14, 18, 18], fill=PALETTE['W'])


def folder(d):
    d.polygon([(3, 8), (12, 8), (15, 12), (28, 12), (28, 25), (3, 25)], fill=PALETTE['O'])
    d.rectangle([3, 12, 28, 25], fill=PALETTE['Y'])
    d.rectangle([3, 12, 28, 15], fill=PALETTE['O'])


def doc(d):
    d.polygon([(6, 3), (20, 3), (26, 9), (26, 29), (6, 29)], fill=PALETTE['W'])
    d.polygon([(20, 3), (26, 9), (20, 9)], fill=PALETTE['S'])
    for y in (13, 17, 21, 25):
        d.rectangle([10, y, 22, y + 1], fill=PALETTE['S'])


def arrow(d):
    d.rectangle([5, 13, 20, 19], fill=PALETTE['C'])
    d.polygon([(18, 7), (28, 16), (18, 25)], fill=PALETTE['C'])
    d.rectangle([5, 14, 20, 16], fill=PALETTE['W'])


def speech(d):
    rounded(d, [3, 6, 29, 22], 5, PALETTE['W'])
    d.polygon([(9, 21), (9, 28), (16, 21)], fill=PALETTE['W'])
    for x in (9, 14, 19, 24):
        d.rectangle([x, 13, x + 2, 15], fill=PALETTE['N'])


def face(d):
    d.ellipse([4, 4, 28, 28], fill=PALETTE['Y'])
    d.rectangle([10, 11, 13, 16], fill=PALETTE['K'])
    d.rectangle([19, 11, 22, 16], fill=PALETTE['K'])
    d.arc([10, 13, 22, 25], 10, 170, fill=PALETTE['K'], width=2)
    d.arc([9, 15, 15, 22], 0, 180, fill=PALETTE['O'], width=2)


def face_sad(d):
    d.ellipse([4, 4, 28, 28], fill=PALETTE['Y'])
    d.rectangle([10, 11, 13, 16], fill=PALETTE['K'])
    d.rectangle([19, 11, 22, 16], fill=PALETTE['K'])
    d.arc([10, 19, 22, 29], 190, 350, fill=PALETTE['K'], width=2)


def heart(d):
    d.ellipse([4, 7, 17, 20], fill=PALETTE['R'])
    d.ellipse([15, 7, 28, 20], fill=PALETTE['R'])
    d.polygon([(5, 16), (27, 16), (16, 29)], fill=PALETTE['R'])
    d.ellipse([8, 10, 12, 14], fill=PALETTE['W'])


def flower(d):
    for a in range(0, 360, 72):
        import math
        cx, cy = 16 + 7 * math.cos(math.radians(a)), 13 + 7 * math.sin(math.radians(a))
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=PALETTE['R'])
    d.ellipse([12, 9, 20, 17], fill=PALETTE['Y'])
    d.rectangle([15, 17, 17, 29], fill=PALETTE['G'])
    d.ellipse([8, 20, 14, 25], fill=PALETTE['G'])


def tree(d):
    d.rectangle([13, 18, 19, 30], fill=PALETTE['O'])
    d.ellipse([4, 6, 20, 22], fill=PALETTE['G'])
    d.ellipse([12, 2, 28, 18], fill=PALETTE['G'])
    d.ellipse([9, 12, 25, 26], fill=PALETTE['G'])
    d.ellipse([8, 8, 16, 16], fill=PALETTE['E'])


def moon(d):
    d.ellipse([4, 4, 28, 28], fill=PALETTE['Y'])
    d.ellipse([11, 1, 33, 23], fill=PALETTE['N'])
    d.ellipse([6, 20, 9, 23], fill=PALETTE['S'])


def sun(d):
    d.ellipse([9, 9, 23, 23], fill=PALETTE['Y'])
    for a in range(0, 360, 45):
        import math
        x1 = 16 + 12 * math.cos(math.radians(a)); y1 = 16 + 12 * math.sin(math.radians(a))
        x2 = 16 + 15 * math.cos(math.radians(a)); y2 = 16 + 15 * math.sin(math.radians(a))
        d.line([(x1, y1), (x2, y2)], fill=PALETTE['O'], width=2)


def tag(d):
    d.polygon([(4, 4), (18, 4), (28, 14), (16, 26), (4, 14)], fill=PALETTE['C'])
    d.ellipse([9, 8, 15, 14], fill=PALETTE['W'])
    d.ellipse([10, 9, 14, 13], fill=PALETTE['N'])


def building(d):
    d.rectangle([5, 8, 27, 29], fill=PALETTE['S'])
    d.rectangle([3, 5, 29, 9], fill=PALETTE['W'])
    for y in (12, 17):
        for x in (8, 13, 18, 23):
            d.rectangle([x, y, x + 3, y + 3], fill=PALETTE['C'])
    d.rectangle([13, 23, 19, 29], fill=PALETTE['N'])


def food(d):
    # garpu
    for x in (5, 9, 13):
        d.rectangle([x, 3, x + 2, 13], fill=PALETTE['S'])
    d.rectangle([5, 12, 15, 15], fill=PALETTE['S'])
    d.rectangle([8, 15, 12, 29], fill=PALETTE['S'])
    # sendok
    d.ellipse([18, 3, 28, 13], fill=PALETTE['W'])
    d.rectangle([21, 12, 25, 29], fill=PALETTE['W'])


def hand(d):
    rounded(d, [7, 12, 25, 29], 4, PALETTE['Y'])
    for x in (9, 13, 17, 21):
        d.rectangle([x, 6, x + 2, 15], fill=PALETTE['Y'])
    d.rectangle([7, 17, 10, 24], fill=PALETTE['O'])


def ball(d):
    d.ellipse([4, 4, 28, 28], fill=PALETTE['W'])
    d.ellipse([4, 4, 28, 28], fill=None, outline=PALETTE['N'], width=2)
    d.arc([4, 4, 28, 28], 120, 240, fill=PALETTE['R'], width=3)
    d.arc([4, 4, 28, 28], 300, 420, fill=PALETTE['C'], width=3)


def bug(d):
    d.ellipse([8, 10, 24, 28], fill=PALETTE['R'])
    d.rectangle([15, 10, 17, 28], fill=PALETTE['K'])
    d.ellipse([10, 4, 22, 15], fill=PALETTE['K'])
    d.rectangle([12, 7, 14, 10], fill=PALETTE['W'])
    d.rectangle([18, 7, 20, 10], fill=PALETTE['W'])
    for y, dx in ((13, 3), (18, 2), (23, 3)):
        d.line([(9, y), (9 - dx, y - 3)], fill=PALETTE['K'], width=2)
        d.line([(23, y), (23 + dx, y - 3)], fill=PALETTE['K'], width=2)
    d.line([(14, 5), (11, 1)], fill=PALETTE['K'], width=2)
    d.line([(18, 5), (21, 1)], fill=PALETTE['K'], width=2)


def globe(d):
    d.ellipse([4, 4, 28, 28], fill=PALETTE['C'])
    d.ellipse([11, 8, 21, 16], fill=PALETTE['G'])
    d.ellipse([7, 17, 15, 24], fill=PALETTE['G'])
    d.ellipse([17, 19, 26, 25], fill=PALETTE['G'])
    d.arc([4, 4, 28, 28], 0, 360, fill=PALETTE['W'], width=2)


def dot(d):
    d.ellipse([7, 7, 25, 25], fill=PALETTE['W'])
    d.ellipse([12, 12, 20, 20], fill=PALETTE['S'])


def device(d):
    rounded(d, [3, 5, 29, 21], 3, PALETTE['N'])
    d.rectangle([6, 8, 26, 18], fill=PALETTE['C'])
    d.rectangle([12, 21, 20, 24], fill=PALETTE['S'])
    d.rectangle([8, 24, 24, 27], fill=PALETTE['S'])


def scissors(d):
    d.line([(7, 5), (23, 24)], fill=PALETTE['S'], width=3)
    d.line([(25, 5), (9, 24)], fill=PALETTE['S'], width=3)
    d.ellipse([3, 21, 12, 29], fill=None, outline=PALETTE['R'], width=2)
    d.ellipse([20, 21, 29, 29], fill=None, outline=PALETTE['R'], width=2)


def paw(d):
    d.ellipse([9, 15, 23, 29], fill=PALETTE['W'])
    for cx, cy in ((7, 6), (13, 3), (19, 3), (25, 6)):
        d.ellipse([cx, cy, cx + 6, cy + 8], fill=PALETTE['W'])
    d.ellipse([13, 20, 19, 26], fill=PALETTE['S'])


def search(d):
    d.ellipse([4, 4, 22, 22], fill=None, outline=PALETTE['W'], width=4)
    d.ellipse([8, 8, 18, 18], fill=PALETTE['C'])
    d.line([(20, 20), (29, 29)], fill=PALETTE['S'], width=5)


ICONS = {
    'coin': coin, 'gem': gem, 'fish': fish, 'pickaxe': pickaxe, 'axe': axe, 'bag': bag,
    'shop': shop, 'crown': crown, 'dragon': dragon, 'star': star, 'trophy': trophy,
    'ticket': ticket, 'shield': shield, 'flame': flame, 'leaf': leaf, 'check': check,
    'gift': gift, 'medal': medal, 'lock': lock, 'person': person, 'cross': cross,
    'warning': warning, 'bolt': bolt, 'frame': frame, 'users': users, 'octo': octo,
    'speaker': speaker, 'calendar': calendar, 'gamepad': gamepad, 'clock': clock,
    'question': question, 'robot': robot, 'link': link, 'party': party, 'chart': chart,
    'rocket': rocket, 'pin': pin, 'book': book,
    'gear': gear, 'folder': folder, 'doc': doc, 'arrow': arrow, 'speech': speech,
    'face': face, 'face_sad': face_sad, 'heart': heart, 'flower': flower, 'tree': tree,
    'moon': moon, 'sun': sun, 'tag': tag, 'building': building, 'food': food,
    'hand': hand, 'ball': ball, 'bug': bug, 'globe': globe, 'dot': dot,
    'device': device, 'scissors': scissors, 'paw': paw, 'search': search,
}


def build(fn):
    """Gambar isi, lalu bikin outline otomatis dari alpha (biar semua seragam)."""
    fill = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    fn(ImageDraw.Draw(fill))

    alpha = fill.split()[3]
    dilated = alpha.filter(ImageFilter.MaxFilter(3))  # outline 1 px di kanvas 32
    outline = Image.new('RGBA', (S, S), PALETTE['K'])
    outline.putalpha(dilated)

    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.alpha_composite(outline)
    out.alpha_composite(fill)
    return out.resize((128, 128), Image.NEAREST)


def main():
    out_dir = os.path.join(os.path.dirname(__file__), '..', 'assets', 'icons')
    os.makedirs(out_dir, exist_ok=True)
    imgs = {}
    for name, fn in ICONS.items():
        img = build(fn)
        img.save(os.path.join(out_dir, f'{name}.png'), optimize=True)
        imgs[name] = img

    cols, pad = 6, 132
    rows = (len(imgs) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * pad, rows * pad), (16, 20, 30, 255))
    for i, (name, img) in enumerate(imgs.items()):
        sheet.paste(img, ((i % cols) * pad + 2, (i // cols) * pad + 2), img)
    sheet.save(os.path.join(out_dir, 'preview.png'), optimize=True)
    print(f'✅ {len(imgs)} ikon → assets/icons')


if __name__ == '__main__':
    main()
