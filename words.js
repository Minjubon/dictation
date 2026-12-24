// 단어 테스트. 화면 요소는 index.html의 #words 안에 있습니다.
const $ = id => document.getElementById(id);
const POS = { v: '동사', a: '형용사', n: '명사', d: '부사', p: '표현' };

// 뜻이 비슷해 한 문제의 보기에 함께 나오면 안 되는 단어들
const NEAR = `forbid prohibit reject decline|imitate simulate|bias prejudice stereotype misconception|obstacle barrier constraint restriction|dispute controversy friction tension
aggravate deteriorate|compulsory mandatory vital crucial|innate inherent|obvious apparent distinct explicit|chronic persistent|tedious dull mediocre|shallow superficial|profound intense severe harsh fierce drastic
fragile brittle vulnerable susceptible prone|robust stable resilient rigid stubborn|ambiguous vague obscure|skeptical indifferent|peculiar notorious|authentic genuine legitimate valid|convincing plausible feasible|identical consistent
reluctant deliberate|reckless impulsive spontaneous|temporary preliminary|enormous abundant|comprehensive thorough|flexible versatile|competent outstanding prominent sophisticated|diligent eager vigorous ambitious
considerate generous humble modest|adequate sensible|mutual simultaneous|random arbitrary|unprecedented incredible|minute trivial subtle|dominant exclusive
flourish thrive|diminish decline vanish evaporate|discard eliminate withdraw retrieve|eliminate dismiss|hinder disrupt interrupt undermine intervene|endure tolerate undergo persist sustain
enhance reinforce refine consolidate|enforce implement impose initiate|modify transform adjust distort|obtain derive inherit retrieve accumulate|retain sustain prolong persist|exceed surpass prevail precede|confront tackle
restrain suppress confine overwhelm|assume speculate infer anticipate|imply convey illustrate depict|elaborate specify clarify illustrate emphasize|reveal emerge|acknowledge accommodate|exploit utilize manipulate
stimulate provoke induce evoke|foster cultivate|devote dedicate strive|incorporate compile consolidate constitute|resolve reconcile compromise negotiate|terminate suspend postpone|assert emphasize condemn accuse|inspect assess verify supervise
collaborate comply|compensate substitute|allocate yield submit|comprehend interpret grasp contemplate|neglect overlook dismiss|deduct diminish|deteriorate collapse
circumstance crisis adversity dilemma|hazard precaution crisis|catastrophe famine drought epidemic crisis|flaw drawback nuisance|outcome consequence|outlook perspective insight perception|intuition instinct insight|assumption hypothesis premise rationale
compassion empathy|grief resentment guilt strain anxiety fatigue|enthusiasm ambition morale|endeavor commitment|loyalty integrity dignity conscience|privilege access|heritage legacy|asset estate surplus revenue commodity equity|liability obligation burden
remedy alternative|priority significance merit|trait tendency aptitude|allegation suspicion|penalty sanction|acquaintance peer|procedure routine strategy|prospect outlook|shortage deficit|component ingredient|wisdom insight expertise|scrutiny surveillance|proportion criterion threshold|milestone breakthrough triumph|incentive temptation|capacity aptitude|encounter coincidence|discrepancy inequality|verdict consensus|circumstance phenomenon
consequently accordingly ultimately eventually|virtually approximately relatively barely|thoroughly consistently|furthermore nevertheless|primarily exclusively|deliberately frankly|initially primarily|presumably allegedly
call off put off turn down do away with|get over make up for cope with put up with|end up turn out|figure out come up with look into sort out work out|give in fall apart drop out|get rid of do away with run out of|live up to keep up with|pay off work out|show off stand out|settle down get along`;
const groups = NEAR.split(/[|\n]/);
const near = (a, b) => groups.some(g => ` ${g} `.includes(` ${a} `) && ` ${g} `.includes(` ${b} `));

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const plain = s => s.toLowerCase().replace(/[^a-z]/g, '');

export function choices(word, all) {
  const mine = word.m.split(', ');
  const ok = all.filter(x => x.p === word.p && x.w !== word.w && !near(x.w, word.w) && !x.m.split(', ').some(m => mine.includes(m)));
  const out = [];
  for (const x of shuffle(ok)) {
    if (!out.some(y => near(x.w, y.w))) out.push(x);
    if (out.length === 3) break;
  }
  return shuffle([word, ...out]);
}

// 쓴 글자 중 정답과 순서가 맞는 글자 표시
export function compare(answer, typed) {
  const a = plain(answer), b = plain(typed);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push(['ok', a[i]]); i++; j++; }
    else if (j < b.length && (i >= a.length || L[i][j + 1] >= L[i + 1][j])) out.push(['extra', b[j++]]);
    else { out.push(['gap', '\u00A0']); i++; }
  }
  return out;
}

export function setup({ save, store, stats, sound }) {
  save.wdone ||= []; save.wmiss ||= []; save.wmode ||= 'mix';
  let all = [], now = null, ask = '', state = 'idle', failed = false, hints = 0, turn = 0, timer = null;
  const later = new Map();   // 틀린 단어 → 다시 나올 차례
  const file = () => `audio/words/${now.w.replace(/ /g, '_')}.mp3`;
  const say = (text, kind = '') => { $('wmsg').textContent = text; $('wmsg').className = kind; };
  const hear = () => { if (now) sound(file(), say); };

  function pick() {
    turn++;
    const last = now?.w;
    const miss = all.filter(x => save.wmiss.includes(x.w) && x.w !== last && (later.get(x.w) ?? 0) <= turn);
    let fresh = all.filter(x => !save.wdone.includes(x.w) && !save.wmiss.includes(x.w));
    if (miss.length && (!fresh.length || Math.random() < 0.4)) return miss[Math.floor(Math.random() * miss.length)];
    if (!fresh.length) { save.wdone = []; fresh = all.filter(x => x.w !== last && !save.wmiss.includes(x.w)); }
    if (!fresh.length) fresh = all.filter(x => x.w !== last);
    return fresh[Math.floor(Math.random() * fresh.length)];
  }
  function pattern() {
    let n = 0;
    return now.w.split(' ').map(part => [...part].map(ch => (n++ <= hints ? ch : '_')).join(' ')).join('\u2003');
  }
  function next() {
    clearTimeout(timer);
    now = pick(); state = 'ask'; failed = false; hints = 0; say('');
    ask = save.wmode === 'mix' ? (Math.random() < 0.5 ? 'ek' : 'ke') : save.wmode;
    const ek = ask === 'ek';
    $('wkind').textContent = `${ek ? '영 → 한' : '한 → 영'} · ${POS[now.p]}`;
    $('wq').textContent = ek ? now.w : now.m; $('wq').lang = ek ? 'en' : 'ko';
    $('wpat').hidden = ek; $('wpat').textContent = pattern(); $('wpat').setAttribute('aria-label', `${now.w[0]}로 시작, ${plain(now.w).length}글자`);
    $('wres').textContent = ''; $('whear').hidden = !ek; $('wchoices').hidden = !ek; $('wform').hidden = ek; $('wnext').hidden = true; $('wreveal').hidden = false; $('whint').hidden = ek;
    if (ek) {
      $('wchoices').replaceChildren(...choices(now, all).map((x, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = `${i + 1}. ${x.m}`; b.dataset.w = x.w;
        b.onclick = () => choose(b);
        return b;
      }));
      hear();
    } else {
      $('wtyped').value = ''; $('wtyped').readOnly = false; $('wtyped').focus({ preventScroll: true });
    }
  }
  function miss() {
    failed = true;
    if (!save.wmiss.includes(now.w)) save.wmiss.push(now.w);
    later.set(now.w, turn + 5); store();
  }
  function pass() {
    state = 'passed';
    stats.word();
    if (!failed) {
      save.wmiss = save.wmiss.filter(w => w !== now.w);
      if (!save.wdone.includes(now.w)) save.wdone.push(now.w);
    }
    store();
    say(failed ? '맞았습니다. 이 단어는 조금 뒤에 다시 나옵니다.' : '맞았습니다!', 'ok');
    $('wres').textContent = `${now.w} : ${now.m}`;
    $('whear').hidden = $('wnext').hidden = false; $('wreveal').hidden = $('whint').hidden = true;
    if (ask === 'ke') hear();
    timer = setTimeout(next, failed ? 3000 : 1800);
  }
  function choose(b) {
    if (state !== 'ask') return;
    if (b.dataset.w === now.w) { b.classList.add('main'); return pass(); }
    b.disabled = true; miss();
    say('아닙니다. 다시 골라 보세요.', 'bad');
  }
  function check() {
    if (state === 'passed') return next();
    const typed = $('wtyped').value;
    if (!plain(typed)) return say('영어 단어를 입력하세요.');
    if (plain(typed) === plain(now.w)) { $('wtyped').readOnly = true; return pass(); }
    miss();
    say('철자가 다릅니다. 고쳐 보세요.', 'bad');
    $('wres').replaceChildren(...compare(now.w, typed).map(([k, ch]) => {
      const s = document.createElement('span'); s.className = k; s.textContent = ch; return s;
    }));
    $('wtyped').focus({ preventScroll: true });
  }
  $('wform').onsubmit = e => { e.preventDefault(); check(); };
  $('whint').onclick = () => { hints++; miss(); $('wpat').textContent = pattern(); $('wtyped').focus({ preventScroll: true }); };
  $('wreveal').onclick = () => {
    miss();
    if (ask === 'ek') { for (const b of $('wchoices').children) b.disabled = b.dataset.w !== now.w; say('정답만 남겼습니다. 눌러서 넘어가세요.'); }
    else { $('wres').textContent = now.w; hear(); say('정답을 보고 한 번 써 보세요.'); $('wtyped').focus({ preventScroll: true }); }
  };
  $('whear').onclick = () => { clearTimeout(timer); hear(); };
  $('wnext').onclick = next;
  $('wmode').value = save.wmode;
  $('wmode').onchange = () => { save.wmode = $('wmode').value; store(); if (now) next(); };
  document.addEventListener('keydown', e => {
    if ($('words').hidden || e.target.closest('input, select, textarea, button') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '4' && ask === 'ek' && state === 'ask') { const b = $('wchoices').children[e.key - 1]; if (b && !b.disabled) choose(b); }
    else if (e.key === 'Enter' && state === 'passed') { e.preventDefault(); next(); }
  });
  return {
    hear,
    leave() { clearTimeout(timer); },
    async enter() {
      if (now) { if (state === 'passed') next(); return; }
      try { if (!all.length) { const r = await fetch('words.json', { cache: 'no-cache' }); if (r.ok) all = await r.json(); } } catch {}
      if ($('words').hidden) return;
      $('wbody').hidden = !all.length;
      if (!all.length) return say('단어를 불러오지 못했습니다. 인터넷 연결을 확인하고 탭을 다시 눌러 주세요.', 'bad');
      save.wmiss = save.wmiss.filter(w => all.some(x => x.w === w));
      next();
    },
  };
}
