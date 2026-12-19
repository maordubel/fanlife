#!/usr/bin/env bash
# LIFE · render one HyperFrames composition of scripts/life/hyperframes/<name> into a reel slot's files (lib/life/hood/cinema/reels.ts).
# Usage: scripts/life/hyperframes/render.sh <name> [slot]   (slot defaults to the name; the files land in public/life/reels)
# Needs Node >= 22, ffmpeg and a headless Chrome (the GitHub runner has all three: .github/workflows/life-hyperframes.yml).
# After a render: add the slot to public/life/reels/manifest.json with its length ({"ms": 5000, "v": true}); weight stays small (rule life-street-weight).
set -euo pipefail
name="$1"; slot="${2:-$1}"
here="$(cd "$(dirname "$0")" && pwd)"; root="$(cd "$here/../../.." && pwd)"; out="$root/public/life/reels"; tmp="$(mktemp -d)"
(cd "$here/$name" && npx -y hyperframes@0.10.51 check --json >/dev/null && npx -y hyperframes@0.10.51 render --quality looks -o "$tmp/full.mp4")
ffmpeg -v error -y -i "$tmp/full.mp4" -vf scale=540:960 -c:v libx264 -profile:v main -pix_fmt yuv420p -crf 30 -movflags +faststart -an "$out/$slot.v.mp4"
ffmpeg -v error -y -i "$tmp/full.mp4" -vf scale=540:960 -c:v libvpx-vp9 -b:v 0 -crf 40 -an "$out/$slot.v.webm"
dur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/full.mp4")"
ffmpeg -v error -y -ss "$(python3 -c "print(round($dur*0.72,2))")" -i "$tmp/full.mp4" -frames:v 1 -vf scale=540:960 -q:v 6 "$out/$slot.jpg"
rm -rf "$tmp"; rm -rf "$here/$name/.hyperframes"
echo "$slot: $(python3 -c "print(round($dur*1000))") ms → $out/$slot.v.{mp4,webm} + .jpg"
