# 한 문장 받아쓰기

영어 한 문장을 무작위로 들려주고 받아쓰게 하는 웹앱입니다. https://minjubon.github.io/dictation/

- `index.html` 화면, `core.js` 채점, `clips.json` 문장 목록, `audio/` 문장별 음성
- 컴퓨터에서 열 때는 `python3 -m http.server`로 실행하세요.

## 문장 추가

`tools/sentences.json`에 문장을 더하고 `python tools/make_audio.py`를 실행합니다. 준비할 것은 그 파일 맨 위에 있습니다.
`id`는 음성 파일 이름이 되는 16진수 값이며 문장마다 달라야 합니다.

## 휴대폰에 앱처럼 설치하기

https://minjubon.github.io/dictation/ 을 연 다음:

- 아이폰: Safari → 공유 → **홈 화면에 추가**
- 안드로이드: Chrome → 메뉴(⋮) → **홈 화면에 추가** 또는 **앱 설치**

## 출처

문장은 Conor Bronsdon의 팟캐스트 [Chain of Thought](https://chainofthought.show)
[대본](https://huggingface.co/datasets/conorbronsdon/chain-of-thought-podcast-transcripts)에서 발췌했습니다
([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). 문장마다 에피소드 링크가 `clips.json`에 있습니다.
팟캐스트의 원래 음성은 쓰지 않았습니다. 이 앱은 팟캐스트 측과 관련이 없습니다.

음성은 [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)(Apache 2.0)으로 합성했습니다.
