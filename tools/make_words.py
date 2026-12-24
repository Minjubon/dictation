"""tools/words.txt의 단어로 words.json과 발음 음성(audio/words/)을 만듭니다.

준비와 모델 파일은 make_audio.py와 같습니다. 이미 있는 음성은 다시 만들지 않습니다.
    python tools/make_words.py kokoro-v1.0.onnx voices-v1.0.bin
"""
import json
import pathlib
import subprocess
import sys

import numpy as np
from kokoro_onnx import Kokoro

# 품사에 따라 발음이 달라 직접 지정하는 단어
SAY = {"minute": "maɪnˈuːt.", "attribute": "ɐtɹˈɪbjuːt.", "exploit": "ɛksplˈɔɪt."}

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "audio/words"
out.mkdir(parents=True, exist_ok=True)
tts = Kokoro(sys.argv[1], sys.argv[2])
words = []
for line in (root / "tools/words.txt").read_text().splitlines():
    if not line or line[0] == "#":
        continue
    pos, word, meaning = line.split("|")
    words.append({"w": word, "p": pos, "m": meaning})
    path = out / f"{word.replace(' ', '_')}.mp3"
    if path.exists():
        continue
    voice = ("af_heart", "am_michael")[len(words) % 2]
    a, rate = tts.create(SAY.get(word, word + "."), voice=voice, lang="en-us", is_phonemes=word in SAY, speed=0.95)
    a = np.concatenate([np.zeros(int(rate * .15)), a, np.zeros(int(rate * .15))]).astype("float32")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-b:a", "48k", str(path)],
                   input=a.tobytes(), check=True)
keep = {w["w"].replace(" ", "_") + ".mp3" for w in words}
for f in out.glob("*.mp3"):
    if f.name not in keep:
        f.unlink()
(root / "words.json").write_text(json.dumps(words, ensure_ascii=False, separators=(",", ":")).replace("},{", "},\n{"))
print(len(words), "단어")
