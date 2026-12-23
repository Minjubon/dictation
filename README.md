# 한 문장 받아쓰기

유튜브 영상에서 영어 한 문장을 무작위로 들려주고 받아쓰게 하는 웹페이지입니다.

- `index.html` 화면, `core.js` 채점과 문장 나누기, `clips.json` 문장 목록
- 파일을 직접 열면 유튜브가 재생되지 않습니다. 웹 주소로 열거나 `python3 -m http.server`로 실행하세요.

## 기본 문장 늘리기

집 컴퓨터에서 실행하세요. 서버에서는 유튜브가 자막 요청을 자주 막습니다.

1. `tools/videos.txt`에 영상 ID를 한 줄에 하나씩 적습니다. 직접 만든 영어 자막이 있는 영상만 됩니다.
2. `pip install youtube-transcript-api requests`
3. `python tools/fetch_captions.py`
4. `node tools/build.mjs`

`build.mjs`는 `tools/captions/`에 있는 자막만으로 `clips.json`을 새로 만듭니다. 이 폴더는 저장소에 올리지 않으므로,
처음 실행할 때는 `videos.txt`의 기존 영상 자막도 함께 받아야 기존 문장이 유지됩니다.

## 휴대폰에 앱처럼 설치하기

https://minjubon.github.io/dictation/ 을 연 다음:

- 아이폰: Safari → 공유 → **홈 화면에 추가**
- 안드로이드: Chrome → 메뉴(⋮) → **홈 화면에 추가** 또는 **앱 설치**
