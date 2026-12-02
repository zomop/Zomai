#!/usr/bin/env bash
# 🎬 Animasiin art banner → GIF 480×120 yang gerak halus (zoom + sapuan cahaya).
#
# Pakai:  ./tools/animate-banners.sh
# Input:  assets/banners/src/<key>.png   (art statis, bebas resolusi)
# Output: assets/banners/<key>.gif       (16 frame, 96 warna, ~0.5 MB)
#
# Butuh ImageMagick (`convert`). Nggak butuh ffmpeg.
set -euo pipefail

DIR="assets/banners"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

W=480; H=120; FRAMES=16

# sapuan cahaya: gradasi putih yang lembut, miring dikit
convert -size 200x120 xc:white -alpha set -channel A -fx "0.32*sin(pi*u)" +channel \
  -rotate 12 -gravity center -extent 280x160 "$TMP/sweep.png"

shopt -s nullglob
for src in "$DIR"/src/*.png; do
  key="$(basename "$src" .png)"

  # ambil pita tengah 4:1, jadi kanvas dasar
  convert "$src" -resize 1200x1200^ -gravity center -extent 1200x1200 \
    -gravity center -crop 1200x300+0+0 +repage -resize "${W}x${H}^" \
    -gravity center -extent "${W}x${H}" "$TMP/${key}_base.png"

  mkdir -p "$TMP/$key"
  for i in $(seq 0 $((FRAMES - 1))); do
    t=$(python3 -c "print($i/$((FRAMES - 1)))")
    s=$(python3 -c "print(f'{1.00 + 0.10*$t:.4f}')")                       # zoom 1.00 → 1.10
    dx=$(python3 -c "import math;print(round(12*math.sin(2*math.pi*$t)))")  # geser kiri-kanan
    dy=$(python3 -c "import math;print(round(3*math.sin(4*math.pi*$t)))")   # napas atas-bawah
    bw=$(python3 -c "print(round($W*$s))"); bh=$(python3 -c "print(round($H*$s))")
    ox=$(python3 -c "print(round(($bw-$W)/2+$dx))")
    oy=$(python3 -c "print(round(($bh-$H)/2+$dy))")
    sx=$(python3 -c "print(round(-240+($W+480)*$t))")                      # posisi sapuan
    convert "$TMP/${key}_base.png" -resize "${bw}x${bh}!" -crop "${W}x${H}+${ox}+${oy}" +repage \
      "$TMP/sweep.png" -geometry "+${sx}+0" -composite -strip "$TMP/$key/$(printf %02d "$i").png"
  done

  convert -delay 11 -loop 0 "$TMP/$key"/*.png -dither FloydSteinberg -colors 96 \
    -layers Optimize "$DIR/$key.gif"
  echo "✅ $DIR/$key.gif  $(du -h "$DIR/$key.gif" | cut -f1)"
done

# contact sheet buat README
convert \( "$DIR"/neon.gif[0] "$DIR"/ocean.gif[0] "$DIR"/sakura.gif[0] "$DIR"/galaxy.gif[0] +append \) \
        \( "$DIR"/fire.gif[0] "$DIR"/aurora.gif[0] "$DIR"/matrix.gif[0] "$DIR"/gold.gif[0] +append \) \
        -resize 50% -append "$DIR/preview.png"
echo "✅ $DIR/preview.png"
