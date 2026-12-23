// 채점과 문장 나누기. 브라우저와 tools/build.mjs가 함께 씁니다.

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ',,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',');

function spell(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + spell(n % 100) : '');
  if (n < 1e6) return spell(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + spell(n % 1000) : '');
  return String(n);
}

// 아포스트로피를 빼면 다른 단어가 되는 것들은 정확히 써야 정답
const NEEDS_APOSTROPHE = new Set(["we're", "it's", "i'll", "we'll", "he'll", "she'll", "i'd", "we'd", "she'd", "let's", "who's"]);

export function tokenize(text) {
  return text.toLowerCase()
    .replace(/[\u2018\u2019\u02BC`\u00B4]/g, "'")
    .replace(/(\d),(?=\d{3})/g, '$1')
    .replace(/\d+/g, d => ` ${d.length < 7 ? spell(+d) : d} `)
    .replace(/%/g, ' percent ')
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .split(' ')
    .map(w => w.replace(/^'+|'+$/g, ''))
    .filter(Boolean)
    .map(w => (w === 'ok' ? 'okay' : w))
    .map(w => (NEEDS_APOSTROPHE.has(w) ? w : w.replace(/'/g, '')));
}

// 정답 단어마다 맞았는지, 그리고 답에 더 들어간 단어가 무엇인지 돌려줍니다.
export function grade(answer, typed) {
  const a = tokenize(answer), b = tokenize(typed);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const parts = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { parts.push({ type: 'ok', word: a[i] }); i++; j++; continue; }
    // 다음 일치 지점까지의 틀린 구간을 한꺼번에 짝짓기
    const missing = [], extra = [];
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i] === b[j])) {
      if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) missing.push(a[i++]);
      else extra.push(b[j++]);
    }
    for (let k = 0; k < Math.max(missing.length, extra.length); k++) {
      if (k >= missing.length) parts.push({ type: 'extra', typed: extra[k] });
      else if (k >= extra.length) parts.push({ type: 'missing', word: missing[k] });
      else parts.push({ type: 'wrong', word: missing[k], typed: extra[k] });
    }
  }
  return { parts, correct: a.length > 0 && parts.every(p => p.type === 'ok') };
}

const ABBR = /(?:^|\s)(?:Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|vs|etc|No|[A-Z]|[A-Za-z]\.[A-Za-z])\.$/;

const clean = t => t
  .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
  .replace(/\[[^\]]*\]|\([^)]*\)|[\u266A\u266B]/g, ' ')
  .replace(/(^|\s)(>>|--?)(?=\s|[A-Z])/g, ' ')
  .replace(/^\s*[A-Z][A-Za-z.]*(?: [A-Z][A-Za-z.]*){0,2}:\s/, ' ')
  .replace(/\s+/g, ' ').trim();

export function levelOf(text, seconds) {
  const w = tokenize(text);
  const long = w.filter(x => x.length >= 8).length;
  const score = w.length / 6 + long * 0.6 + w.length / seconds / 2;
  return score >= 4.2 ? 2 : 1;
}

function toClip(video, text, start, end) {
  text = text.replace(/^['\s]+|\s+$/g, '').replace(/\s*--\s*/g, ' \u2014 ').trim();
  if ((text.match(/"/g) || []).length % 2) text = text.replace(/"/g, '');
  if (/\b(\w+)\W+\1\W+\1\b/i.test(text) || /[A-Z]\.[A-Z]\. [A-Z]/.test(text)) return null;
  const words = tokenize(text).length, seconds = end - start;
  if (words < 6 || words > 20 || seconds < 1.5 || seconds > 11) return null;
  const rate = words / seconds;
  if (rate < 1.1 || rate > 5) return null;
  if (/[^\x20-\x7E\u2013\u2014\u2026\u00E9]/.test(text)) return null;
  return { v: video, s: +Math.max(0, start - 0.15).toFixed(2), e: +(end + 0.3).toFixed(2), t: text, l: levelOf(text, seconds) };
}

// cues: [{start, dur, text}] → 문장 단위 클립.
// strict면 자막 줄의 경계와 문장 경계가 맞는 것만 남겨, 앞뒤가 잘리지 않게 합니다.
export function toClips(video, cues, { strict = false } = {}) {
  const list = cues.map((c, i) => {
    const next = cues[i + 1];
    const end = next ? Math.min(c.start + (c.dur || 6), next.start) : c.start + (c.dur || 4);
    // 말 일부가 지워졌을 수 있는 줄 (화자 이름, 문장 중간의 괄호)
    const cut = /^\s*[A-Z][A-Za-z.]*(?: [A-Z][A-Za-z.]*){0,2}:\s/.test(c.text) || /\w[^.?!]*\([^)]*\)\s*[a-z]/.test(c.text);
    return { start: c.start, end, text: clean(c.text), cut };
  }).filter(c => c.text && c.end > c.start);
  if (!list.length) return [];

  const all = list.map(c => c.text).join(' ');
  const clips = [];
  const stops = (all.match(/[.?!]/g) || []).length;
  if (stops < all.split(' ').length / 60) {
    // 자동 자막처럼 문장부호가 없으면 자막 줄을 묶어서 사용
    let group = [];
    for (const c of list) {
      if (group.length && c.start - group.at(-1).end > 1) group = [];
      group.push(c);
      const text = group.map(g => g.text).join(' ');
      if (tokenize(text).length >= 7) {
        clips.push(toClip(video, text, group[0].start, c.end));
        group = [];
      }
    }
    return clips.filter(Boolean);
  }

  let text = '', start = null, startAligned = false, broken = false, prevEnd = null;
  for (const c of list) {
    if ((text && c.start - prevEnd > 2) || (strict && c.cut)) broken = true;
    prevEnd = c.end;
    const at = k => c.start + (c.end - c.start) * (k / c.text.length);
    const re = /[.?!]+["')]*(?=\s|$)/g;
    let from = 0, m;
    const push = to => {
      const piece = c.text.slice(from, to).trim();
      if (!piece) return;
      if (start === null) { start = at(from); startAligned = from === 0; }
      text += (text ? ' ' : '') + piece;
    };
    while ((m = re.exec(c.text))) {
      const to = m.index + m[0].length;
      const rest = c.text.slice(to).trim();
      if (ABBR.test(c.text.slice(0, to)) || (rest && !/^["'A-Z0-9]/.test(rest))) continue;
      push(to);
      const endAligned = !rest;
      if (!broken && /^["'A-Z0-9]/.test(text) && (!strict || (startAligned && endAligned)))
        clips.push(toClip(video, text, start, at(to)));
      text = ''; start = null; broken = false; from = to;
    }
    push(c.text.length);
  }
  return clips.filter(Boolean);
}

export function parseVideoId(url) {
  const m = url.trim().match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})(?![\w-])/) || url.trim().match(/^([\w-]{11})$/);
  return m ? m[1] : null;
}

// 유튜브 "스크립트 표시"에서 복사한 글 → cues
export function parseTranscript(raw) {
  const cues = [];
  for (let line of raw.split(/\r?\n/)) {
    line = line.trim();
    const m = line.match(/^\[?(?:(\d+):)?(\d{1,2}):(\d{2})\]?(?=\D|$)\s*(.*)$/);
    if (m) {
      cues.push({ start: (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3], text: '' });
      line = m[4];
    }
    // 시간 옆에 함께 복사되는 "1분 5초", "1 minute, 5 seconds" 제거
    line = line.replace(/^(?:\d+\s*(?:hours?|minutes?|seconds?|시간|분|초),?\s*)+/, '');
    if (line && cues.length) cues.at(-1).text += ' ' + line;
  }
  const out = cues.filter(c => c.text.trim());
  return out.map((c, i) => ({ ...c, dur: out[i + 1] ? out[i + 1].start - c.start : 4 }));
}
