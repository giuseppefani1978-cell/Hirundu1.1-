import { effectsOn, paintWings, refreshEffects, wingPose } from './flightArt.js';
// Own every timer, animation and event listener of one mounted hunt.
export function createLevelSession() {
  let active = true;
  const frames = new Map();
  const timers = new Set();
  const removers = [];
  return {
    get active() { return active; },
    frame(callback) {
      if (!active || frames.has(callback)) return frames.get(callback);
      const id = window.requestAnimationFrame((ts) => {
        frames.delete(callback);
        if (active) callback(ts);
      });
      frames.set(callback, id);
      return id;
    },
    timeout(callback, delay) {
      if (!active) return 0;
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (active) callback();
      }, delay);
      timers.add(id);
      return id;
    },
    listen(target, event, handler, options) {
      if (!target || !active) return;
      target.addEventListener(event, handler, options);
      removers.push(() => target.removeEventListener(event, handler, options));
    },
    dispose() {
      active = false;
      frames.forEach((id) => window.cancelAnimationFrame(id));
      timers.forEach((id) => window.clearTimeout(id));
      removers.forEach((remove) => remove());
      frames.clear(); timers.clear(); removers.length = 0;
    },
  };
}

// Input is sampled by the game's single frame loop, with speed per second.
// V9.5: acceleration/deceleration replaces the old on/off movement.
export function setupHuntControls(player, getSpeed, canMove, session) {
  const held = new Map();
  session.listen(document, 'change', refreshEffects);
  session.listen(window, 'hirundu:comfort', refreshEffects);
  session.listen(window, 'hirundu:pause', refreshEffects);
  // Keep the same four buttons. A continuous thumb slide can steer between them.
  let centre;
  const pad = document.querySelector?.('#touch .dpad');
  if (pad) session.listen(window, 'pointermove', (e) => {
    if (!centre || !held.has(e.pointerId)) return;
    const dx=e.clientX-centre.x, dy=e.clientY-centre.y;
    const r=Math.hypot(dx,dy);
    if (r > centre.radius*1.8 || r<10) {
      held.set(e.pointerId,[0,0]);
      return;
    }
    const a=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4;
    held.set(e.pointerId,[Math.round(Math.cos(a)),Math.round(Math.sin(a))]);
  }, {passive:true});
  const keys = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
  let vx = 0;
  let vy = 0;
  let nextChirpAt = 0;

  const zeroMotion = () => {
    vx = 0;
    vy = 0;
    player._motionX = 0;
    player._motionY = 0;
    player._motionSpeed = 0;
  };
  const releaseHeld = (id) => {
    held.delete(id);
    if (held.size === 0) zeroMotion();
  };
  const releaseAllPointers = () => {
    for (const id of [...held.keys()]) {
      if (typeof id === 'number') held.delete(id);
    }
    if (held.size === 0) zeroMotion();
  };

  document.querySelectorAll('.btn[data-dx]').forEach((el) => {
    el.style.touchAction = 'none';
    session.listen(el, 'pointerdown', (event) => {
      if (!canMove()) return;
      event.preventDefault();
      // Do not rely on pointer capture on iOS Safari: global release listeners below
      // are deliberately the source of truth so a missed button-level pointerup
      // can never leave one direction latched.
      if (pad) {
        const box=pad.getBoundingClientRect();
        centre={x:box.left+box.width/2,y:box.top+box.height/2,radius:box.width/2};
      }
      held.set(event.pointerId, [Number(el.dataset.dx), Number(el.dataset.dy)]);
    }, { passive: false });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      session.listen(el, event, (e) => releaseHeld(e.pointerId), { passive: false });
    }
  });

  // iOS/Safari can occasionally end a touch outside the original button. Release
  // from the window as well, and keep touchend/touchcancel as a final fallback.
  session.listen(window, 'pointerup', (e) => releaseHeld(e.pointerId), true);
  session.listen(window, 'pointercancel', (e) => releaseHeld(e.pointerId), true);
  session.listen(window, 'touchend', releaseAllPointers, { passive: true, capture: true });
  session.listen(window, 'touchcancel', releaseAllPointers, { passive: true, capture: true });

  session.listen(window, 'keydown', (e) => {
    if (!keys[e.key] || !canMove() || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)) return;
    e.preventDefault();
    held.set(e.key, keys[e.key]);
  });
  session.listen(window, 'keyup', (e) => releaseHeld(e.key));
  const stopMotion = () => {
    held.clear();
    zeroMotion();
  };
  session.listen(window, 'blur', stopMotion);
  session.listen(document, 'visibilitychange', () => { if (document.hidden) stopMotion(); });

  return (rawDt) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDt || 0.016));
    if (!canMove() || document.hidden) held.clear();

    let dx = 0;
    let dy = 0;
    held.forEach(([x,y]) => { dx += x; dy += y; });
    const length = Math.hypot(dx,dy);
    const targetX = length ? dx / length : 0;
    const targetY = length ? dy / length : 0;

    // Responsive on press, softer on release: still arcade-like but no hard step.
    const turning = length && (vx*targetX + vy*targetY < 0 || Math.abs(vx*targetY - vy*targetX) > .3);
    const response = turning ? 23 : length ? 12 : 8;
    const decay = Math.exp(-response * dt);
    const oldVx = vx;
    const oldVy = vy;
    // Exact integral of first-order acceleration: same travelled distance at 60 or 120 Hz.
    const moveX = targetX * dt + (oldVx - targetX) * (1 - decay) / response;
    const moveY = targetY * dt + (oldVy - targetY) * (1 - decay) / response;
    vx = targetX + (oldVx - targetX) * decay;
    vy = targetY + (oldVy - targetY) * decay;
    if (!length && Math.abs(vx) < 0.015) vx = 0;
    if (!length && Math.abs(vy) < 0.015) vy = 0;

    const speedPerSecond = (getSpeed ? getSpeed() : 0) * 60;
    player.x = Math.max(0, Math.min(1, player.x + moveX * speedPerSecond));
    player.y = Math.max(0, Math.min(1, player.y + moveY * speedPerSecond));
    player._motionX = vx;
    player._motionY = vy;
    player._motionSpeed = Math.min(1, Math.hypot(vx, vy));

    const now = performance.now();
    if (length && player._motionSpeed > 0.45 && now >= nextChirpAt) {
      try { window.__HIRUNDU_CHIRP?.('soft'); } catch {}
      nextChirpAt = now + 1700 + Math.random() * 2200;
    }
  };
}

// Phase is integrated across speed changes so that turning never skips wing poses.
export function drawAnimatedBird(ctx, image, x, y, size, player, now = performance.now(), shakeX = 0, shakeY = 0) {
  const mx=player._motionX||0, my=player._motionY||0;
  const motion=player._motionSpeed||0;
  const dt=Math.max(0, Math.min(60, now-(player._wingTick??now)));
  player._wingTick=now;
  player._wingTime=((player._wingTime||0) + dt*(2.45+motion*1.65))%1000;
  if (Math.abs(mx)>.08) player._wingFacing=Math.sign(mx);
  const fx=effectsOn();
  const facing=player._wingFacing||1;
  const bob=fx?Math.sin(now*.012)*1.6:0;
  ctx.save();
  ctx.translate(x+shakeX,y+shakeY+bob);
  ctx.scale(facing,1);
  if (fx) ctx.rotate(my*.21);
  if (fx && motion>.42) {
    ctx.strokeStyle='#e3ffff';
    ctx.lineWidth=1.6;
    ctx.lineCap='round';
    for(let i=0;i<3;i++){
      const u=(now/420+i/3)%1;
      const tx=-size*.32-u*size*.48,ty=6+Math.sin(i*3.8)*7-my*u*13;
      ctx.globalAlpha=(1-u)*motion*.68;
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-8,ty-my*3);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  if (image?.naturalWidth) paintWings(ctx,image,size,size,wingPose(player._wingTime,1));
  else {ctx.fillStyle='#ffcb26';ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();}
  ctx.restore();
}
