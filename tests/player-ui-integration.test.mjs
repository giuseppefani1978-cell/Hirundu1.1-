import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
// Keep two independent checks. The mechanics below are pinned to H12 (93edcb5).
// The complete script before the clue-reader adapter is pinned to H13.
const gameplayHashes={"3":"10f42b1577ecdaf8d136f979d31795dbb4d03b166e1aa3de5af9ad95bc4e5815","4":"1ee4c3309240b123acd738a8855cfab0a59636e0e8b82b07ff68029d4ab175b8","5":"31472e0d7aa0896883b37b0c76c09402765dbd95c74a816d574d43072200b67f","6":"ff463bf2a6a871ddb2af9dc9195e558628d0c42fce13b95794f1cad811a3a6fd","7":"6b18cc88d4794c8df21be8b8abbc4aedc5e8310af7f6516ab9882de59088e363","8":"a9fe7c51398352e48bb0bb368dd8e62c07ad183e618af85747b9b526ce376ca8"};
const releaseHashes={"3":"03cfc3e6d966f22aef1470fdaa0e9fc673c379d9ff2037fa64df5b1ffd606fd8","4":"212cd98a50d217b1a07c48274a83f00e8338ddfa76b79a3bb9016fea6454d688","5":"00e5229cd2528b2871747b72250a1b9f85009e95cf95cf6a356dd5aa36f58c0e","6":"554a054446738b51ea7cd216c1b75cd9ab36c211ffc32c8082f9d3f3c680f469","7":"3e3f71fd4678d4d28c64a58394605ebabb5579596fe997be3268e8d7727a1758","8":"160edc390723365ed13140e5e3d3098ef94fd4d4f42770bf616636127ab36214"};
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
  assert.equal(sha(gameplay(now,family==='arkanoid')),gameplayHashes[id],'H12 hunt movement, collisions, rewards and battle handoff');
  assert.equal(sha(now.slice(0,split)),releaseHashes[id],'H13 standalone level, including controls and graphics');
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
