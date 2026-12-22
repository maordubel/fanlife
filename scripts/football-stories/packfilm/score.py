"""Original score for THE NIGHT FOOTBALL WENT SILENT: sparse felt piano over a low string drone, a restrained pulse
that enters for the comeback, cut to nothing before the fourth goal, and a last open chord. Plus the film's sound
objects: ball strike, net, referee whistle, room tone of an empty stadium. All synthesized here (no third-party audio).

    python3 music.py <out dir> <cues.json>
cues.json: {"total": seconds, "pulse_in": s, "cut": s, "back": s, "hits": [s...], "nets": [s...], "whistles": [s...]}
"""
import json, sys
import numpy as np
import soundfile as sf

SR = 44100
rng = np.random.default_rng(5)


def note_hz(n):
    names = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
    name, octv = n[:-1], int(n[-1])
    return 440.0 * 2 ** ((names[name] + 12 * (octv + 1) - 69) / 12)


def piano(f, dur=4.0, vel=0.5):
    t = np.arange(int(SR * dur)) / SR
    out = np.zeros_like(t)
    for h, a in ((1, 1.0), (2, 0.42), (3, 0.18), (4, 0.09), (5, 0.05), (6, 0.025)):
        det = 1 + 0.0004 * h * h
        out += a * np.sin(2 * np.pi * f * h * det * t) * np.exp(-t * (1.1 + 0.9 * h) * (f / 260) ** 0.3)
    att = np.minimum(t / 0.006, 1)
    hammer = rng.normal(0, 1, len(t)) * np.exp(-t * 90) * 0.04
    felt = np.convolve(out, np.ones(18) / 18, mode='same')   # felt: soften the top
    return (felt * att + hammer) * vel


def pad(freqs, dur, vol=0.08):
    t = np.arange(int(SR * dur)) / SR
    out = np.zeros_like(t)
    for f in freqs:
        for d in (-0.15, 0.0, 0.17):
            out += np.sin(2 * np.pi * (f + d) * t + rng.uniform(0, 6.28))
    env = np.minimum(t / 3.0, 1) * np.minimum((dur - t) / 3.0, 1)
    lfo = 0.75 + 0.25 * np.sin(2 * np.pi * 0.07 * t)
    return out * env * lfo * vol / len(freqs)


def reverb(x, secs=3.2, wet=0.32):
    n = int(SR * secs)
    ir = rng.normal(0, 1, n) * np.exp(-np.arange(n) / SR * 3.0)
    ir[:int(SR * 0.02)] = 0
    ir /= np.sqrt((ir ** 2).sum())
    L = len(x) + n
    nfft = 1 << (L - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[:len(x)]
    return x * (1 - wet) + y * wet * 1.6


def thump(vol=0.9):
    t = np.arange(int(SR * 0.5)) / SR
    f = 120 * np.exp(-t * 18) + 48
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)
    click = rng.normal(0, 1, len(t)) * np.exp(-t * 300) * 0.6
    return (body + click) * vol


def net(vol=0.6):
    t = np.arange(int(SR * 0.9)) / SR
    n = rng.normal(0, 1, len(t))
    n = np.convolve(n, np.ones(6) / 6, mode='same') - np.convolve(n, np.ones(40) / 40, mode='same')
    return n * np.exp(-t * 5) * np.minimum(t / 0.02, 1) * vol


def whistle(dur=0.9, vol=0.35):
    t = np.arange(int(SR * dur)) / SR
    trill = 1 + 0.03 * np.sign(np.sin(2 * np.pi * 26 * t))
    s = np.sin(2 * np.pi * 2900 * trill * t) + 0.3 * np.sin(2 * np.pi * 5800 * trill * t)
    env = np.minimum(t / 0.03, 1) * np.minimum((dur - t) / 0.08, 1)
    return s * env * vol


def place(buf, sig, at):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[:j - i]


def main(out, cues):
    c = json.load(open(cues))
    total = c['total']
    N = int(SR * (total + 1))
    mus = np.zeros(N)
    # chords (A minor world): Am, F, C, G, then Dm, Am, E
    prog = [('A2', ['A3', 'C4', 'E4']), ('F2', ['F3', 'A3', 'C4']), ('C3', ['C4', 'E4', 'G4']), ('G2', ['G3', 'B3', 'D4']),
            ('D3', ['D4', 'F4', 'A4']), ('A2', ['A3', 'C4', 'E4']), ('F2', ['F3', 'A3', 'C4']), ('E2', ['E3', 'G#3', 'B3'])]
    bar = 4.0
    t = 1.5
    k = 0
    cut, back = c.get('cut', 1e9), c.get('back', 1e9)
    while t < total - 6:
        bass, ch = prog[k % len(prog)]
        if not (cut - 0.2 < t < back):
            place(mus, piano(note_hz(bass), 5.5, 0.32), t)
            for i, n in enumerate(ch + [ch[1]]):
                if rng.random() < 0.85:
                    place(mus, piano(note_hz(n) * (2 if (k % 4 == 3 and i == 2) else 1), 3.5, 0.17 + 0.05 * rng.random()), t + 0.5 + i * 0.75 + rng.normal(0, 0.015))
            place(mus, pad([note_hz(bass), note_hz(bass) * 1.5], bar + 3, 0.07), t)
        t += bar; k += 1
    # last open chord
    for n in ('A2', 'E3', 'A3', 'C4', 'E4', 'B4'):
        place(mus, piano(note_hz(n), 7.0, 0.22), total - 6.2)
    # restrained pulse for the comeback and the hat-trick: a low felt heartbeat
    pin = c.get('pulse_in', 1e9)
    beat = 60 / 72
    tt = pin
    while tt < min(cut, total - 8):
        place(mus, thump(0.22), tt); place(mus, thump(0.12), tt + 0.28)
        tt += beat
    mus = reverb(mus)
    # empty stadium room tone: low wind
    room = rng.normal(0, 1, N)
    for _ in range(3):
        room = np.convolve(room, np.ones(64) / 64, mode='same')
    room *= 0.06 / (np.abs(room).max() + 1e-9)
    sfx = np.zeros(N)
    for h in c.get('hits', []):
        place(sfx, thump(0.8), h)
    for h in c.get('nets', []):
        place(sfx, net(0.5), h)
    for h in c.get('whistles', []):
        place(sfx, whistle(), h)
    sfx = reverb(sfx, 2.4, 0.45)   # every sound carries across empty seats
    mix = mus * 0.9 + room + sfx
    fade = np.ones(N); fl = int(SR * 2.5); fade[-fl:] = np.linspace(1, 0, fl)
    mix *= fade
    mix /= max(1e-9, np.abs(mix).max()) / 0.89
    sf.write(f'{out}/score.wav', mix.astype(np.float32), SR)
    sf.write(f'{out}/music_only.wav', (mus * 0.9 + room).astype(np.float32) / max(1e-9, np.abs(mix).max()), SR)
    print('ok', total)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
