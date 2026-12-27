import { withBase } from '../utils/basePath.js';

let sheet;
const poses = [0,1,2,3,3,2,1,0];
const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)');
let enabled = true;
export function refreshEffects(){
  try { enabled = localStorage.getItem('hirundu_action_effects_v1') !== 'off'; } catch {}
}
export function effectsOn(){
  return enabled && !reduce?.matches && document.documentElement.dataset.reduceMotion !== 'on';
}
export function loadWings() {
  refreshEffects();
  if (sheet || typeof Image === 'undefined') return;
  sheet = new Image();
  sheet.decoding = 'async';
  sheet.src = withBase('assets/wingbeat.webp');
}
export function wingPose(now, rate, offset=0){
  return poses[Math.floor((now * rate / 1000 + offset) * poses.length) % poses.length];
}

// Draw the bird around its body centre. The crow faces left in the original art.
export function paintWings(ctx, fallback, w, h, pose, row=0) {
  if (sheet?.naturalWidth && effectsOn()) {
    const cell = sheet.naturalWidth/4;
    ctx.drawImage(sheet,pose*cell,row*cell,cell,cell,-w*.56,-h*.54,w*1.12,h*1.12);
  } else if (fallback?.naturalWidth) {
    ctx.drawImage(fallback,-w/2,-h/2,w,h);
  }
}
export function paintCrow(ctx, image, x, y, size, enemy, now) {
  const phase = enemy.wingOffset ??= (enemy.x*5 + enemy.y*3)%1;
  const speed = enemy.state === 'flee' ? 5.2 : 3.25;
  ctx.translate(x, y + (effectsOn() ? 1.5*Math.sin(now*.012+phase*6) : 0));
  const direction = enemy.vx > 0 ? 1 : -1;
  ctx.rotate(direction * Math.atan2(enemy.vy, Math.abs(enemy.vx))*.32);
  ctx.scale(-direction,1);
  paintWings(ctx,image,size,size,wingPose(now,speed,phase),1);
}
