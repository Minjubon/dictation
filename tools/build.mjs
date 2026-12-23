// captions/*.json → ../clips.json      실행: node build.mjs
import fs from 'node:fs';
import { toClips } from '../core.js';

const here = new URL('.', import.meta.url);
const PER_VIDEO = 40;
const videos = {}, clips = [];
for (const f of fs.readdirSync(new URL('captions/', here)).filter(f => f.endsWith('.json')).sort()) {
  const d = JSON.parse(fs.readFileSync(new URL('captions/' + f, here)));
  const all = toClips(d.id, d.cues, { strict: true });
  // 영상 전체에서 고르게 고르기
  const step = Math.max(1, all.length / PER_VIDEO);
  const some = all.filter((_, i) => Math.floor(i / step) !== Math.floor((i - 1) / step));
  if (!some.length) continue;
  videos[d.id] = { title: `${d.title} — ${d.channel}` };
  clips.push(...some);
  console.log(d.id, d.title, `${some.length}/${all.length}`);
}
fs.writeFileSync(new URL('../clips.json', here), JSON.stringify({ videos, clips }, null, 0).replace(/\},\{"v"/g, '},\n{"v"'));
console.log(`문장 ${clips.length}개, 영상 ${Object.keys(videos).length}개`);
