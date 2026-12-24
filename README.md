# 영어 연습

영어 한 문장을 무작위로 들려주고 받아쓰게 하는 연습과, 영→한·한→영 단어 테스트가 있는 웹앱입니다. https://minjubon.github.io/dictation/

- `index.html` 화면, `core.js` 채점, `clips.json` 문장 목록, `audio/` 문장별 음성
- `words.js` 단어 테스트, `words.json` 단어 목록, `audio/words/` 단어 발음
- 컴퓨터에서 열 때는 `python3 -m http.server`로 실행하세요.

## AI 목소리 문장 추가

`tools/sentences.json`에 문장을 더하고 `python tools/make_audio.py`를 실행합니다. 준비할 것은 그 파일 맨 위에 있습니다.
`id`는 음성 파일 이름이 되는 16진수 값이며 문장마다 달라야 합니다.

## 단어 추가

`tools/words.txt`에 `품사|단어|뜻` 형식으로 더하고 `tools/make_words.py`를 실행합니다.
뜻이 비슷한 단어끼리는 `words.js`의 `NEAR`에 묶어 두면 보기에 함께 나오지 않습니다.

## 휴대폰에 앱처럼 설치하기

https://minjubon.github.io/dictation/ 을 연 다음:

- 아이폰: Safari → 공유 → **홈 화면에 추가**
- 안드로이드: Chrome → 메뉴(⋮) → **홈 화면에 추가** 또는 **앱 설치**

## 출처와 라이선스

`audio/`의 파일은 이름에 따라 라이선스가 다릅니다. 문장별 출처 링크는 `clips.json`에 있습니다.

- `hpr*.mp3`: 팟캐스트 [Hacker Public Radio](https://hackerpublicradio.org)의 녹음,
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). 진행자와 에피소드는 `clips.json`의 `title`과 `url`에 있습니다.
  잘라 낸 이 파일들도 같은 라이선스를 따릅니다.
- `ami_*.mp3`: [AMI Meeting Corpus](https://groups.inf.ed.ac.uk/ami/corpus/)의 회의 녹음,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- `words/`: 단어 발음, AI 합성 음성.
- 나머지: AI 합성 음성. 문장은 Conor Bronsdon의 팟캐스트 [Chain of Thought](https://chainofthought.show)
  [대본](https://huggingface.co/datasets/conorbronsdon/chain-of-thought-podcast-transcripts)에서 발췌했습니다(CC BY 4.0).
  팟캐스트의 원래 음성은 쓰지 않았고, [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)(Apache 2.0)으로 합성했습니다.

실제 녹음은 한 문장씩 자르고, 모노로 바꾸고, 음량을 맞췄습니다. 이 앱은 위 제작자들과 관련이 없습니다.
