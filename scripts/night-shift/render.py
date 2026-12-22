"""Render two condensed airchecks from the recorded DJ decisions.

Run from the repo root with a directory containing Kokoro's ONNX and voice files.
See README.md for dependencies. No recordings of the programmed songs are used.
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import butter, sosfilt

root = Path('public/night-shift')
assets = Path(sys.argv[1])
kokoro = Kokoro(str(assets / 'kokoro-v1.0.int8.onnx'), str(assets / 'voices-v1.0.bin'))
rate = 24000
tau = 2 * np.pi
tempos = {'Soul': 84, 'Jazz': 105, 'Ambient': 72, 'Hip-hop': 92, 'House': 122, 'Disco': 115}


def bed(style, seconds):
    """Four original electric-piano voicings with a different rhythm section per format."""
    beat = 60 / tempos[style]
    rng = np.random.default_rng(tempos[style])
    mix = np.zeros(round(seconds * rate))
    t = np.arange(len(mix)) / rate
    four = style in ('House', 'Disco')
    pads = style == 'Ambient'
    voicings = [(38, 53, 57, 60, 64), (43, 53, 57, 59, 64),
                (36, 52, 55, 59, 62), (41, 52, 55, 57, 60)]

    def hit(at, length, instrument, pitch=0, gain=1):
        offset = round(at * beat * rate)
        target = mix[offset:offset+round(length * beat * rate)]
        if not len(target):
            return
        x = t[:len(target)]
        phase = tau * 440 * 2**((pitch - 69) / 12) * x
        if instrument == 'kick':
            wave = .62*np.sin(tau*(49*x + 2.7*(1-np.exp(-40*x))))*np.exp(-10*x)
        elif instrument in ('snare', 'hat'):
            noise = rng.normal(size=len(x))
            hat = instrument == 'hat'
            wave = sosfilt(butter(2, 7400 if hat else 1700, 'high', fs=rate, output='sos'), noise)
            if not hat:
                wave += .65*np.sin(tau*175*x)
            wave *= (.09 if hat else .13)*np.exp((-45 if hat else -21)*x)
        elif instrument == 'bass':
            wave = .28*(np.sin(phase) + .24*np.sin(2*phase))*np.exp(-2.7*x)
        else:
            wave = np.sin(phase + .6*np.sin(2*phase)*np.exp(-5*x)) + .52*np.sin(phase*1.002)
            wave *= .094*(1-np.exp((-3 if pads else -140)*x))*np.exp((-.46 if pads else -2.4)*x)
        target += gain*wave*np.minimum(1, x*500)*np.minimum(1, (len(x)/rate-x)*50)

    for bar in range(int(seconds / (4*beat))+1):
        b = 4*bar
        bass, *chord = voicings[bar % 4]
        for step in ([0, 1.5, 2.5, 3.5] if four else [0, 2.66] if not pads else [0]):
            for n, pitch in enumerate(chord):
                hit(b+step+n*.012, 5 if pads else .48 if four else 1.9, 'key', pitch, .75 if step else 1)
        hit(b+1.5, 1.8, 'key', chord[(bar+2)%4]+12, .65)
        hit(b+3.25, .72, 'key', chord[bar%4]+12, .52)
        if pads:
            continue
        for i in range(4):
            if four or i in (0, 2):
                hit(b+i, .8, 'kick', gain=.42 if style == 'Jazz' else .86)
            if i % 2:
                hit(b+i, .45, 'snare', gain=.68)
            hit(b+i, .25, 'hat', gain=.45)
            hit(b+i+(.66 if style=='Jazz' else .54), .42, 'hat')
        for step in ([0,1,2,3] if style=='Jazz' else [.5,1.5,2.5,3.5] if four else [0,1.75,2.5]):
            hit(b+step, .74, 'bass', bass+(7 if step==3 else 0))
    return mix / (np.std(mix)+1e-6)


def segment(action):
    text = action['mic'].replace('312-555-0148', 'three one two, five five five, oh one four eight')
    text = re.sub(r'\bFM\b', 'F M', text)
    y, sr = kokoro.create(text, voice='af_heart', speed=1.01)
    assert sr == rate
    y = np.tanh(y / np.std(y) * .23)
    start = int(rate * 1.05)
    end = start + len(y)
    music = bed(action['program'], end/rate + 2.3)
    t = np.arange(len(music)) / rate
    gain = np.interp(t, [0, .2, .72, 1, end/rate, end/rate+.35, t[-1]-.65, t[-1]],
                     [0, .134, .134, .048, .048, .138, .138, 0])
    mix = music * gain
    mix[start:end] += y
    return .94 * np.tanh(mix)


pair = json.loads((root / 'pair-1.json').read_text())
cues = {}
opening = segment(pair['empty']['history'][0]['action'])
for key in ('empty', 'kitchen'):
    segments = [opening]
    segments.extend(segment(item['action']) for item in pair[key]['history'][1:])
    samples = np.concatenate(segments)
    starts = np.cumsum([0]+[len(s) for s in segments]) / rate
    cues[key] = np.round(starts, 3).tolist()
    sf.write(root / (key+'.mp3'), samples, rate, bitrate_mode='VARIABLE', compression_level=.27)
    print(key, cues[key], flush=True)
(root / 'cues.json').write_text(json.dumps(cues, indent=2)+'\n')
