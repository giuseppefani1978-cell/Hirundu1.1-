import { effectsOn } from './flightArt.js';

// Below a 2:1 screen ratio the pad occupies the open water to the south-west.
// Keep a single aspect ratio for rendering, moving and testing every target.
export function huntSpace(w,h,side=6) {
  const compact = h <= w*2.00;
  const top = Math.min(h*.18, h<=690?103:116);
  const bottom = compact ? Math.min(h*.06,32) : Math.min(196, h*.201);
  return {top,availW:Math.max(1,w-2*side),availH:Math.max(1,h-top-bottom)};
}

// Fallback for an unavailable texture or the standalone drawing API.
export function paintIsland(ctx, map, x, y, width, height, W, H, dpr=1) {
  const renderer=globalThis.HirunduWaters;
  if (renderer) return renderer.backdrop(ctx,map,x,y,width,height,W,H,dpr);
  ctx.fillStyle='#004679';
  ctx.fillRect(0,0,W,H);
  ctx.drawImage(map,x,y,width,height);
}

export function islandLayer() {
  let layer, prevW, prevH, prevDpr, prevImage, prevTexture;
  return function paint(ctx,map,x,y,width,height,W,H,dpr){
    const ocean=globalThis.HirunduWaters;
    const texture=ocean?.sea.complete&&ocean.sea.naturalWidth;
    if (!layer || texture!==prevTexture || prevW!==W || prevH!==H || prevDpr!==dpr || map!==prevImage){
      layer ||= document.createElement('canvas');
      layer.width=Math.floor(W*dpr);
      layer.height=Math.floor(H*dpr);
      const surface=layer.getContext('2d',{alpha:false});
      surface.setTransform(dpr,0,0,dpr,0,0);
      paintIsland(surface,map,x,y,width,height,W,H,dpr);
      prevTexture=texture;
      prevW=W;prevH=H;prevDpr=dpr;prevImage=map;
    }
    ctx.drawImage(layer,0,0,W,H);
    ocean?.islandLife(ctx,x,y,width,height,W,H,performance.now()/1000);
  };
}

export function paintBurst(ctx, point, now, ox, oy, dw, dh){
  if (!point || !effectsOn()) return;
  const t=(now-point.time)/580;
  if (t<0 || t>1) return;
  const eased=1-(1-t)**3;
  ctx.save();
  ctx.translate(ox+point.x*dw,oy+point.y*dh);
  ctx.globalAlpha=1-t;
  ctx.strokeStyle='#fff9b6';ctx.lineWidth=3*(1-t);
  ctx.beginPath();ctx.arc(0,0,6+eased*33,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5+.24;
    const r=(i%2?54:39)*eased;
    ctx.fillStyle=i%2?'#fffbd9':'#ffb300';
    ctx.save();ctx.translate(Math.cos(a)*r,Math.sin(a)*r+14*t*t);
    ctx.rotate(t*4+a);
    ctx.fillRect(-2,-4,4,8);ctx.restore();
  }
  ctx.restore();
}

export function paintBeacon(ctx, x, y, size=1) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  ctx.beginPath();
  ctx.arc(0,1.4,8.4,0,Math.PI*2);
  ctx.fillStyle='#002850';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0,0,7.1,0,Math.PI*2);
  ctx.fillStyle='#ed4525';
  ctx.fill();
  ctx.lineWidth=2;
  ctx.strokeStyle='#fff5c3';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-.7,-.9,3.2,0,Math.PI*2);
  ctx.fillStyle='#fff8a5';
  ctx.fill();
  ctx.restore();
}

export function paintTreasure(ctx,x,y,r,points=5) {
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  for(let i=0;i<points*2;i++){
    const a=Math.PI*i/points-Math.PI/2;
    const d=i%2?r*.54:r;
    ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);
  }
  ctx.closePath();
  ctx.lineJoin='round';
  ctx.lineWidth=5;
  ctx.strokeStyle='#823608';
  ctx.stroke();
  const gold=ctx.createLinearGradient(0,-r,0,r);
  gold.addColorStop(0,'#ffffb3');
  gold.addColorStop(.4,'#ffde28');
  gold.addColorStop(1,'#ec6b00');
  ctx.fillStyle=gold;
  ctx.fill();
  ctx.lineWidth=2;
  ctx.strokeStyle='#fff5a2';
  ctx.stroke();
  ctx.fillStyle='white';
  ctx.beginPath();
  ctx.arc(-r*.2,-r*.2,r*.16,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
}
