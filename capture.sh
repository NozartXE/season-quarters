#!/usr/bin/env bash
# Capture the four staged screenshots with headless Chrome, then convert
# to JPEG (quality 88) so each stays under the 256 KiB cap.
# Usage: ./capture.sh <port> <outdir>
set -euo pipefail
PORT="${1:-8123}"
OUT="${2:-/home/hatch/workspace/makefun/best-gardening-game-20261201-2200/entry/screenshots}"
CHROME="${CHROME:-$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell}"
mkdir -p "$OUT"
for shot in cover plant turn harvest; do
  case "$shot" in
    cover)   f="01-cover.jpg" ;;
    plant)   f="02-planting.jpg" ;;
    turn)    f="03-season-turn.jpg" ;;
    harvest) f="04-harvest.jpg" ;;
  esac
  tmp="$OUT/.tmp-$shot.png"
  "$CHROME" --headless --disable-gpu --no-sandbox \
    --window-size=1280,800 --hide-scrollbars \
    --virtual-time-budget=4000 \
    --screenshot="$tmp" \
    "http://127.0.0.1:$PORT/?shot=$shot&seed=7" 2>/dev/null
  python3 -c "
from PIL import Image
im = Image.open('$tmp').convert('RGB')
im.save('$OUT/$f', 'JPEG', quality=88)
print('$f', im.size)
"
  rm -f "$tmp"
  echo "$f: $(stat -c%s "$OUT/$f") bytes"
done
