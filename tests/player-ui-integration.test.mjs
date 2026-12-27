import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
// H14 changes L5 direction and L4/6/8 energy only. Keep both L3/7 pins unchanged.
const gameplayHashes={"3":"10f42b1577ecdaf8d136f979d31795dbb4d03b166e1aa3de5af9ad95bc4e5815","4":"605cfc48564d53f896afa6f9fe5fe15f2a7419ad675bea2ffd00665c4845c9dd","5":"682761c3592eb9b5608412345c507348da1ddeefe9e0c5d8ebc5ba5a62111ba3","6":"89ed0e605dfeafc7c999b18cf1ee687fb65e76496c286d37471586ef40571b79","7":"6b18cc88d4794c8df21be8b8abbc4aedc5e8310af7f6516ab9882de59088e363","8":"c272cbc3e7f62ae096bf31b60429925117fdec82c84b56ab8ed766989e592022"};
const releaseHashes={"3":"03cfc3e6d966f22aef1470fdaa0e9fc673c379d9ff2037fa64df5b1ffd606fd8","4":"c7f0a4d9fc1bc11f3310a76573f258fbd9a398bf8b6c3729a57d16e98f4ef319","5":"eacce56a890c3ec56f3b437fd7894c85eede5cb09a2ea70e3d44377aaef64f4e","6":"254809b893f5e5e458545a3b6fd88dd1a5cd9ff704c1a7cf8b259bc6370037d9","7":"3e3f71fd4678d4d28c64a58394605ebabb5579596fe997be3268e8d7727a1758","8":"5d182681fa3487c658c405b773df5e831ca4a8c07a92965ac350c5ab8ac7b77d"};
function gameplay(code,ark){
  const part=(from,to)=>{
    const start=code.indexOf(from),end=code.indexOf(to,start+from.length);
    assert.ok(start>=0&&end>start,'missing protected engine section '+from);
    return code.slice(start,end);
  };
  return ark ? [
    part('function mapViewport()', 'let drawBounds;'),
    part('function roundSetup()', 'function drawFlyingBird('),
    part('function pointer(e)', "$('play').onclick"),
    part('function spawnBonus()', 'function updatePowerHUD()'),
    part('function huntExtras(dt)', 'const battleCopy=')
  ].join('') : [
    part('function targets()', 'function roundRect('),
    part('function launchBattle()', "$('start').onclick")
  ].join('');
}
for(const id of [3,5,7,4,6,8]){
 const family=[3,5,7].includes(id)?'arkanoid':'flight',file=`public/level${id}-${family}/game.js`;
 test(`A03/A04 level ${id}: preserve existing engine, clue reader pauses without reset`,()=>{
  const now=readFileSync(file,'utf8');
  const split=now.indexOf('\n// A04: reuse Pause');
  const sha=code=>createHash('sha256').update(code).digest('hex');
  assert.equal(sha(gameplay(now,family==='arkanoid')),gameplayHashes[id],'H14 hunt movement, collisions, rewards and battle handoff');
  assert.equal(sha(now.slice(0,split)),releaseHashes[id],'H14 standalone level, including controls and graphics');
  const adapter=now.slice(split);
  let paused=0;
  const state={mode:family==='arkanoid'?'flying':'playing'};
  const nodes={cardHelp:{textContent:''},detail:{textContent:''}};
  const win={};
  new Function('window','state','S','pause','$',adapter)(win,state,state,()=>{paused++;state.mode='paused';},id=>nodes[id]);
  assert.equal(win.hirunduReadQuestion('Complete clue'),true);assert.equal(paused,1);assert.equal(state.mode,'paused');
  assert.equal(nodes[family==='arkanoid'?'cardHelp':'detail'].textContent,'Complete clue');
  state.mode='battle';assert.equal(win.hirunduReadQuestion('No'),false);assert.equal(paused,1);
  const html=readFileSync(`public/level${id}-${family}/index.html`,'utf8');
  assert.match(html,/shared\/player-ui.css/);assert.match(html,/shared\/question-reader.js/);
 });
}
test('clue reader respects cover, language and battle state; focus goes to Resume',async()=>{
 const d=new JSDOM('<html lang="fr"><body><section class="question"><p id="question">Long clue</p></section><div id="cover" class="hidden"><button id="play">Resume</button></div></body></html>',{runScripts:'outside-only'});
 const doc=d.window.document;
 d.window.hirunduReadQuestion=clue=>{assert.equal(clue,'Long clue');doc.getElementById('cover').className='';return true;};
 d.window.eval(readFileSync('public/shared/question-reader.js','utf8'));
 const button=doc.querySelector('.hirundu-question-reader');assert.equal(button.hidden,false);assert.match(button.getAttribute('aria-label'),/Lire/);button.click();assert.equal(doc.activeElement.id,'play');
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(button.hidden,true);
 d.window.close();
});
test('A04 shared stylesheet cannot resize canvas or move the paddle or HUD',()=>{
 const css=readFileSync('public/shared/player-ui.css','utf8');
 assert.doesNotMatch(css,/(?:canvas|#arena|#microPad|#progress|\.battle-controls)\s*\{/);
});
