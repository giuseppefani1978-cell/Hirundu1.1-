import test from 'node:test';
import assert from 'node:assert/strict';
import { huntSpace, islandLayer } from '../src/legacy/salentoArt.js';
import { wingPose } from '../src/legacy/flightArt.js';
import { createLevelSession, setupHuntControls } from '../src/legacy/levelSession.js';
import { readFileSync } from 'node:fs';

test('compact browser chrome leaves at least 84% of the screen width for the 2:3 island',()=>{
  for (const [w,h] of [[355,590],[375,667],[390,844],[430,932]]) {
    const {top,availW,availH}=huntSpace(w,h);
    const width=Math.min(availW,availH/1.5);
    assert.ok(width/w >= .84 && width<=w);
    assert.ok(top+width*1.5 <=h);
  }
});

test('static sea and map paint once per resolution, not on every frame',()=>{
  let renders=0,blits=0;
  const map={width:1024,height:1536};
  const painter=islandLayer();
  const surface={
    drawImage(...args){if(args.length===5)renders++;},
    setTransform(){},save(){},restore(){},translate(){},scale(){},fillRect(){},
    createLinearGradient(){return { addColorStop(){} };}
  };
  const ctx={drawImage(){blits++;}};
  globalThis.document={createElement:()=>({getContext:()=>surface})};
  try {
    for(let i=0;i<120;i++)painter(ctx,map,25,103,303,455,355,590,2);
    assert.equal(renders,1);assert.equal(blits,120);
    painter(ctx,map,12,116,366,549,390,844,2);
    assert.equal(renders,2);
  } finally {delete globalThis.document;}
});

test('wing cycle has distinct up, spread and down poses at both refresh rates',()=>{
  for(const hz of [60,120]){
    const poses=Array.from({length:hz},(_,i)=>wingPose(i*1000/hz,3));
    assert.deepEqual([...new Set(poses)],[0,1,2,3]);
    assert.ok(poses.every((x,i)=>!i||Math.abs(x-poses[i-1])<=1));
  }
});

test('sliding the thumb changes direction and lifting it stops without drift',()=>{
  const btn=Object.assign(new EventTarget(),{style:{},dataset:{dx:'0',dy:'-1'}});
  const pad={getBoundingClientRect:()=>({left:0,top:0,width:150,height:150})};
  globalThis.document=Object.assign(new EventTarget(),{querySelectorAll:()=>[btn],querySelector:()=>pad});
  globalThis.window=new EventTarget();
  const session=createLevelSession(), player={x:.5,y:.5};
  try{
    const move=setupHuntControls(player,()=>.005,()=>true,session);
    btn.dispatchEvent(Object.assign(new Event('pointerdown'),{pointerId:8}));
    for(let i=0;i<8;i++)move(1/60);
    assert.ok(player.y<.5);
    window.dispatchEvent(Object.assign(new Event('pointermove'),{pointerId:8,clientX:127,clientY:75}));
    for(let i=0;i<12;i++)move(1/60);
    assert.ok(player.x>.52);
    window.dispatchEvent(Object.assign(new Event('pointerup'),{pointerId:8}));
    const stopped=player.x;move(1/60);assert.equal(player.x,stopped);
  }finally{session.dispose();delete globalThis.window;delete globalThis.document;}
});

test('all standalone games load the shared renderer after their engine',()=>{
  for(let n=3;n<=8;n++){
    const source=readFileSync(`public/level${n}-${n%2?'arkanoid':'flight'}/index.html`,'utf8');
    assert.ok(source.indexOf('shared/wingbeat.js')>source.indexOf('src="game.js'));
  }
});
