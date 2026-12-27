import { effectsOn } from './flightArt.js';

// Below a 2:1 screen ratio the pad occupies the open water to the south-west.
// Keep a single aspect ratio for rendering, moving and testing every target.
export function huntSpace(w,h,side=6) {
  const compact = h <= w*2.00;
  const top = Math.min(h*.18, h<=690?103:116);
  const bottom = compact ? Math.min(h*.06,32) : Math.min(196, h*.201);
  return {top,availW:Math.max(1,w-2*side),availH:Math.max(1,h-top-bottom)};
}

// Reflect only the narrow, water-only perimeter at its original scale, then
// fade it into deep water. Cached once per viewport, never tiled per frame.
export function paintIsland(ctx, map, x, y, width, height, W, H) {
  const sw = map.width*.012, sh = map.height*.014;
  const dw = Math.max(1,width*.012),dh = Math.max(1,height*.014);
  ctx.fillStyle='#003465';
  ctx.fillRect(0,0,W,H);
  for(const side of [-1,1]){
    const edgeX=side<0?x:x+width, edgeY=side<0?y:y+height;
    const sx=side<0?0:map.width-sw, sy=side<0?0:map.height-sh;
    const capX=Math.max(0,side<0?x:W-edgeX), capY=Math.max(0,side<0?y:H-edgeY);
    for(let n=0;n*dw<Math.min(capX,56);n++){
      ctx.save();
      const left=edgeX+(side<0?-(n+1):n)*dw;
      const flip=n%2===0;
      ctx.translate(left+(flip?dw:0),y);
      if(flip)ctx.scale(-1,1);
      ctx.drawImage(map,sx,0,sw,map.height,0,0,dw+1,height);
      ctx.restore();
    }
    for(let n=0;n*dh<Math.min(capY,60);n++){
      ctx.save();
      const top=edgeY+(side<0?-(n+1):n)*dh;
      const flip=n%2===0;
      ctx.translate(x,top+(flip?dh:0));
      if(flip)ctx.scale(1,-1);
      ctx.drawImage(map,0,sy,map.width,sh,0,0,width,dh+1);
      ctx.restore();
    }
  }
  ctx.drawImage(map,x,y,width,height);
  for (const dir of [-1,1]) {
    const horizontal=dir<0?x:x+width;
    const vertical=dir<0?y:y+height;
    const a=ctx.createLinearGradient(horizontal-dir*8,0,horizontal+dir*42,0);
    a.addColorStop(0,'#00346500');a.addColorStop(.55,'#003465df');a.addColorStop(1,'#003465');
    ctx.fillStyle=a;ctx.fillRect(0,0,W,H);
    const b=ctx.createLinearGradient(0,vertical-dir*12,0,vertical+dir*40);
    b.addColorStop(0,'#00346500');b.addColorStop(.65,'#003465e8');b.addColorStop(1,'#003465');
    ctx.fillStyle=b;ctx.fillRect(0,0,W,H);
  }
  const shade=ctx.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'#001c47dd');
  shade.addColorStop(.19,'#001c4700');
  shade.addColorStop(.83,'#001c4700');
  shade.addColorStop(1,'#001c4799');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,W,H);
}

export function islandLayer() {
  let layer, prevW, prevH, prevDpr, prevImage;
  return function paint(ctx,map,x,y,width,height,W,H,dpr){
    if (!layer || prevW!==W || prevH!==H || prevDpr!==dpr || map!==prevImage){
      layer ||= document.createElement('canvas');
      layer.width=Math.floor(W*dpr);
      layer.height=Math.floor(H*dpr);
      const surface=layer.getContext('2d',{alpha:false});
      surface.setTransform(dpr,0,0,dpr,0,0);
      paintIsland(surface,map,x,y,width,height,W,H);
      prevW=W;prevH=H;prevDpr=dpr;prevImage=map;
    }
    ctx.drawImage(layer,0,0,W,H);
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
