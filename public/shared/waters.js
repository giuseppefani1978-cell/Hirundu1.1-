// One renderer for the three hunt types. Coordinates, targets and collision
// boxes always belong to the level. All cached surfaces are viewport-sized.
(() => {
  const base = document.currentScript.src;
  const load = name => {
    const img = new Image();
    img.decoding = 'async';
    img.src = new URL('../assets/' + name + '.webp', base).href;
    return img;
  };
  const crew = load('tide-crew');
  const sea = load('ionian-sea');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let reduced;
  function refresh() {
    try {
      reduced = localStorage.getItem('hirundu_action_effects_v1') === 'off' ||
        localStorage.getItem('hirundu_reduce_motion_v1') === 'on';
    } catch { reduced = false; }
  }
  refresh();
  document.addEventListener('change',()=>queueMicrotask(refresh));
  const animate = () => !reduced && !media.matches && document.documentElement.dataset.reduceMotion !== 'on';
  const surface = (w,h) => {
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(w));
    c.height=Math.max(1,Math.round(h));
    return c;
  };
  function sprite(c,i,x,y,s,r=0) {
    if (!crew.naturalWidth) return false;
    const a=crew.naturalWidth/3;
    c.save();
    c.translate(x,y);
    c.rotate(r);
    c.drawImage(crew,i%3*a,Math.floor(i/3)*a,a,a,-s/2,-s/2,s,s);
    c.restore();
    return true;
  }
  function backdrop(c,map,x,y,w,h,W,H,dpr) {
    c.fillStyle='#004679';
    c.fillRect(0,0,W,H);
    if(sea.complete&&sea.naturalWidth) {
      const size=Math.max(W,H);
      c.drawImage(sea,(W-size)/2,0,size,size);
    }
    // A soft matte follows the real shoreline. In particular keep the tip
    // of Leuca and the two shallow reefs close to the right edge intact.
    const picture=surface(w*dpr,h*dpr), a=picture.getContext('2d');
    a.drawImage(map,0,0,picture.width,picture.height);
    a.scale(picture.width/220,picture.height/330);
    a.globalCompositeOperation='destination-in';
    const banks=[[0,0,220,0,.033],[0,0,0,330,.027]];
    for (const [x0,y0,x1,y1,f] of banks) {
      const g=a.createLinearGradient(x0,y0,x1,y1);
      g.addColorStop(0,'transparent');g.addColorStop(f,'black');
      g.addColorStop(1-f,'black');g.addColorStop(1,'transparent');
      a.fillStyle=g;a.fillRect(0,0,220,330);
    }
    a.beginPath();
    for (const [u,v] of [[53,5],[109,7],[139,16],[186,53],[211,130],[218,176],[204,210],[195,276],[187,323],[169,323],[119,291],[77,264],[26,218],[46,160],[3,100],[3,51]]) a.lineTo(u,v);
    a.closePath();
    a.fillStyle='black';a.shadowColor='black';a.shadowBlur=picture.width*.045;
    a.fill();
    c.drawImage(picture,x,y,w,h);
    picture.width=picture.height=1;
    const g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#001d4855');g.addColorStop(.21,'#001d4800');
    g.addColorStop(.81,'#001d4800');g.addColorStop(1,'#001d4844');
    c.fillStyle=g;c.fillRect(0,0,W,H);
  }
  function wake(c,x,y,size,clock) {
    c.strokeStyle='#c2fbff';c.lineWidth=size*.031;
    for(let i=0;i<3;i++){
      const p=(clock*1.1+i/3)%1;
      c.globalAlpha=.77*(1-p);
      c.beginPath();c.ellipse(x-p*size*.48,y,size*(.24+p*.46),size*(.07+p*.095),0,.22,5.96);c.stroke();
    }
    c.globalAlpha=1;
  }
  function glitter(c,x,y,s,t) {
    const light=Math.max(0,Math.sin(t*2.7));
    if(light<.24)return;
    const a=s*light;
    c.globalAlpha=light*.8;
    c.fillStyle='#daffff';
    c.beginPath();c.moveTo(x-a,y);c.lineTo(x-.16*a,y-.13*a);
    c.lineTo(x,y-a*.69);c.lineTo(x+.16*a,y-.13*a);
    c.lineTo(x+a,y);c.lineTo(x+.15*a,y+.12*a);c.lineTo(x,y+a*.69);
    c.lineTo(x-.15*a,y+.12*a);c.closePath();c.fill();
    c.globalAlpha=1;
  }
  function islandLife(c,x,y,w,h,W,H,t) {
    const live=animate();
    if(!live)t=0;
    c.save();
    const s=Math.min(W*.115,w*.158), bx=x+w*(.87+.035*Math.sin(t*.43)),by=y+h*(.081+.007*Math.sin(t*1.6));
    if(live)wake(c,bx,by+s*.36,s,t);
    sprite(c,4,bx,by,s,.065*Math.sin(t*1.8));
    if(live) {
      const phase=t%6.4, u=Math.min(1,phase/1.76);
      const dx=x+w*(.047+u*.205), dy=y+h*.81;
      if(u<1) {
        const a=Math.sin(u*Math.PI);
        wake(c,dx,dy,s*.65,t);
        c.globalAlpha=Math.min(.94,4*a);
        sprite(c,5,dx,dy-s*.72*a,s*.8,1.9*u-.48);
        c.globalAlpha=1;
      }
      for(let i=0;i<34;i++){
        const right=i%2, v=((i*.61803)%1);
        // Keep the glints over water even on short screens.
        const margin=right ? Math.max(0,W-x-w) : x;
        const slack=right ? Math.max(0,.27-v*.61,(v-.62)*.39) : Math.max(0,(v-.27)*.62,.17-v*.94);
        const distance=(margin+w*slack)*(.12+.7*(i*.719%1));
        if(distance<6)continue;
        glitter(c,(right?W-distance:distance)+Math.sin(t+i)*2,v*H,s*.126,t*.69+i*12.23);
      }
    }
    c.restore();
  }
  let mapLayer;
  function rebound(c,map,m,W,H,scale,ox,oy,time) {
    const dpr=c.canvas.width/(W*scale+ox*2), k=scale*dpr;
    const vw=c.canvas.width/k,vh=c.canvas.height/k;
    const x=m.x+ox/scale,y=m.y+oy/scale;
    const key=[c.canvas.width,c.canvas.height,sea.complete&&sea.naturalWidth,map.complete,m.w,m.h].join('/');
    if(!mapLayer||mapLayer.key!==key||mapLayer.map!==map){
      const layer=surface(c.canvas.width,c.canvas.height);
      const g=layer.getContext('2d',{alpha:false});
      g.scale(k,k);backdrop(g,map,x,y,m.w,m.h,vw,vh,k);
      mapLayer={key,map,layer};
    }
    c.save();c.translate(-ox/scale,-oy/scale);
    c.drawImage(mapLayer.layer,0,0,vw,vh);
    islandLife(c,x,y,m.w,m.h,vw,vh,time);
    c.restore();
  }
  // Seamless wrap for the scrolling coasts. Blend only the waterline
  // between passes, leaving all elements and the scroll speed untouched.
  let reel;
  function coast(c,bg,W,H,offset) {
    if(!bg.complete)return;
    const dpr=c.canvas.width/W, k=Math.max(W/bg.naturalWidth,H*1.18/bg.naturalHeight);
    const dw=bg.naturalWidth*k,dh=bg.naturalHeight*k,blend=dh*.115;
    if(!reel||reel.img!==bg||reel.w!==c.canvas.width||reel.h!==c.canvas.height){
      const layer=surface(c.canvas.width,dh*dpr);
      const g=layer.getContext('2d');
      g.scale(dpr,dpr);g.drawImage(bg,(W-dw)/2,0,dw,dh);
      const fade=g.createLinearGradient(0,0,0,blend);
      fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
      g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,W,dh+1);
      reel={img:bg,layer,w:c.canvas.width,h:c.canvas.height};
    }
    const length=dh-blend,top=(offset%length)-blend;
    c.drawImage(reel.layer,0,top-length,W,dh);
    if(top<H)c.drawImage(reel.layer,0,top,W,dh);
  }
  let pad,overPad;
  function flight(c,s,W,H) {
    pad ||= document.getElementById('microPad');
    const over=s.x<W*.47&&s.y>H-184;
    if(pad&&over!==overPad){pad.classList.toggle('is-over-bird',over);overPad=over;}
    if(!animate())return;
    c.save();
    const t=s.clock;
    for(let i=0;i<12;i++){
      glitter(c,W*(.55+(i*.3341% .41)),(i*117.6+s.offset*.89)%H,4+i%4,t+i);
    }
    // A short slipstream in the opposite direction of the actual velocity.
    const speed=Math.hypot(s.vx,s.vy);
    if(speed>20) {
      const angle=Math.atan2(s.vy,s.vx);
      c.translate(s.x,s.y);c.rotate(angle);
      c.strokeStyle='#f9ffff';c.lineWidth=2;c.lineCap='round';
      for(let i=-1;i<2;i++){
        c.globalAlpha=Math.min(.76,speed/310);
        const a=16+((t*42+i*4+10)%10);
        c.beginPath();c.moveTo(-a,i*9);c.lineTo(-a-speed*(i?.085:.15),i*10);c.stroke();
      }
    }
    c.restore();
  }
  const types={trash:0,bottle:1,can:2,carton:3};
  let passed=new WeakSet(),run=0,lastTime=-1,flash=0;
  function reset(){
    passed=new WeakSet();run=0;lastTime=-1;flash=0;
  }
  function waste(c,o,s) {
    const t=s.clock;
    if(t<lastTime)reset();
    lastTime=t;
    const live=animate(),a=live?Math.sin(2.5*t+o.seed):0;
    c.save();
    const size=o.size*.82;
    c.translate(o.x,o.y);
    c.fillStyle='#00244050';c.beginPath();c.ellipse(2,size*.31,size*.32,size*.105,0,0,Math.PI*2);c.fill();
    if(o.hit)c.globalAlpha=.52;
    if(!sprite(c,types[o.kind],0,0,size,a*.16)){
      c.fillStyle='#e94533';c.beginPath();c.arc(0,0,o.w/2,0,2*Math.PI);c.fill();
      c.fillStyle='#fff';c.font='bold 24px system-ui';c.textAlign='center';c.fillText('!',0,9);
    }
    c.restore();
    // Count each cleared hazard once, after it has fully passed the player.
    // The streak is visual only, never inventory, energy or score.
    if(!passed.has(o) && (o.hit||o.y>s.y+o.h/2+11)){
      passed.add(o);
      if(o.hit){run=0;flash=0;}
      else if(++run>=2)flash=t+1.05;
    }
  }
  function streak(c,s) {
    const left=flash-s.clock;
    if(!animate()||left<=0||left>1.05||run<2)return;
    c.save();c.translate(s.x,s.y-38-16*(1-left));
    c.globalAlpha=Math.min(1,left*3);
    c.lineWidth=4;c.strokeStyle='#053668';c.fillStyle='#ffeb73';
    c.font='900 17px system-ui';c.textAlign='center';c.lineJoin='round';
    c.strokeText('✦ ×'+run,0,0);c.fillText('✦ ×'+run,0,0);c.restore();
  }
  const tiles=[];
  function wall(c,b) {
    const variant=Math.round(b.x/75)%3;
    if(!tiles[variant]){
      const tile=surface(150,60), g=tile.getContext('2d');
      g.scale(2,2);
      const stone=g.createLinearGradient(0,1,0,29);
      for(const [p,color] of [[0,'#fff5b5'],[.18,'#ffdc7f'],[.65,'#efaa52'],[1,'#b76731']])stone.addColorStop(p,color);
      g.beginPath();g.roundRect(1,1,73,28,6);
      g.fillStyle=stone;g.fill();g.strokeStyle='#884623';g.lineWidth=2;g.stroke();
      g.lineCap='round';g.beginPath();g.moveTo(7,5);g.lineTo(65,5);g.strokeStyle='#fff5b8';g.stroke();
      g.fillStyle='#be642a7d';
      for(let j=0;j<7;j++){
        const x=6+(j*23+variant*13)%60,y=11+(j*13+variant*4)%12;
        g.beginPath();g.ellipse(x,y,1+j%2,1.3,0,0,7);g.fill();
      }
      g.translate(21+variant*15,0);g.beginPath();g.moveTo(5,1);g.lineTo(0,11);g.lineTo(6,14);g.lineTo(2,21);
      g.strokeStyle='#ad5c2c';g.stroke();
      tiles[variant]=tile;
    }
    c.drawImage(tiles[variant],b.x,b.y,b.w,b.h);
  }
  window.HirunduWaters={reset,wall,backdrop,islandLife,rebound,coast,flight,waste,streak,sea};
})();
