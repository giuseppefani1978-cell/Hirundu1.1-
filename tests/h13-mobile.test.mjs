import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as file} from 'node:fs';
import {JSDOM} from 'jsdom';
import {execFileSync} from 'node:child_process';
const read=p=>file(p,'utf8');
test('the game consumes callouts and selection, preserving name editing and links',()=>{
  const dom=new JSDOM('<div class="game"><button><span>Action</span></button><input><a href="/">Link</a></div><p>Outside</p>',{runScripts:'outside-only'});
  const w=dom.window;
  w.eval(read('public/shared/mobile.js'));
  for(const name of ['contextmenu','selectstart','dragstart']){
    for(const selector of ['input','a','p','span']){
      const event=new w.Event(name,{bubbles:true,cancelable:true});
      w.document.querySelector(selector).dispatchEvent(event);
      assert.equal(event.defaultPrevented,selector==='span');
    }
  }
  w.close();
});
test('battle backgrounds resize once, then blit until image or dimensions change',()=>{
  const dom=new JSDOM('<body></body>',{runScripts:'outside-only'}),w=dom.window;
  let scales=0,blits=0;
  w.HTMLCanvasElement.prototype.getContext=()=>({drawImage(){scales++}});
  w.eval(read('public/shared/mobile.js'));
  const hero={naturalWidth:1440,naturalHeight:960}, c={drawImage(){blits++}};
  for(let n=0;n<120;n++)w.HirunduArena(c,hero,844,390,1.5);
  assert.equal(scales,1);assert.equal(blits,120);
  w.HirunduArena(c,hero,667,320,1.5);assert.equal(scales,2);
  w.HirunduArena(c,{...hero},667,320,1.5);assert.equal(scales,3);
  assert.equal(w.HirunduArena(c,{},667,320,1.5),false);
  w.close();
});
for(const n of [4,6,8])test('flight '+n+' keeps HUD nodes, updates notices and invokes real waste artwork',()=>{
  const dir='public/level'+n+'-flight/';
  const src=read(dir+'game.js'),html=read(dir+'index.html');
  assert.ok(html.indexOf('shared/waters.js')<html.indexOf('src="game.js'));
  assert.doesNotMatch(html,/defer src="\.\.\/shared\/waters/);
  assert.doesNotMatch(src,/🗑️|🧴|🥫|🧃/);
  assert.match(src,/HirunduWaters\.waste\(ctx,o,S\)/);
  const dom=new JSDOM(html),doc=dom.window.document;
  const s={round:0,energy:100,coffee:0,rustico:0,shield:0,phase:'free',mode:'playing',clock:0};
  const paint=new Function('document','$','T','places','S','lang',src.slice(src.indexOf('function hud()'),src.indexOf('function say('))+';return hud;')(
    doc,id=>doc.getElementById(id),()=>({free:'Vol libre'}),Array.from({length:10},()=>({name:'Lecce'})),s,'fr');
  paint();
  const bar=doc.getElementById('progress'),first=bar.firstChild;
  const observer=new dom.window.MutationObserver(()=>{});
  observer.observe(doc.body,{subtree:true,attributes:true,childList:true});
  for(let i=0;i<120;i++)paint();
  assert.equal(observer.takeRecords().length,0);
  s.round=1;s.notice='Bravo';s.noticeUntil=1;paint();
  assert.equal(bar.firstChild,first);
  assert.equal(bar.querySelectorAll('i.done').length,1);
  assert.equal(doc.getElementById('question').textContent,'Bravo');
  s.clock=2;paint();assert.equal(doc.getElementById('question').textContent,'Vol libre');
  dom.window.close();
});
for(const n of [3,5,7])test('rebound '+n+' runs ten rounds, collision and guardian checks',()=>{
  const result=execFileSync(process.execPath,['tests/level'+n+'-rebound.cjs'],{encoding:'utf8'});
  assert.match(result,/PASS/);
});
