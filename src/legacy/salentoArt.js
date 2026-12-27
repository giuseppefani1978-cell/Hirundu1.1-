// Display only. The game passes its original viewport, time and target centres.
// Extend the sea into the unused margins without moving the playfield.
export function paintIsland(ctx, map, x, y, width, height, W, H) {
  const edge = 0.024;
  // Reflect a band of open water so tall devices have no stretched pixels.
  const strip = Math.max(1, height * .017);
  for (const dir of [-1, 1]) {
    const limit = dir < 0 ? y : H - y - height;
    if (limit <= 0) continue;
    const sourceH = map.height * .017;
    const sourceY = dir < 0 ? 0 : map.height - sourceH;
    ctx.save();
    ctx.translate(x, dir < 0 ? y : y + height);
    for (let offset=0; offset<limit; offset+=strip) {
      const flip = Math.round(offset/strip) % 2 === 0;
      const start = dir < 0 ? -offset-strip : offset;
      ctx.save();
      ctx.translate(0, start + (flip ? strip : 0));
      if (flip) ctx.scale(1, -1);
      ctx.drawImage(map,0,sourceY,map.width,sourceH,0,0,width,strip+1);
      ctx.restore();
    }
    ctx.restore();
  }
  if (x > 0) {
    ctx.drawImage(map, 0, 0, map.width*edge, map.height, 0, 0, x+1, H);
    ctx.drawImage(map, map.width*(1-edge), 0, map.width*edge, map.height, x+width-1, 0, x+1, H);
  }
  ctx.drawImage(map, x, y, width, height);
  const shade=ctx.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'#001c47dd');
  shade.addColorStop(.21,'#001c4700');
  shade.addColorStop(.77,'#001c4700');
  shade.addColorStop(1,'#001c47bd');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,W,H);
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
