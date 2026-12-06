"""The production pipeline, stage by stage, with a checkpoint after each one.

    python3 -m studio.pipeline --job DIR --club hapoel-tel-aviv --season 1999/00 --minutes 12 [--script FILE]

A stage whose output file exists is skipped, so an interrupted job resumes where it stopped and never repeats a paid
call. `progress(stage, fraction, message)` is how the worker reports to the studio. `--script` supplies a script written
elsewhere (it is validated exactly like the writer's).
"""
from __future__ import annotations

import argparse
import json
import re
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

from .common import STUDIO, Palette, StageError, read_json, write_json

# The private bucket holds a film until it is uploaded; the free plan stores 1 GB in all, so a master is encoded to fit.
MASTER_BUDGET_MB = 800


def master_kbps(seconds: float) -> int:
    """Video bitrate for the master: YouTube's 1080p ceiling (12 Mb/s) or what fits MASTER_BUDGET_MB with 192 kb/s audio."""
    return int(max(3000, min(12000, MASTER_BUDGET_MB * 8 * 1000 / max(30.0, seconds) - 192)))


# The film's grade, applied once at the master. 'archive' is the documentary look (owner, 3.11.2026: "take inspiration
# from The Last Dance"): a warmer, denser picture, moving film grain and a soft vignette — texture, never a filter you notice.
LOOKS = {
    'clean': None,
    'archive': ("eq=contrast=1.07:saturation=0.9:gamma=0.98,"
                "colorbalance=rs=0.03:gs=0.0:bs=-0.04:rm=0.02:bm=-0.03,"
                "noise=c0s=9:c0f=t+u:c1s=3:c1f=t,vignette=angle=PI/5.5"),
    'punch': "eq=contrast=1.08:saturation=1.12,unsharp=5:5:0.6",
    # a night broadcast: cooler, deeper blacks, the floodlights holding the highlights
    'night': ("eq=contrast=1.1:saturation=0.95:brightness=-0.03:gamma=0.96,"
              "colorbalance=rs=-0.03:bs=0.05:rm=-0.02:bm=0.03:rh=0.02:bh=-0.01,vignette=angle=PI/4.5"),
}
# Each visual style finishes with its own grade unless the brief names one (studio v3).
STYLE_LOOK = {'collage': 'clean', 'papercut': 'punch', 'archive': 'archive', 'night': 'night', 'vox': 'clean', 'classic': 'clean'}
# 'vox-hf' in the brief's look picks the HyperFrames renderer (studio/hyperframes), not a grade: the master stays clean
LOOKS['vox-hf'] = None

STAGES = ['research', 'script', 'voice', 'graphics', 'edit', 'mix', 'master', 'package', 'qa']


def ingest_art(brief: dict, log) -> list[str]:
    """Build a fresh manifest on every run. Explicit pictures are required; automatic discoveries are candidates."""
    from . import kit_ingest, media_assets
    from .common import sha256_bytes
    try:
        import pillow_heif
        pillow_heif.register_heif_opener()
    except ImportError:
        pass
    from . import owner_media
    art_sets, entries, videos = [], [], []
    cache = Path(brief['media_cache']) if brief.get('media_cache') else None
    if brief.get('art_dir'):
        for a in brief.get('art') or []:
            entries.append({'path': Path(brief['art_dir']) / a['name'], 'source': a.get('originalName') or a['name'],
                            'source_id': 'upload:' + a['name'], 'required': True, 'illustrated': a.get('illustrated', False), 'pack': 'Your uploads'})
    pack = None
    if brief.get('drive_dir'):
        root = Path(brief['drive_dir'])
        pack = read_json(Path(brief['drive_pack'])) if brief.get('drive_pack') and Path(brief['drive_pack']).exists() else None
        rows = pack['files'] if pack else [{'file': str(p.relative_to(root))} for p in sorted(root.rglob('*')) if p.is_file()]
        for r in rows:
            path = root / r['file']
            if owner_media.is_video(path):   # a clip in a Drive folder pinned to the film (owner, 24.11.2026)
                videos.append({'path': path, 'source': r.get('name') or path.name, 'source_id': r.get('source_id') or r['file'],
                               'required': bool(r.get('required')), 'pack': r.get('pack') or 'Club library',
                               'origin': 'owner-drive', 'licence': 'Owner-approved for FanLife use'})
            elif path.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp', '.heic'):
                entries.append({'path': path, 'source': r.get('name') or path.name, 'source_id': r.get('source_id') or r['file'],
                                'required': bool(r.get('required')), 'pack': r.get('pack') or 'Club library',
                                'origin': 'owner-drive', 'licence': 'Owner-approved for FanLife use'})
    # the owner's video clips (studio/owner_media.py): uploads named .mp4/.mov/.webm, and clips from a pinned Drive folder
    videos = [x for x in entries if owner_media.is_video(x['path'])] + videos
    entries = [x for x in entries if not owner_media.is_video(x['path'])]
    if videos:
        vset = brief.get('media_set') or brief.get('art_set') or ('media-' + brief['club_id'])
        if owner_media.ingest_videos(vset, videos, brief['club_id'], brief['season'], log):
            art_sets.append(vset)
    if entries:
        # Per-job names and content-derived slugs prevent two image.png files (or non-Latin names) overwriting each other.
        set_id = brief.get('media_set') or brief.get('art_set') or ('media-' + brief['club_id'])
        out = kit_ingest.BEATS / set_id
        out.mkdir(parents=True, exist_ok=True)
        (out / 'index.json').unlink(missing_ok=True)
        masks, sources = {}, []
        started, calls = time.monotonic(), 0
        for e in entries:
            path = e['path']
            try:
                from PIL import Image
                with Image.open(path) as im:
                    im.verify()
            except Exception as exc:
                if e['required']:
                    raise StageError('REQUIRED_MEDIA', f'Your selected picture {e["source"]} is missing or unreadable. Replace it and retry.', retryable=True) from exc
                log(f'Pictures: optional image {e["source"]} is unreadable — skipped')
                continue
            identity = sha256_bytes((e['source_id'] + ':').encode() + path.read_bytes())[:16]
            desc = re.sub(r'[_-]+', ' ', Path(e['source']).stem)
            # Keep the pack's per-file descriptions near that image, instead of losing them in one truncated prompt.
            notes = [n.get('text', '') for n in (pack or {}).get('notes', []) if n.get('pack') == e['pack']]
            mentions = [line for note in notes for line in note.splitlines() if e['source'].casefold() in line.casefold()]
            extra = {}
            if cache and calls < 16 and time.monotonic() - started < 120:
                extra = media_assets.describe(path, cache, log)
                calls += 1
            masks[str(path)] = {**{k: v for k, v in e.items() if k != 'path'}, **extra,
                                'slug': (kit_ingest.slug_of(e['source'])[:50] + '-' + identity),
                                'description': (desc + (' — ' + ' '.join(mentions) if mentions else ''))[:1000]}
            sources.append(path)
        if sources:
            idx = kit_ingest.ingest(set_id, sources, masks, brief['club_id'], brief['season'], 'Pictures for this production; required means selected by the owner.')
            if set_id not in art_sets:
                art_sets.append(set_id)
            log(f'Pictures: {len(idx["pieces"])} readable, {sum(bool(p.get("required")) for p in idx["pieces"])} required in the film')
    if brief.get('visual_style') == 'papercut':
        art_sets.append('papercut-library')
    return art_sets


def _replan_changes(job_dir: Path, plan: dict, palette: Palette, log) -> bool:
    """Compose the re-planned film into a scratch folder (seconds) and compare its page with the one rendered."""
    from .docu import plan as DP
    rendered = job_dir / 'docu' / 'index.html'
    if not rendered.exists():
        return True
    scratch = job_dir / 'docu-replan'
    keep = {n: (job_dir / n).read_bytes() for n in ('docu-shots.json', 'media-index-usage.json', 'flow-people.json') if (job_dir / n).exists()}
    try:
        DP.write_project(job_dir, plan, palette, scratch)
        same = (scratch / 'index.html').read_bytes() == rendered.read_bytes()
    except Exception as x:  # noqa: BLE001 — when in doubt, render again as before
        log(f'Experience gate: could not compare the re-plan ({str(x)[:120]})')
        same = False
    finally:
        shutil.rmtree(scratch, ignore_errors=True)
        for n, b in keep.items():   # the scratch compose must not overwrite what the first render recorded
            (job_dir / n).write_bytes(b)
    return not same


def reference_of(notes: str) -> dict | None:
    """'script | celtic-2016-17-invincibles' → its script and dossier (both in studio/dossiers), and the notes without
    that line. None when the notes name no reference, or name one that does not exist."""
    lines = notes.splitlines()
    for i, line in enumerate(lines):
        parts = [x.strip() for x in line.split('|')]
        if len(parts) == 2 and parts[0].lower() == 'script' and re.fullmatch(r'[a-z0-9-]+', parts[1]):
            sp, dp = STUDIO / 'dossiers' / f'{parts[1]}.script.json', STUDIO / 'dossiers' / f'{parts[1]}.json'
            if sp.exists() and dp.exists():
                return {'name': parts[1], 'script': sp, 'dossier': dp, 'notes': '\n'.join(lines[:i] + lines[i + 1:])}
    return None


def run(job_dir: Path, brief: dict, palette: Palette, progress=None, script_file: Path | None = None) -> dict:
    job_dir.mkdir(parents=True, exist_ok=True)
    cache = job_dir / 'cache'
    cache.mkdir(exist_ok=True)
    logf = (job_dir / 'log.txt').open('a', encoding='utf-8')
    t_start = time.time()

    def log(msg: str):
        line = time.strftime('%H:%M:%S') + ' ' + msg
        logf.write(line + '\n')
        logf.flush()
        print(line, flush=True)

    def step(stage: str, frac: float, msg: str = ''):
        if progress:
            progress(stage, frac, msg)

    from . import archive_props, characters, director, drama_facts, research, writer, script as sc, voice, edit, audio, package, qa

    brief = {**brief, 'media_cache': str(cache / 'images')}
    # a reference film (owner, 28.11.2026: "produce it yourself, as a standard of work for the studio"): a notes line
    # "script | <name>" makes the film from studio/dossiers/<name>.script.json, with its sourced facts from
    # studio/dossiers/<name>.json — held to every check a written script is held to
    ref = reference_of(brief.get('notes') or '')
    if ref and script_file is None:
        script_file, brief = ref['script'], {**brief, 'dossier': str(ref['dossier']), 'notes': ref['notes']}
        log(f'Script: the reference film {ref["name"]}')
    live_sets = ingest_art(brief, log)

    # 1 research
    step('research', 0.0, 'Reading the archive')
    lp = job_dir / 'ledger.json'
    pack_path = Path(brief['drive_pack']) if brief.get('drive_pack') else None
    pack_notes = (read_json(pack_path).get('notes') or []) if pack_path and pack_path.exists() else None
    supplied = [{'name': n['name'], 'text': n['text']} for n in pack_notes if n.get('required')] if pack_notes is not None else None
    cached = read_json(lp) if lp.exists() else None
    owner_document_changed = cached is not None and supplied is not None and supplied != (cached.get('story_documents') or [])
    if cached is None or owner_document_changed:
        extra = []
        d = Path(brief['dossier']) if brief.get('dossier') else STUDIO / 'dossiers' / f'{brief["club_id"]}-{brief["season"].replace("/", "-")}.json'
        art_sets: list[str] = []
        base = None
        if d.exists():
            dos = read_json(d)
            extra, art_sets = dos['claims'], dos.get('art_sets') or []
            base = research.dossier_ledger(dos) if dos.get('ledger') == 'dossier' else None
            log(f'Research: {len(extra)} dossier claims from {d.name}')
        notes = research.note_claims(brief.get('notes') or '')
        if notes:
            log(f'Research: {len(notes)} quotes and headlines from the brief')
        kind = brief.get('kind') or 'season'
        if kind == 'rivalry':
            ledger = research.rivalry_ledger(brief['club_id'], brief['opponent'], brief['season'])
            for c in extra + notes:
                research.validate_claim(c)
                ledger['claims'].append(c)
            log(f'Research: every meeting with {brief["opponent"]} ({sum(1 for c in ledger["claims"] if c["fact"].get("kind") == "match")} matches)')
        else:
            ledger = research.build_ledger(brief['club_id'], brief['season'], extra + notes, base)
        if kind in ('match', 'tie') and brief.get('match_ids'):
            ledger = research.pick(ledger, brief['match_ids'])
            log(f'Research: {len(brief["match_ids"])} chosen match(es)')
        elif kind != 'rivalry' and (brief.get('focus_from') or brief.get('focus_to')):
            ledger = research.focus(ledger, brief.get('focus_from'), brief.get('focus_to'))
            log(f'Research: focused on {brief.get("focus_from") or "…"} → {brief.get("focus_to") or "…"} '
                f'({sum(1 for c in ledger["claims"] if c["fact"].get("kind") == "match")} matches)')
        art_sets = [*art_sets, *live_sets]
        if pack_notes is not None:
            ledger['story_documents'] = supplied
            ledger['pack_notes'] = '\n\n'.join(f"{n['pack']} · {n['name']}\n{n['text']}" for n in pack_notes if not n.get('required'))[:4000]
        ledger['art_sets'] = art_sets  # owner art made for this film, beyond <club>-<season> and common
        # grounded deep research (owner, 8.11.2026): context for the writer + facts Google's grounding ties to a page
        from . import deep_research, season_book
        season_book.attach(ledger, brief, cache, log)   # what the season won, its manager and top scorers (Wikipedia, cited)
        deep_research.enrich(ledger, brief, cache, log)
        director.attach(ledger)  # the story the record proves (docs/fanlife/66-directors-cut.md §1), after any focus or pick
        drama_facts.attach(ledger)  # what each match meant before kick-off: the record, the drought, the road, the clock
        characters.attach(ledger)   # the hero, the wound and the film's angle (studio/characters.py)
        archive_props.attach(ledger)   # the season's shirt and the players' archive cards, as claims (studio/archive_props.py)
        write_json(lp, ledger)
        log(f'Research: {len(ledger["claims"])} claims, {len(ledger["held"])} held')
    ledger = read_json(lp)
    from .paper import beat_index
    from . import media_assets, owner_story, owner_treatment
    # A resumed approved script already reflects these unchanged owner documents. Reapplying
    # normalization to a later enriched ledger can report a change and discard the approval.
    approved_script = (job_dir / 'editorial-script.json').exists()
    owner_updated = owner_document_changed
    if not approved_script or owner_document_changed:
        owner_updated = owner_story.apply(ledger) or owner_document_changed
    if owner_updated:
        ledger['summary'] = research.season_summary(ledger)
        for saved in [job_dir / name for name in ('script.json', 'editorial-script.json', 'editorial-plan.json', 'voice.json', 'script-pick.json')] + list(job_dir.glob('script-option-*.json')):
            saved.unlink(missing_ok=True)
        log('Research: applied the owner’s exact names and declared facts')
    # New uploads after Pause must reach the edit even when the ledger and chosen script already exist.
    ledger['art_sets'] = list(dict.fromkeys([*(ledger.get('art_sets') or []), *live_sets]))
    from .paper import clip_index
    ledger['media_assets'] = [p for sid in dict.fromkeys(live_sets) for p in [*beat_index(sid), *clip_index(sid)]]
    for asset in ledger['media_assets']:
        if asset.get('required'):
            media_assets.require_file(asset['key'])
    write_json(lp, ledger)
    if owner_updated or not isinstance(ledger.get('story'), dict) or ledger['story'].get('version') != director.STORY_VERSION:
        director.attach(ledger)  # a ledger written before the Director's Cut: its story is read off its own claims
        drama_facts.attach(ledger)
        characters.attach(ledger)
        archive_props.attach(ledger)
        write_json(lp, ledger)

    from . import commons
    commons_cache = cache / 'commons'

    # Keep identity policy on every path, including supplied and resumed scripts.
    ledger['identity_primary'] = palette.primary
    ledger['identity_rival_colours'] = palette.bans

    # 2 script
    step('script', 0.1, 'Writing the film')
    sp_ = job_dir / 'script.json'
    editorial_review = None
    owner_draft = owner_treatment.build(ledger) if brief.get('kind') == 'tie' and not script_file else None
    if owner_draft:
        write_json(lp, ledger)
    if brief.get('editorial') or owner_draft:
        from . import editorial
        selected, editorial_review = editorial.prepare_script(job_dir, brief, ledger, cache, log, owner_draft)
        if selected is None:
            return {'state': 'review', 'stage': 'script', 'editorial': editorial_review}
        write_json(sp_, selected)
    from . import hook_judge
    hook_check = lambda x: sc.validate_script(x, ledger, writer.script_minutes(x, brief), brief.get('kind')) + writer.hook_option_errors(x, ledger)  # noqa: E731
    if not sp_.exists():
        if script_file:
            s = owner_story.normalize(read_json(script_file), ledger.get('owner_name_aliases') or {})
            # checked once, with the film's ending in it: the CTA is part of the spoken length (a reference film of 870
            # words before the ending failed an 8-minute floor of 878 that the whole film, 965 words, meets — 28.11.2026)
            s['_writer'] = [{'source': f'supplied file {script_file.name}'}]
            s = sc.with_cta(s, f"{brief['club_id']}-{brief['season']}{'-' + Path(brief['dossier']).stem if brief.get('dossier') else ''}")
            sc.ensure_valid(s, ledger, float(brief['duration']), brief.get('kind'))
        elif int(brief.get('scripts') or 1) > 1:
            # three scripts, three angles: the owner chooses one in the studio (studio v3) — or, for a film made from a
            # pitch with one click (`auto_pick`), the hook judge chooses, so the three directors still each write theirs
            auto = bool(brief.get('auto_pick')) and not brief.get('choice')
            opts = sorted(job_dir.glob('script-option-*.json'))
            if not opts:
                made = writer.write_options(brief, {**ledger, 'bans': palette.bans}, cache, log, least=1 if auto else 2)
                for i, o in enumerate(made, 1):
                    write_json(job_dir / f'script-option-{i}.json', hook_judge.judge_script(o, ledger, hook_check, log, cache))
                opts = sorted(job_dir.glob('script-option-*.json'))
            for option in opts:
                commons.discover(brief, ledger, read_json(option), commons_cache, log)
            choice = brief.get('choice')
            if not choice and auto:
                made = [read_json(p) for p in opts]
                k, picked = hook_judge.pick_script(made, ledger, hook_check, brief.get('lead_director'), log)
                choice = int(opts[k].stem.rsplit('-', 1)[1])
                write_json(job_dir / 'script-pick.json', picked)
            elif not choice:
                return {'state': 'review', 'stage': 'script', 'options': [writer.option_summary(read_json(p), int(p.stem.rsplit('-', 1)[1])) for p in opts]}
            chosen = job_dir / f'script-option-{int(choice)}.json'
            if not chosen.exists():
                raise StageError('CHOICE', f'Script {choice} is not among the written options')
            s = owner_story.normalize(read_json(chosen), ledger.get('owner_name_aliases') or {})
            log(f'Script: option {choice} chosen by {"the hook judge" if auto else "the owner"}')
        else:
            # a director's pitch made with one click (owner, 8.11.2026) is written by the director who pitched it
            from .directors import BY_ID
            s = writer.write_script(brief, {**ledger, 'bans': palette.bans}, cache, log,
                                    director=BY_ID.get(brief.get('lead_director') or ''), drama=True)   # one rewrite if a chapter is not a mini-drama
            s = hook_judge.judge_script(s, ledger, hook_check, log, cache)   # the best of its three openings is the one spoken
        s = sc.with_cta(s, f"{brief['club_id']}-{brief['season']}{'-' + Path(brief['dossier']).stem if brief.get('dossier') else ''}")
        write_json(sp_, s)
        log(f'Script: "{sc.selected_title(s)}" · {sum(len(b["narration"].split()) for *_, b in sc.all_beats(s))} words')
    s = read_json(sp_)
    sc.ensure_football_accuracy(s, ledger)
    write_json(sp_, s)   # the derby check may have rewritten a line: every later stage reads the corrected script
    archive = commons.discover(brief, ledger, s, commons_cache, log)
    write_json(job_dir / 'commons-search.json', archive)
    if brief.get('stop_after') == 'script':
        return {'state': 'review', 'stage': 'script'}

    archive_assets = commons.ingest(archive, brief, commons_cache, log)
    ledger['media_assets'].extend(archive_assets)
    write_json(lp, ledger)

    # 3 voice
    step('voice', 0.2, 'Recording narration')
    from . import drama
    if brief.get('kind') not in ('classified', 'vlog'):
        drama.direct_script(s)   # the score sheet's deliveries: the held breath before a turn, the release (studio/drama.py)
    vp = job_dir / 'voice.json'
    if not vp.exists() or any(not (job_dir / 'voice' / b['file']).exists() for b in read_json(vp)['beats']):
        write_json(vp, voice.voice_script(s, job_dir / 'voice', cache / 'voice', log))
    v = read_json(vp)

    # 4 graphics + 5 edit
    step('graphics', 0.35, 'Drawing graphics')
    ed = edit.Editor(job_dir, ledger, s, v, palette, job_dir / 'art')
    plan_p = job_dir / 'plan.json'
    plan = ed.plan()
    # the engine: VOX (one paper board the camera glides across) is the documentary default; STORIES_VOX=0 or a brief
    # with engine/visual_style 'classic' keeps the classic edit
    from . import vox
    plan['engine'] = vox.engine_for(brief)
    from . import hyperframes
    if plan['engine'] == 'vox' and hyperframes.wanted(brief):
        plan['engine'] = hyperframes.ENGINE   # VOX drawn by HyperFrames (prototype; look 'vox-hf' or STORIES_VOX_HF=1)
    from .docu import plan as docu
    if plan['engine'] == 'vox' and docu.wanted(brief):
        plan['engine'] = docu.ENGINE   # the owner's graphic minimum (9.11.2026); look 'vox' / STORIES_DOCU=0 keep the board
    # the director's score sheet: an emotion and an intensity per beat, read by the camera, the cut, the mix and the gate
    try:
        plan = drama.attach(plan, s, ledger)
        a = plan['sheet']['arc']
        log(f"Director: score sheet — tension on {len(a['tension'])} beats, joy on {len(a['joy'])}, {len(a['turns'])} turn(s); the opening's question is "
            + ('not planted' if a['question'] is None else f"answered {a['answer_at']:.0%} in" if a['answer'] is not None else 'never answered'))
    except Exception as e:  # noqa: BLE001 — a plan of another shape: the film is made as before, without the sheet
        log(f'Director: no score sheet ({type(e).__name__})')
    if plan['engine'] == 'docu':
        # the editor cuts on the music's beats when the track the mix will choose is at hand; otherwise on words
        try:
            plan['beat_grid'] = audio.beat_grid(plan, brief.get('music') or 'auto', [x for x in (brief.get('tone'), brief.get('kind')) if x],
                                                f"{brief.get('club_id')}|{brief.get('season')}")
        except Exception as e:  # noqa: BLE001 — a grid is a nicety: the cut falls back to word boundaries
            plan['beat_grid'] = []
            log(f'Edit: no beat grid ({type(e).__name__}) — cuts land on words')
    if editorial_review is not None:
        plan, review = editorial.review_plan(job_dir, brief, ed, plan, editorial_review)
        if review is not None:
            step('edit', 0.39, 'Scene board ready for review')
            return {'state': 'review', 'stage': 'edit', 'editorial': review}
    from .common import sha256_json
    fingerprint = sha256_json({'version': media_assets.VERSION, 'plan': plan, 'media': ledger['media_assets']})
    media_assets.refresh_render(job_dir, fingerprint)
    write_json(plan_p, plan)
    write_json(job_dir / 'media-usage.json', plan.get('media_usage') or {})
    usage = plan.get('media_usage') or {}
    if usage.get('required'):
        log(f'Pictures: {usage["used"]}/{usage["required"]} selected pictures assigned to visible shots; {usage["added_seconds"]:.0f}s added to keep every picture readable')
    log(f'Edit: {len(plan["shots"])} shots, {plan["duration"] / 60:.2f} minutes, engine {plan["engine"]}')
    step('edit', 0.4, f'Rendering {len(plan["shots"])} shots')
    picture = job_dir / 'picture.mp4'
    if not picture.exists():
        render = edit.render_film
        if plan['engine'] == 'vox':
            from .vox.render import render_film as render
        elif plan['engine'] == 'vox-hf':
            from .hyperframes.render import render_film as render
        elif plan['engine'] == 'docu':
            from .docu.plan import render_film as render
        render(job_dir, plan, palette, log, workers=int(os.environ.get('STORIES_WORKERS', '0')) or None,
               tick=lambda d, t: step('edit', 0.4 + 0.38 * d / max(t, 1), f'Rendering shots: {d} of {t}'))

    # A successful render must acknowledge each selected image. A plan alone is not proof of inclusion.
    media_assets.verify_rendered(job_dir, plan)

    # 6 mix
    step('mix', 0.8, 'Mixing sound')
    mix = job_dir / 'mix' / 'mix.m4a'
    if not mix.exists():
        audio.build_mix(job_dir, plan, log, brief.get('crowd') or 'soft', brief.get('music') or 'auto',
                        tags=[x for x in (brief.get('tone'), brief.get('kind')) if x], seed=f"{brief.get('club_id')}|{brief.get('season')}")

    # 7 master + preview
    step('master', 0.85, 'Mastering')
    out = job_dir / 'out'
    out.mkdir(exist_ok=True)
    master = out / 'master.mp4'
    if not master.exists() and not (job_dir / 'intro-body.mp4').exists():
        kb = master_kbps(plan['duration'])
        look = LOOKS.get(brief.get('look') or STYLE_LOOK.get(brief.get('visual_style') or 'collage', 'clean'))
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(picture), '-i', str(mix), '-map', '0:v', '-map', '1:a',
                        *(['-vf', look] if look else []),
                        '-c:v', 'libx264', '-preset', os.environ.get('STORIES_MASTER_PRESET', 'medium'), '-profile:v', 'high', '-crf', '18',
                        '-maxrate', f'{kb}k', '-bufsize', f'{kb * 2}k', '-pix_fmt', 'yuv420p', '-g', '50', '-c:a', 'copy',   # the mix is already AAC: no second encode
                        '-shortest', '-movflags', '+faststart', str(out / 'master.part.mp4')], check=True)
        (out / 'master.part.mp4').rename(master)
    # Insert the owner-selected opening after mastering; all following timing is on the final film.
    from . import intros
    previous_stamp = (job_dir / 'intro.json').read_text() if (job_dir / 'intro.json').exists() else None
    intro_seconds = intros.prepend(master, job_dir, 'film', log)
    if previous_stamp != (job_dir / 'intro.json').read_text():
        (out / 'preview.mp4').unlink(missing_ok=True)
        (out / 'shorts.json').unlink(missing_ok=True)
    plan = intros.shift_plan(plan, intro_seconds)
    usage = plan.get('media_usage') or {}
    write_json(job_dir / 'media-usage.json', usage)
    preview = out / 'preview.mp4'
    if not preview.exists():
        # under 45 MB whatever the length (the storage plan's per-file limit): bitrate from duration
        kbps = max(220, min(1400, int(40 * 8 * 1000 / max(30, plan['duration'])) - 96))
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(master), '-vf', 'scale=-2:540', '-c:v', 'libx264', '-preset', 'veryfast', '-b:v', f'{kbps}k',
                        '-maxrate', f'{kbps * 2}k', '-bufsize', f'{kbps * 2}k', '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', str(out / 'preview.part.mp4')], check=True)
        (out / 'preview.part.mp4').rename(preview)

    # 8 package
    step('package', 0.9, 'Packaging for YouTube')
    cues = package.captions(plan)
    package.write_captions(cues, out)
    manifest = {
        'voice': {'provider': v['provider'], 'cloned_real_person': False,
                  'credit': ('ElevenLabs synthetic voice' if v['provider'] == 'elevenlabs' else 'Kokoro synthetic British voice (open model, Apache-2.0)')},
        'assets': asset_ledger(job_dir, s),
    }
    used = job_dir / 'mix' / 'track.txt'
    if used.exists():
        t = audio.music_track(used.read_text(encoding='utf-8').strip())
        manifest['assets'] = [a for a in manifest['assets'] if a['id'] != 'score'] + [
            {'id': 'music-' + t['id'], 'kind': 'music', 'owner': f"{t['artist']} — {t['title']}", 'origin': t['origin'],
             'licence': t['licence'], 'credit': t.get('credit'), 'credit_source': t.get('credit_source'), 'photoreal': False}]
    write_json(out / 'commons-search.json', {**archive, 'used': [a['key'] for a in archive_assets if any(sh['visual'].get('art') == a['key'] for sh in plan['shots'])]})
    write_json(out / 'assets.json', manifest)
    meta = package.youtube_metadata(s, plan, ledger, manifest)
    # the hook engine (studio/thumbs): three thumbnails, three hooks, and the Shorts cover — listed in youtube.json
    meta['thumbnails'] = package.thumbnails(s, ledger, palette, out, director=brief.get('director'), plan=plan)
    write_json(out / 'youtube.json', meta)
    (out / 'description.txt').write_text(meta['description'], encoding='utf-8')

    # 9 qa
    step('qa', 0.95, 'Checking the film')
    report = qa.check(job_dir, master, plan, cues, writer.script_minutes(s, brief) + (float(usage.get('added_seconds', 0)) + intro_seconds) / 60, palette, log,
                      intro_s=intro_seconds)
    # The experience gate failed on shots it can name: re-plan THOSE shots once (tighter cuts, another picture, a calm
    # way in — docu/editor.cut reads experience-replan.json) and render again, rather than hand the owner a film to fix.
    # Once only: the marker stays, so the second verdict is final and goes to the owner in plain words.
    redo = (report.get('experience') or {}).get('replan') or {}
    marker = job_dir / 'experience-replan.json'
    fresh = bool(redo and not report['ok'] and plan.get('engine') == 'docu' and not marker.exists())
    if fresh:
        write_json(marker, {'shots': redo, 'first': [c for c in report['checks'] if c['name'].startswith('experience') and not c['ok']]})
        if not _replan_changes(job_dir, plan, palette, log):
            # the re-plan would draw the same film (28.11.2026: Celtic was rendered a second time for 66 minutes and
            # failed the same three checks): keep the first render and its verdict, and say so
            log('Experience gate: the re-plan draws the same page — the first render stands')
            redo = {}
    if fresh and redo:
        log(f'Experience gate: re-planning {len(redo)} shot(s) once — ' + '; '.join(c['detail'] for c in report['checks'] if c['name'].startswith('experience') and not c['ok'])[:400])
        for stale in (picture, job_dir / 'docu.mp4', master, preview, job_dir / 'intro-body.mp4', job_dir / 'intro.json', out / 'qa.json'):
            stale.unlink(missing_ok=True)
        logf.close()
        return run(job_dir, {k: v for k, v in brief.items() if k != 'media_cache'}, palette, progress, script_file)
    report['media_usage'] = usage
    report['rights'] = rights_gaps(manifest)
    report['render_minutes'] = round((time.time() - t_start) / 60, 1)
    write_json(out / 'qa.json', report)

    # 10 shorts: every Short the script proposes, cut from the finished master (a failure costs the Shorts, not the film)
    shorts_p = out / 'shorts.json'
    if shorts_p.exists():
        old = read_json(shorts_p)
        if old and any(not sh.get('independent') or float(sh.get('seconds') or 0) > 30 for sh in old):
            shorts_p.unlink()  # legacy continuous excerpts cannot satisfy the new Shorts brief
    if not shorts_p.exists():
        step('qa', 0.97, 'Cutting the Shorts')
        try:
            from . import shorts
            made = shorts.auto(job_dir, s, ledger['club_name'], ledger['season'], palette.accent)
            write_json(shorts_p, made)
            log(f'Shorts: {len(made)} independent hooks; older scripts need their own new Short narration')
        except Exception as e:  # noqa: BLE001 — reported, never swallowed silently
            log(f'Shorts: none cut ({type(e).__name__}: {e})')
            write_json(shorts_p, [])
    step('done', 1.0, 'Ready for review')
    return {'state': 'ready' if report['ok'] and not report['rights'] else 'needs_review', 'qa': report, 'hook': hook_record(job_dir, s)}


def hook_record(job_dir: Path, script: dict) -> dict | None:
    """Why this hook opens the film, for the desk: the three scores, the reason, and — for a film made from a pitch —
    which director's script the judge chose (studio/hook_judge.py)."""
    hj = script.get('hook_judge')
    if not isinstance(hj, dict):
        return None
    pick = job_dir / 'script-pick.json'
    return {**hj, **({'scripts': read_json(pick)} if pick.exists() else {})}


def asset_ledger(job_dir: Path, script: dict) -> list[dict]:
    rows = [
        {'id': 'kit-graphics', 'kind': 'graphics', 'owner': 'FanLife (owner-supplied kits, 2 Nov 2026)', 'origin': 'owner', 'licence': 'owned', 'photoreal': False},
        {'id': 'kit-illustrations', 'kind': 'illustration', 'owner': 'FanLife (owner-supplied, AI-generated)', 'origin': 'ai-generated', 'licence': 'owned', 'photoreal': False,
         'note': 'Paper-cut collage (owner-supplied, AI-generated); symbolic scenes, fictional figures, no identifiable person.'},
        {'id': 'natural-earth', 'kind': 'map data', 'owner': 'Natural Earth', 'origin': 'world-atlas npm package', 'licence': 'public domain', 'photoreal': False},
        {'id': 'weekly-fonts', 'kind': 'fonts', 'owner': 'Archivo, Ultra, Shrikhand, Knewave (OFL)', 'origin': 'public/fonts', 'licence': 'SIL Open Font License', 'photoreal': False},
        {'id': 'score', 'kind': 'music', 'owner': 'FanLife', 'origin': 'synthesised by studio/audio.py for this film', 'licence': 'owned', 'photoreal': False},
        {'id': 'crowd', 'kind': 'sound', 'owner': 'FanLife (owner recordings, public/life/sfx/crowd-real-*)', 'origin': 'owner', 'licence': 'owned', 'photoreal': False,
         'note': 'Atmosphere only; not the sound of the matches described.'},
    ]
    for f in sorted((job_dir / 'art').glob('*.json')) if (job_dir / 'art').exists() else []:
        rows.append(read_json(f))
    # every owner art set the script draws on beyond the common kit, with what it is
    from .paper import beat_index
    keys = {v.get(k) for ch in script.get('chapters') or [] for b in ch.get('beats') or [] for v in [b.get('visual') or {}]
            for k in ('art', 'backdrop') if isinstance(v.get(k), str)}
    plan_file = job_dir / 'plan.json'
    if plan_file.exists():
        keys.update(sh['visual'].get('art') for sh in read_json(plan_file).get('shots', []) if sh['visual'].get('art'))
    from .paper import clip_index
    real = [p['key'] for set_id in sorted({k.split(':', 1)[1].split('/')[0] for k in keys if k and k.startswith(('beat:', 'clip:'))})
            for p in beat_index(set_id) + clip_index(set_id) if p['key'] in keys and (p.get('owner_photo') or p.get('owner_footage'))]
    if real:
        rows.append({'id': 'owner-footage', 'kind': 'photo/video', 'owner': 'FanLife (filmed by the owner in the stand)', 'origin': 'owner',
                     'licence': 'owned', 'photoreal': False, 'pieces': real,
                     'note': 'Real photos and phone clips from the stand that night; sound and metadata removed, no identifiable face.'})
    for set_id in sorted({k[5:].split('/')[0] for k in keys if k and k.startswith('beat:')} - {'common'}):
        pieces = [p for p in beat_index(set_id) if p['key'] in keys and not p.get('owner_photo')]
        for piece in pieces:
            if piece.get('archive'):
                rows.append({'id': f'commons-{piece["pageid"]}', 'kind': 'archive photo', 'owner': piece['creator'],
                             'origin': piece['source_url'], 'licence': piece['licence'], 'licence_url': piece.get('licence_url'),
                             'photoreal': False, 'archive': True, 'title': piece['source'], 'date': piece.get('date'),
                             'note': 'Context image; resized and colour graded. Not evidence of the narrated match.'})
        drive = [p for p in pieces if p.get('origin') == 'owner-drive']
        if drive:
            rows.append({'id': f'drive-{set_id}', 'kind': 'image', 'owner': 'Supplied by FanLife',
                         'origin': 'owner-drive', 'licence': drive[0]['licence'], 'photoreal': False,
                         'pieces': [p['key'] for p in drive]})
        pieces = [p for p in pieces if not p.get('archive') and p.get('origin') != 'owner-drive']
        if pieces:
            drawn = [p['key'] for p in pieces if p.get('illustrated')]
            rows.append({'id': f'art-{set_id}', 'kind': 'illustration', 'owner': 'FanLife (owner-supplied, AI-generated)', 'origin': 'ai-generated',
                         'licence': 'owned', 'photoreal': bool(drawn), 'pieces': len(pieces), 'illustrated': drawn,
                         'note': ('Some pictures are AI illustrations drawn to look like photographs or documents, based on match reports; '
                                  'marked ILLUSTRATION on screen. Personal details and newspaper marks are blurred.' if drawn else
                                  'Owner illustrations made for this film.')})
    # the moving-art library the cinema animated (studio/cinema/library.py): every piece, by name, from the plan
    plan_p = job_dir / 'plan.json'
    if plan_p.exists():
        used = sorted({e['key'] for sh in read_json(plan_p).get('shots') or [] for e in (sh.get('cinema') or {}).get('lib') or []})
        if used:
            rows.append({'id': 'moving-art-library', 'kind': 'illustration', 'owner': 'FanLife (owner-supplied, AI-generated)',
                         'origin': 'ai-generated', 'licence': 'owned', 'photoreal': False, 'pieces': used,
                         'note': 'Paper-cut pieces from the owner\'s "Dynamic Football Fan Art" folder, animated by the studio; '
                                 'fictional figures seen from behind, no identifiable person.'})
    return rows


def rights_gaps(manifest: dict) -> list[str]:
    return [f'{a["id"]}: licence not documented' for a in manifest['assets'] if not a.get('licence')]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--job', type=Path, required=True)
    ap.add_argument('--club', required=True)
    ap.add_argument('--season', required=True)
    ap.add_argument('--minutes', type=float, default=12)
    ap.add_argument('--topic', default='')
    ap.add_argument('--palette', type=Path, help='JSON from scripts/football-stories/palettes.ts')
    ap.add_argument('--script', type=Path)
    ap.add_argument('--look', choices=list(LOOKS), default='clean', help='the grade at the master: clean, archive (documentary), punch')
    ap.add_argument('--music', default='auto', help="the score: an owner track (track:<id> from kit/music/index.json) or 'auto'")
    ap.add_argument('--crowd', choices=['soft', 'off'], default='soft', help='crowd reactions at goals: soft (default) or none')
    ap.add_argument('--dossier', type=Path, help='a film\'s own dossier when a season has more than one film')
    a = ap.parse_args()
    pals = read_json(a.palette) if a.palette else {}
    pal = Palette.from_json(pals.get(a.club) or {'club_id': a.club, 'club_name': a.club, 'primary': '#B02D10', 'bans': []})
    brief = {'club_id': a.club, 'season': a.season, 'duration': a.minutes, 'topic': a.topic, 'crowd': a.crowd, 'music': a.music, 'look': a.look,
             **({'dossier': str(a.dossier)} if a.dossier else {})}
    try:
        r = run(a.job, brief, pal, script_file=a.script)
    except StageError as e:
        print(f'FAILED [{e.code}] {e}', file=sys.stderr)
        return 1
    print(json.dumps({k: v for k, v in r.items() if k != 'qa'}), r.get('qa', {}).get('ok'))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
