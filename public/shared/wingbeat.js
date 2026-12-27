/* Canvas renderers for the standalone flight and rebound documents.
   They consume the current game time and leave the original physics loop alone. */
(() => {
  const atlas = new Image();
  atlas.decoding='async';
  atlas.src = new URL('../assets/wingbeat.webp',document.currentScript.src).href;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const rebound=document.body.classList.contains('hirundu-arkanoid');
  const poses=[0,1,2,3,3,2,1,0];
  let animate=true;
  function refresh(){
    try {
      animate=localStorage.getItem('hirundu_action_effects_v1')!=='off' &&
        localStorage.getItem('hirundu_reduce_motion_v1')!=='on';
    } catch {}
  }
  refresh();
  document.addEventListener('change',()=>queueMicrotask(refresh));
  function wings(row,x,y,size,clock,angle,mirror) {
    if (!animate || reduced.matches || !atlas.naturalWidth) return false;
    const cell=atlas.naturalWidth/4;
    const column=poses[Math.floor(clock*(row?25:29))%8];
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    if (mirror) ctx.scale(-1,1);
    ctx.drawImage(atlas,cell*column,row*cell,cell,cell,-size*.55,-size*.54,size*1.1,size*1.1);
    ctx.restore();
    return true;
  }
  window.HirunduWings = wings;
  const originalSprite=window.sprite;
  if (typeof originalSprite==='function') {
    window.sprite=function(name,x,y,size,angle=0){
      if (name==='crow' || name==='bird') {
        const clock=rebound ? state.elapsed : S.clock;
        if (wings(name==='crow'?1:0,x,y,size,clock,angle,rebound && name==='crow')) return;
      }
      originalSprite(name,x,y,size,angle);
    };
  }
  const originalFlight=window.drawFlyingBird;
  if (rebound && typeof originalFlight==='function') {
    window.drawFlyingBird=function(x,y,size,velocity=0,active=false){
      const tilt=active?Math.atan2(state.ball.vy,Math.abs(velocity))*.19:0;
      if (!wings(0,x,y,size,state.elapsed,velocity<0?-tilt:tilt,velocity<0))
        originalFlight(x,y,size,velocity,active);
    };
  }
})();
