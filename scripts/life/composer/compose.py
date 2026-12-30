"""LIFE's composer: ACE-Step 1.5 (MIT, code and weights) on a processor, no graphics card and no account.

Reads cues.json and writes one Opus and one AAC file a cue, at the level of the game's other sounds. Run by
.github/workflows/life-toolbox.yml; the files are an artifact to listen to, nothing here puts a sound into the game."""
import json, os, pathlib, subprocess, sys, time

src, out = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]).resolve()
only = set(filter(None, (sys.argv[3] if len(sys.argv) > 3 else '').split(',')))
out.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(src))
from acestep.handler import AceStepHandler  # noqa: E402
from acestep.inference import GenerationConfig, GenerationParams, generate_music  # noqa: E402
from acestep.llm_inference import LLMHandler  # noqa: E402

dit = AceStepHandler()
print(dit.initialize_service(project_root=str(src), config_path='acestep-v15-turbo', device='cpu'), flush=True)
rows, bad = [], []
for c in json.loads((pathlib.Path(__file__).parent / 'cues.json').read_text())['cues']:
    if only and c['id'] not in only:
        continue
    t = time.time()
    r = generate_music(dit, LLMHandler(), GenerationParams(caption=c['caption'], lyrics='[Instrumental]', instrumental=True, bpm=c['bpm'], duration=c['seconds'], inference_steps=8, shift=3.0, seed=c['seed'], thinking=False, use_cot_metas=False, use_cot_caption=False, use_cot_language=False), GenerationConfig(batch_size=1, use_random_seed=False, seeds=[c['seed']], audio_format='wav'), save_dir=str(out / 'raw'))
    if not r.success or not r.audios:
        bad.append(f"{c['id']}: {r.error}"); print('FAILED', bad[-1], flush=True); continue
    wav = r.audios[0]['path']
    # one voice, a set's narrow band is put on in the game (a radio across the room), so the file itself is clean
    for ext, codec in (('webm', ['-c:a', 'libopus', '-b:a', '40k']), ('m4a', ['-c:a', 'aac', '-b:a', '64k'])):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-af', 'loudnorm=I=-20:TP=-2', *codec, str(out / f"{c['id']}.{ext}")], check=True)
    rows.append({**c, 'took': round(time.time() - t)}); print(rows[-1], flush=True)
(out / 'made.json').write_text(json.dumps({'engine': 'ACE-Step 1.5 turbo', 'commit': os.environ.get('ACE_COMMIT'), 'made': rows, 'failed': bad}, indent=1))
sys.exit(1 if bad or not rows else 0)
