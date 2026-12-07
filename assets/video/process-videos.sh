#!/bin/bash
# ============================================================
# CPA Hero Video Processor
# ============================================================
# 1. Download the 3 Pexels videos to this folder (assets/video/)
# 2. Rename them exactly as listed below
# 3. Run:  bash process-videos.sh
#
# Source videos (download from Pexels — free, no account needed):
#   v1.mp4  →  https://www.pexels.com/video/16600939/  (Dallas at night)
#   v2.mp4  →  https://www.pexels.com/video/10227678/  (Aerial city buildings)
#   v3.mp4  →  https://www.pexels.com/video/34835539/  (Downtown cityscape at night)
#
# Output files (auto-generated):
#   hero.mp4     — H.264 1080p, no audio (~3-5 MB)
#   hero.webm    — VP9 WebM, no audio (~3-5 MB)
#   poster.jpg   — Single frame for poster image
# ============================================================

set -e  # stop on any error
cd "$(dirname "$0")"

# ---- Check all input files exist --------------------------
echo "Checking source files..."
missing=0
for f in v1.mp4 v2.mp4 v3.mp4; do
  if [ ! -f "$f" ]; then
    echo "  MISSING: $f"
    missing=1
  else
    echo "  OK: $f"
  fi
done
if [ $missing -eq 1 ]; then
  echo ""
  echo "Download the missing files from Pexels (links above) and try again."
  exit 1
fi

echo ""
echo "Processing clips..."

# ---- Clip 1: Dallas at night (brighten, 3.5s) -------------
# Skip first 2 seconds (usually establishing shot), then take 3.5s
# Brightness boost: night footage needs +0.08 to look well-lit on a dark website
ffmpeg -y -i v1.mp4 \
  -ss 2 -t 3.5 \
  -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,eq=brightness=0.08:contrast=1.08:saturation=0.95" \
  -an -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p \
  _clip1.mp4 2>/dev/null
echo "  Clip 1 done (Dallas night)"

# ---- Clip 2: Aerial city buildings (no brightness change, 3s) ---
ffmpeg -y -i v2.mp4 \
  -ss 2 -t 3.0 \
  -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080" \
  -an -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p \
  _clip2.mp4 2>/dev/null
echo "  Clip 2 done (Aerial buildings)"

# ---- Clip 3: Downtown cityscape night (brighten, 3.5s) -----
ffmpeg -y -i v3.mp4 \
  -ss 2 -t 3.5 \
  -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,eq=brightness=0.07:contrast=1.06:saturation=0.95" \
  -an -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p \
  _clip3.mp4 2>/dev/null
echo "  Clip 3 done (Downtown night)"

# ---- Combine with crossfades ------------------------------
# Clip lengths: 3.5 + 3.0 + 3.5 = 10.0s total
# Crossfade duration: 0.5s each
# Total output duration: 3.5 + 3.0 + 3.5 - 0.5 - 0.5 = 9.0s
#
# xfade offset 1 = D1 - fade = 3.5 - 0.5 = 3.0
# xfade offset 2 = D1 + D2 - 2*fade = 3.5 + 3.0 - 1.0 = 5.5

echo ""
echo "Combining clips with crossfades..."

ffmpeg -y \
  -i _clip1.mp4 \
  -i _clip2.mp4 \
  -i _clip3.mp4 \
  -filter_complex "
    [0:v]setpts=PTS-STARTPTS,format=yuv420p[v0];
    [1:v]setpts=PTS-STARTPTS,format=yuv420p[v1];
    [2:v]setpts=PTS-STARTPTS,format=yuv420p[v2];
    [v0][v1]xfade=transition=fade:duration=0.5:offset=3.0[x01];
    [x01][v2]xfade=transition=fade:duration=0.5:offset=5.5[vout]
  " \
  -map "[vout]" \
  -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p -movflags +faststart \
  -an \
  hero.mp4 2>/dev/null
echo "  hero.mp4 done"

# ---- WebM version -----------------------------------------
echo ""
echo "Exporting WebM (VP9)..."
ffmpeg -y -i hero.mp4 \
  -c:v libvpx-vp9 -crf 35 -b:v 0 -an \
  hero.webm 2>/dev/null
echo "  hero.webm done"

# ---- Poster image (frame at ~2 seconds) -------------------
echo ""
echo "Extracting poster image..."
ffmpeg -y -i hero.mp4 -ss 00:00:02 -frames:v 1 -q:v 2 poster.jpg 2>/dev/null
echo "  poster.jpg done"

# ---- Clean up temp clips ----------------------------------
rm -f _clip1.mp4 _clip2.mp4 _clip3.mp4

# ---- Summary ----------------------------------------------
echo ""
echo "Done! Files generated:"
ls -lh hero.mp4 hero.webm poster.jpg
echo ""
echo "Copy these 3 files to assets/video/ in your project root (they're already there)."
echo "The site will automatically use them when deployed."
