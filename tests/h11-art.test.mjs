import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paintIsland } from '../src/legacy/salentoArt.js';

test('H11 shares one theme across the app and the six standalone game documents', () => {
  const paths = ['index.html'];
  for (let n=3; n<=8; n++) paths.push(`public/level${n}-${n%2?'arkanoid':'flight'}/index.html`);
  for (const page of paths) {
    const source = readFileSync(page, 'utf8');
    assert.equal(source.match(/shared\/h11\.css/g)?.length, 1, page);
  }
  assert.equal(readFileSync('public/shared/lilita-one.woff2').toString('ascii', 0, 4), 'wOF2');
});

test('H11 provides distinct art for all nine guardians and battlegrounds', () => {
  const cities = ['salento','gallipoli','lecce','acaya','leuca','copertino','nardo','messapia','ostuni'];
  const files = cities.flatMap((city, i) => [`guardian-${i+1}`, `battle_bg_${city}`]);
  const art = files.map(name => readFileSync(`public/assets/${name}.webp`));
  for (const data of art) assert.equal(data.toString('ascii', 8, 12), 'WEBP');
  assert.equal(new Set(art.map(data=>data.toString('base64'))).size, 18);
  for (const [level, file] of [[5,'boss-5'],[7,'boss-8']]) {
    const svg = readFileSync(`public/assets/${file}.svg`, 'utf8');
    assert.ok(svg.includes(art[(level-1)*2].toString('base64')));
  }
});

test('H11 sea margins preserve the original map rectangle in portrait and landscape', () => {
  for (const [w,h] of [[390,844],[844,390],[375,667],[768,1024]]) {
    const width=Math.min(w,h*2/3), height=width*1.5;
    const rect=[(w-width)/2,(h-height)/2,width,height];
    const map={width:1024,height:1536};
    const draws=[];
    let depth=0;
    const ctx={
      save(){depth++;},restore(){depth--;},scale(){},translate(){},fillRect(){},
      createLinearGradient(){return {addColorStop(){}};},drawImage(...args){draws.push(args);}
    };
    paintIsland(ctx,map,...rect,w,h);
    assert.deepEqual(draws.at(-1),[map,...rect]);
    assert.equal(depth,0);
  }
});
