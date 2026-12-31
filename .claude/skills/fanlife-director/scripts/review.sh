#!/bin/sh
# review.sh film.mp4 [out folder]: what to look at before he does. Sheets of one frame every half second, the loudness, the loud and quiet seconds, black and frozen stretches.
set -e; F=$1; O=${2:-review}; mkdir -p "$O"; R=$(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 "$F"); W=${R%%,*}; H=${R##*,}
if [ "$W" -gt "$H" ]; then S=480:-2 T=4x6; else S=270:-2 T=8x3; fi
ffmpeg -v error -y -i "$F" -vf "fps=2,scale=$S,tile=$T" "$O/sheet-%02d.jpg"
echo "$F $R $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F") s"
ffmpeg -hide_banner -nostats -i "$F" -vf "blackdetect=d=0.2,freezedetect=n=0.001:d=1" -af ebur128=peak=true -f null - 2>&1 | grep -E "black_start|freeze_start|  I: |LRA: |Peak:" | grep -v TARGET | tail -30
echo "level of each second, dB:"; ffmpeg -v error -i "$F" -ac 1 -ar 8000 -f f32le - | python3 -c "import sys,numpy as n;x=n.frombuffer(sys.stdin.buffer.read(),n.float32);print(' '.join('%d'%(20*n.log10(n.sqrt((x[i:i+8000]**2).mean())+1e-5)) for i in range(0,len(x),8000)))"
echo "look at: $(ls "$O"/sheet-*.jpg | tr '\n' ' ')"
