"""tools/sentences.json의 문장을 음성으로 만들어 audio/와 clips.json에 저장합니다.

    pip install kokoro-onnx soundfile        (ffmpeg도 필요)
    python tools/make_audio.py kokoro-v1.0.onnx voices-v1.0.bin

모델 파일: https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
이미 만든 음성은 다시 만들지 않습니다.
"""
import json
import pathlib
import re
import subprocess
import sys
import tempfile

import soundfile as sf
from kokoro_onnx import Kokoro

VOICES = [
    ("af_heart", "미국 여성"), ("am_michael", "미국 남성"), ("bf_emma", "영국 여성"), ("bm_george", "영국 남성"),
    ("af_bella", "미국 여성"), ("am_fenrir", "미국 남성"), ("am_puck", "미국 남성"), ("bm_fable", "영국 남성"),
]

root = pathlib.Path(__file__).resolve().parent.parent
audio = root / "audio"
audio.mkdir(exist_ok=True)
tts = Kokoro(sys.argv[1], sys.argv[2])
# 실제 사람 목소리 문장은 그대로 둠
clips = [c for c in json.loads((root / "clips.json").read_text())["clips"] if not c.get("ai")]

for s in json.loads((root / "tools/sentences.json").read_text()):
    voice, label = VOICES[int(s["id"], 16) % len(VOICES)]
    out = audio / f"{s['id']}.mp3"
    if not out.exists():
        samples, rate = tts.create(s["t"], voice=voice, lang="en-us" if voice[0] == "a" else "en-gb")
        with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
            sf.write(tmp.name, samples, rate)
            # 앞에 0.2초 여백: 재생 시작 순간 첫소리가 잘리지 않게
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp.name, "-af", "adelay=200,apad=pad_dur=0.2",
                            "-ac", "1", "-b:a", "48k", str(out)], check=True)
    words = re.findall(r"[A-Za-z']+", s["t"])
    score = len(words) + 1.5 * sum(len(w) >= 8 for w in words)
    clips.append({"id": s["id"], "t": s["t"], "l": 2 if score >= 13 else 1, "voice": f"AI {label}", "ai": 1, "title": s["title"], "url": s["url"]})

(root / "clips.json").write_text(json.dumps({"clips": clips}, ensure_ascii=False, separators=(",", ":")).replace('},{"id"', '},\n{"id"'))
print(len(clips), "문장, 중상급", sum(c["l"] == 2 for c in clips))
