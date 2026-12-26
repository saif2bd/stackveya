"""Synthesise one narration clip with Kokoro-82M (Apache-2.0 weights), fully offline after the first download.

    pip install kokoro soundfile      # also needs espeak-ng (brew install espeak-ng / apt install espeak-ng)
    node video-production/render.mjs --tts=command --tts-command="python3 video-production/tts/kokoro_say.py {text} {out}"

Voice: KOKORO_VOICE (default af_heart, American English). See the model card's VOICES.md for others.
Not run in the StackVeya build environment (no network to install it) — test on your machine first.
"""
import os
import sys

import numpy as np
import soundfile as sf
from kokoro import KPipeline

text_file, out_file = sys.argv[1], sys.argv[2]
text = open(text_file, encoding="utf-8").read().strip()
voice = os.environ.get("KOKORO_VOICE", "af_heart")
pipeline = KPipeline(lang_code=voice[0])  # 'a' American English, 'b' British English
chunks = [audio for _, _, audio in pipeline(text, voice=voice, speed=1.0)]
sf.write(out_file, np.concatenate(chunks), 24000)
