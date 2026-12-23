"""videos.txt에 적힌 영상의 영어 자막(직접 만든 것만)을 받아 captions/ 폴더에 저장합니다.

    pip install youtube-transcript-api requests
    python fetch_captions.py
"""
import json
import pathlib
import time

import requests
from youtube_transcript_api import YouTubeTranscriptApi

here = pathlib.Path(__file__).parent
out = here / "captions"
out.mkdir(exist_ok=True)
api = YouTubeTranscriptApi()

for line in (here / "videos.txt").read_text().splitlines():
    vid = line.split("#")[0].strip()
    if not vid or (out / f"{vid}.json").exists():
        continue
    try:
        meta = requests.get(
            "https://www.youtube.com/oembed",
            params={"url": f"https://www.youtube.com/watch?v={vid}", "format": "json"},
            timeout=20,
        )
        meta.raise_for_status()  # 퍼가기가 막힌 영상은 여기서 걸러집니다
        meta = meta.json()
        track = api.list(vid).find_manually_created_transcript(["en", "en-US", "en-GB"])
        cues = [{"start": c.start, "dur": c.duration, "text": c.text} for c in track.fetch()]
    except Exception as e:
        print("실패", vid, type(e).__name__, str(e).strip().splitlines()[:1])
        continue
    data = {"id": vid, "title": meta["title"], "channel": meta["author_name"], "cues": cues}
    (out / f"{vid}.json").write_text(json.dumps(data, ensure_ascii=False))
    print("저장", vid, meta["title"], len(cues))
    time.sleep(1)
