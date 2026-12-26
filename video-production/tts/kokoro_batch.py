"""Kokoro-82M narration for one lesson (called by render.mjs with --tts=kokoro).

Usage: python kokoro_batch.py <jobs.json> <out_dir> <model_dir> <voice> <speed>
jobs.json: [{"id": "s00-0", "sentences": ["...", "..."]}, ...]
Writes <out_dir>/<id>.wav per step (48 kHz mono) and <out_dir>/tts-result.json with
per-sentence [start, end] times so captions follow the real audio.

Needs: pip install kokoro-onnx soundfile   and the model files from `npm run videos:voice`
(kokoro-v1.0.onnx + voices-v1.0.bin, Apache-2.0). Works on Windows, macOS and Linux.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

jobs_file, out_dir, model_dir, voice, speed = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5])
model = os.path.join(model_dir, "kokoro-v1.0.onnx")
if not os.path.exists(model):
    model = os.path.join(model_dir, "kokoro-v1.0.int8.onnx")
kokoro = Kokoro(model, os.path.join(model_dir, "voices-v1.0.bin"))
lang = "en-gb" if voice.startswith("b") else "en-us"
GAP = 0.28  # pause between sentences, seconds
SR_OUT = 48000

jobs = json.load(open(jobs_file, encoding="utf-8"))
result = {}
for n, job in enumerate(jobs, 1):
    pieces, spans, t = [], [], 0.0
    for sentence in job["sentences"]:
        samples, sr = kokoro.create(sentence, voice=voice, speed=speed, lang=lang)
        samples = np.asarray(samples, dtype=np.float32)
        # trim leading/trailing near-silence so timings are tight
        nz = np.where(np.abs(samples) > 0.004)[0]
        if len(nz):
            samples = samples[max(0, nz[0] - int(0.03 * sr)): nz[-1] + int(0.06 * sr)]
        # resample to 48 kHz (linear is fine for speech at this ratio)
        x = np.linspace(0, len(samples) - 1, int(len(samples) * SR_OUT / sr))
        samples = np.interp(x, np.arange(len(samples)), samples).astype(np.float32)
        dur = len(samples) / SR_OUT
        spans.append([round(t, 3), round(t + dur, 3)])
        pieces += [samples, np.zeros(int(GAP * SR_OUT), dtype=np.float32)]
        t += dur + GAP
    audio = np.concatenate(pieces[:-1]) if pieces else np.zeros(SR_OUT, dtype=np.float32)
    peak = float(np.max(np.abs(audio))) or 1.0
    audio = audio * min(1.0, 0.89 / peak)
    path = os.path.join(out_dir, job["id"] + ".wav")
    sf.write(path, audio, SR_OUT, subtype="PCM_16")
    result[job["id"]] = {"file": path, "duration": round(len(audio) / SR_OUT, 3), "sentences": spans}
    print(f"\r  narration {n}/{len(jobs)}", end="", flush=True)
print()
json.dump(result, open(os.path.join(out_dir, "tts-result.json"), "w", encoding="utf-8"))
