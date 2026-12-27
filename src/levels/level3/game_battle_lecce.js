// src/levels/level3/game_battle_lecce.js
// =====================================================
// Couche "battle" autonome — NIVEAU 3 : Lecce
// Boss : la Sputacchina (l’insecte vecteur de la Xylella)
// =====================================================

import { withBase } from '../../paths';
import {
  setupBattleInputs,
  setBattleCallbacks as setCallbacksRaw,
  setBattleAmmo as setAmmoRaw,
  startBattle as startBattleRaw,
  tickBattle,
  renderBattle,
  isBattleActive as isActiveRaw
} from '../../battle.js';

const BTL_BG_SRC = withBase('assets/battle_bg_lecce.webp'); // 🖼 fond baroque doré de Lecce

// ---------------------------
// Config assets (sprites)
// ---------------------------
const SPRITES_SRC = {
  bird:         withBase('assets/aracne .PNG'),
  spider:       withBase('assets/tarantula .PNG'),
  sputacchina:  withBase('assets/guardian-3.webp'),
  dust:         withBase('assets/xylella_spores.PNG'),
  caffe:        withBase('assets/caffeleccese .PNG'),
  rustico:      withBase('assets/rustico.PNG'),
  pasticciotto: withBase('assets/bonus-pasticciotto.PNG')
};

const BTL_VIRTUAL = { W: 800, H: 450 };

// ---------------------------
// État interne
// ---------------------------
let _canvas = null;
let _ctx = null;
let _raf = 0;
let _generation = 0;
let _lastTS = 0;
let _bottomExtra = 16;
let _sprites = null;
let _onWin = null;
let _onLose = null;

function _pickDPR(){ return Math.max(1, Math.min(1.5, window.devicePixelRatio || 1)); }

// --- Helpers safe-area
function getSafeInset(pxName) {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(pxName).trim();
    const n = parseFloat(v || '0');
    return Number.isFinite(n) ? n : 0;
  } catch { return 0; }
}

// ---------------------------
// Viewport
// ---------------------------
export function computeBattleViewportBottom(W, H, { sideExtra = 0, bottomExtra = 0 } = {}) {
  const safeBottom = getSafeInset('--safe-bottom');
  const safeLeft   = getSafeInset('--safe-left');
  const safeRight  = getSafeInset('--safe-right');

  const targetAR = BTL_VIRTUAL.W / BTL_VIRTUAL.H;
  const availW = Math.max(1, W - safeLeft - safeRight - sideExtra * 2);
  const availH = Math.max(1, H - safeBottom - bottomExtra);

  let dw = availW;
  let dh = Math.round(dw / targetAR);
  if (dh > availH) { dh = availH; dw = Math.round(availH * targetAR); }

  const ox = Math.floor((W - dw) / 2);
  const oy = Math.floor(H - safeBottom - bottomExtra - dh);
  return { ox, oy, dw, dh };
}

let viewport = null;
function _sizeCanvas() {
  if (!_canvas) return;
  const cssW = Math.max(1, Math.round(window.visualViewport?.width || window.innerWidth));
  const cssH = Math.max(1, Math.round(window.visualViewport?.height || window.innerHeight));
  viewport = { ox:0, oy:0, dw:cssW, dh:cssH };
  _canvas.style.width = cssW+'px';
  _canvas.style.height = cssH+'px';
  const dpr  = _pickDPR();

  const pxW = Math.max(1, Math.floor(cssW * dpr));
  const pxH = Math.max(1, Math.floor(cssH * dpr));

  if (_canvas.width  !== pxW) _canvas.width  = pxW;
  if (_canvas.height !== pxH) _canvas.height = pxH;

  _ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
let resizeFrame=0;
function _onResize(){
  if(resizeFrame)return;
  // orientationchange, resize and visualViewport may share the same frame.
  resizeFrame=requestAnimationFrame(()=>{
    resizeFrame=0;
    _lastTS=0;
    _sizeCanvas();
    if(window.scrollX||window.scrollY)window.scrollTo(0,0);
  });
}

// ---------------------------
// Chargement des sprites
// ---------------------------
function _loadSprites() {
  return new Promise((resolve) => {
    const birdImg         = new Image();
    const spiderImg       = new Image();
    const sputImg         = new Image();
    const dustImg         = new Image();
    const caffeImg        = new Image();
    const rusticoImg      = new Image();
    const pasticciottoImg = new Image();
    const bgImg           = new Image();

    let left = 8;
    const done = () => {
      if(--left===0) resolve({
        birdImg, spiderImg, sputImg, dustImg, bgImg,
        caffeImg, rusticoImg, pasticciottoImg
      });
    };

    birdImg.onload = done;         birdImg.onerror = done;         birdImg.src = SPRITES_SRC.bird;
    spiderImg.onload = done;       spiderImg.onerror = done;       spiderImg.src = SPRITES_SRC.spider;
    sputImg.onload = done;         sputImg.onerror = done;         sputImg.src = SPRITES_SRC.sputacchina;
    dustImg.onload = done;         dustImg.onerror = done;         dustImg.src = SPRITES_SRC.dust;
    caffeImg.onload = done;        caffeImg.onerror = done;        caffeImg.src = SPRITES_SRC.caffe;
    rusticoImg.onload = done;      rusticoImg.onerror = done;      rusticoImg.src = SPRITES_SRC.rustico;
    pasticciottoImg.onload = done; pasticciottoImg.onerror = done; pasticciottoImg.src = SPRITES_SRC.pasticciotto;
    bgImg.onload = done;
    const webp = BTL_BG_SRC.replace(/\.png$/i, '.webp');
    bgImg.onerror = () => {
      if (bgImg.src !== BTL_BG_SRC) {
        bgImg.onerror = done;
        bgImg.src = BTL_BG_SRC;
      } else done();
    };
    bgImg.src = webp;
  });
}

// ---------------------------
// Boucle & rendu
// ---------------------------
function _loop(ts) {
  _raf = requestAnimationFrame(_loop);
  if (document.hidden || document.body.classList.contains('game-paused')) {
    _lastTS=0;
    return;
  }
  // Use the display timestamp. Split a late frame into bounded simulation
  // steps, then paint just once. Never catch up a hidden tab or a rotation.
  const dt = _lastTS ? Math.min(.05,Math.max(0,(ts-_lastTS)/1000)) : 0;
  _lastTS = ts;
  const steps=Math.ceil(dt*60-1e-6);
  for(let i=0;i<steps;i++)tickBattle(dt/steps, _ctx);

  if (_canvas && _ctx && viewport) renderBattle(_ctx, viewport, _sprites);
}

// ------------------------------------------------------------------
// Plein-écran
// ------------------------------------------------------------------
function _enterCanvasFullscreen() {
  if (!_canvas) return;
  _canvas.__prevStyle = _canvas.getAttribute('style') || '';
  _canvas.style.position = 'fixed';
  _canvas.style.left = '0';
  _canvas.style.top = '0';
  _canvas.style.right = '0';
  _canvas.style.bottom = '0';
  _canvas.style.margin = '0';
  _canvas.style.zIndex = '10002';
}

function _exitCanvasFullscreen() {
  if (!_canvas) return;
  if (_canvas.__prevStyle != null) {
    _canvas.setAttribute('style', _canvas.__prevStyle);
    delete _canvas.__prevStyle;
  } else {
    _canvas.removeAttribute('style');
  }
}

// ---------------------------
// API publique
// ---------------------------
export async function startBattleFlow(
  ammo,
  { onWin = ()=>{}, onLose = ()=>{}, bottomExtra = 0 } = {}
){
  const generation = ++_generation;
  _canvas = document.getElementById('c');
  if (!_canvas) { alert("Canvas #c introuvable pour la battle."); return; }
  _ctx = _canvas.getContext('2d', { alpha:true });

  try { document.body.classList.add('mode-battle'); } catch {}
  _enterCanvasFullscreen();

  _bottomExtra = bottomExtra;
  _lastTS = 0;

  setupBattleInputs();

  _onWin  = onWin;
  _onLose = onLose;
  setCallbacksRaw({
    onWin: () => {
      stopBattleFlow();
      try { document.body.classList.remove('mode-battle'); } catch {}
      _onWin && _onWin();
    },
    onLose: () => {
      stopBattleFlow();
      try { document.body.classList.remove('mode-battle'); } catch {}
      _onLose && _onLose();
    }
  });

  setAmmoRaw(ammo || {});
  _sprites = await _loadSprites();
  if (generation !== _generation) return;

  _sizeCanvas();
  window.addEventListener('resize', _onResize, { passive:true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', _onResize, { passive:true });
  }
  window.addEventListener('orientationchange', _onResize, { passive:true });

  // ✅ Boss Lecce = Sputacchina
  startBattleRaw('sputacchina');

  cancelAnimationFrame(_raf);
  _raf = requestAnimationFrame(_loop);
}

export function stopBattleFlow() {
  cancelAnimationFrame(resizeFrame);
  resizeFrame=0;
  ++_generation;
  window.removeEventListener('orientationchange', _onResize);
  cancelAnimationFrame(_raf); _raf = 0;
  _lastTS = 0;
  if (window.visualViewport) {
    try { window.visualViewport.removeEventListener('resize', _onResize); } catch {}
  }
  try { window.removeEventListener('resize', _onResize); } catch {}
  _exitCanvasFullscreen();
}

export function isBattleActive() { return isActiveRaw(); }

// --------------------------------------------------------------
// Compat wrapper pour le code appelant du Niveau 3
// --------------------------------------------------------------
export function startBattleL3(_bossKeyIgnored, { onWin, onLose, ammo, bottomExtra } = {}){
  return startBattleFlow(ammo, { onWin, onLose, bottomExtra });
}
