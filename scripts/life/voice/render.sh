#!/usr/bin/env bash
# LIFE · voice: render every line with Piper (free, open source) into public/life/voice/<who>/<key>.ogg and the manifest.
# Usage: render.sh <voice-id> [only-key]   (voice ids: rhasspy/piper-voices on Hugging Face)
set -euo pipefail
V="$1"; ONLY="${2:-}"
lang="${V%%-*}"; rest="${V#*-}"; name="${rest%-*}"; q="${rest##*-}"; fam="${lang%%_*}"
mkdir -p /tmp/piper && cd /tmp/piper
[ -f "$V.onnx" ] || { curl -sSLo "$V.onnx" "https://huggingface.co/rhasspy/piper-voices/resolve/main/$fam/$lang/$name/$q/$V.onnx"; curl -sSLo "$V.onnx.json" "https://huggingface.co/rhasspy/piper-voices/resolve/main/$fam/$lang/$name/$q/$V.onnx.json"; }
cd - >/dev/null
npx tsx scripts/life/voice/lines.ts > /tmp/piper/lines.json
python3 - "$V" "$ONLY" <<'PY'
import json, subprocess, sys, os
v, only = sys.argv[1], sys.argv[2]
lines = json.load(open('/tmp/piper/lines.json'))
man = set(json.load(open('public/life/voice/voice-manifest.json'))) if os.path.exists('public/life/voice/voice-manifest.json') else set()
for L in lines:
    if only and L['key'] != only: continue
    d = f"public/life/voice/{L['who']}"; os.makedirs(d, exist_ok=True)
    wav = f"/tmp/piper/{L['key']}.wav"
    # the narrator speaks a little slower and with a breath between sentences: a man telling it, not reading it
    for flags in (['-f', wav, '--length-scale', '1.12', '--sentence-silence', '0.45'], ['--output_file', wav, '--length_scale', '1.12', '--sentence_silence', '0.45']):
        r = subprocess.run(['python3', '-m', 'piper', '-m', f'/tmp/piper/{v}.onnx', *flags], input=L['text'].encode(), capture_output=True)
        if r.returncode == 0 and os.path.exists(wav): break
    else: raise SystemExit(r.stderr.decode()[-800:])
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'highpass=f=70,acompressor=threshold=-18dB:ratio=2.5,loudnorm=I=-16:TP=-1.5', '-c:a', 'libopus', '-b:a', '48k', f"{d}/{L['key']}.ogg"], check=True)
    man.add(f"{L['who']}/{L['key']}")
json.dump(sorted(man), open('public/life/voice/voice-manifest.json', 'w'))
print(len(man), 'lines')
PY
