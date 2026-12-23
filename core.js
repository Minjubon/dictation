// 받아쓰기 채점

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
