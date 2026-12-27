// src/game_battle.js
// Couche "battle" autonome : inputs, callbacks, tick+render, viewport bas-centré
import { withBase } from './paths';
import {
  setupBattleInputs,
  setBattleCallbacks as setCallbacksRaw,
  setBattleAmmo as setAmmoRaw,
  startBattle as startBattleRaw,
  tickBattle,
  renderBattle,
  isBattleActive as isActiveRaw
} from './battle.js';

const BTL_BG_SRC = withBase('assets/battle_bg_salento.webp');

// ---------------------------
// Config assets (sprites)
// ---------------------------
// NB: on duplique ici les chemins pour rendre game_battle.js autonome.
// Si tu veux garder le cache-busting, tu peux ajouter ?v=... à la fin.
const SPRITES_SRC = {
  bird:         withBase('assets/aracne .PNG'),      // (oui, il y a un espace dans le nom)
  spider:       withBase('assets/tarantula .PNG'),
  crow:         withBase('assets/crow.PNG'),
  jelly:        withBase('assets/guardian-1.webp'),
  caffe:        withBase('assets/caffeleccese .PNG'),
  rustico:      withBase('assets/rustico.PNG'),
  pasticciotto: withBase('assets/bonus-pasticciotto.PNG')
};

// --- Taille logique (aspect) utilisée par battle.js (16:9 conseillé)
const BTL_VIRTUAL = { W: 800, H: 450 };

// ---------------------------
// État interne (privé)
// ---------------------------
let _canvas = null;
let _ctx = null;
let _raf = 0;
let _generation = 0;
let _lastTS = 0;
let _bottomExtra = 16;
let _sprites = null;
const _spriteCache = new Map();
let _onWin = null;
let _onLose = null;

function _pickDPR(){ return Math.max(1, Math.min(1.5, window.devicePixelRatio || 1)); }

// --- Helpers safe-area lus depuis :root (si présents)
function getSafeInset(pxName) {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(pxName).trim();
    const n = parseFloat(v || '0');
    return Number.isFinite(n) ? n : 0;
  } catch { return 0; }
}

// Viewport bas-centré : remplit au max sans déformer, collé au bas de l’écran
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
  // Mesurer la taille réelle affichée (après CSS .mode-battle / fixed / 100dvh)
  const cssW = Math.max(1, Math.round(window.visualViewport?.width || window.innerWidth));
  const cssH = Math.max(1, Math.round(window.visualViewport?.height || window.innerHeight));
  viewport = { ox:0, oy:0, dw:cssW, dh:cssH };
  _canvas.style.width = cssW+'px';
  _canvas.style.height = cssH+'px';
  const dpr  = _pickDPR(); // (1..2) chez toi

  // Backing store = CSS * DPR (pour un rendu net)
  const pxW = Math.max(1, Math.floor(cssW * dpr));
  const pxH = Math.max(1, Math.floor(cssH * dpr));

  if (_canvas.width  !== pxW) _canvas.width  = pxW;
  if (_canvas.height !== pxH) _canvas.height = pxH;

  // Le CSS (fixed/inset:0) contrôle déjà la taille visible, on ne touche pas style.width/height ici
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

function _loadSprites({ bossSprite, backdrop } = {}) {
  const bossSrc = bossSprite || SPRITES_SRC.jelly;
  const backdropSrc = backdrop || BTL_BG_SRC;
  const webpBackdrop = /\.png$/i.test(backdropSrc) ? backdropSrc.replace(/\.png$/i, '.webp') : backdropSrc;
  const cacheKey = `${bossSrc}|${webpBackdrop}`;
  if (_spriteCache.has(cacheKey)) return _spriteCache.get(cacheKey);

  const pending = new Promise((resolve) => {
    const birdImg         = new Image();
    const spiderImg       = new Image();
    const crowImg         = new Image();
    const jellyImg        = new Image();
    const caffeImg        = new Image();
    const rusticoImg      = new Image();
    const pasticciottoImg = new Image();
    const bgImg           = new Image();

    let left = 8;
    const done = () => {
      if(--left===0) resolve({
        birdImg, spiderImg, crowImg, jellyImg, bgImg,
        caffeImg, rusticoImg, pasticciottoImg
      });
    };

    birdImg.onload = done;         birdImg.onerror = done;         birdImg.src = SPRITES_SRC.bird;
    spiderImg.onload = done;       spiderImg.onerror = done;       spiderImg.src = SPRITES_SRC.spider;
    crowImg.onload = done;         crowImg.onerror = done;         crowImg.src = SPRITES_SRC.crow;
    jellyImg.onload = done;        jellyImg.onerror = done;        jellyImg.src = bossSrc;
    caffeImg.onload = done;        caffeImg.onerror = done;        caffeImg.src = SPRITES_SRC.caffe;
    rusticoImg.onload = done;      rusticoImg.onerror = done;      rusticoImg.src = SPRITES_SRC.rustico;
    pasticciottoImg.onload = done; pasticciottoImg.onerror = done; pasticciottoImg.src = SPRITES_SRC.pasticciotto;
    bgImg.onload = done;
    bgImg.onerror = () => {
      if (bgImg.src !== backdropSrc) {
        bgImg.onerror = done;
        bgImg.src = backdropSrc;
      } else done();
    };
    bgImg.src = webpBackdrop;
  });
  _spriteCache.set(cacheKey, pending);
  return pending;
}

export function preloadBattleAssets(options = {}) {
  return _loadSprites(options);
}

// ---------------------------
// Boucle & rendu battle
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

  // viewport bas-centré, collé au bas de l’écran
  if (_canvas && _ctx && viewport) renderBattle(_ctx, viewport, _sprites);
}

// ------------------------------------------------------------------
// Helpers plein-écran du canvas (ajoutés pour corriger le cadrage)
// ------------------------------------------------------------------
function _enterCanvasFullscreen() {
  if (!_canvas) return;
  // on sauvegarde le style pour pouvoir le restaurer ensuite
  _canvas.__prevStyle = _canvas.getAttribute('style') || '';
  _canvas.style.position = 'fixed';
  _canvas.style.left = '0';
  _canvas.style.top = '0';
  _canvas.style.right = '0';
  _canvas.style.bottom = '0';
  _canvas.style.margin = '0';
  _canvas.style.zIndex = '10002'; // sous les pads (10003)
  // width/height sont gérées par _sizeCanvas() via _onResize()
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
// API publique (utilisée par battle_intro.js)
// ---------------------------
export async function startBattleFlow(
  ammo,
  { onWin = ()=>{}, onLose = ()=>{}, bottomExtra = 0, bossSprite, backdrop, foeType = 'jelly' } = {}
){
  // Canvas / contexte
  const generation = ++_generation;
  _canvas = document.getElementById('c');
  if (!_canvas) { alert("Canvas #c introuvable pour la battle."); return; }
  _ctx = _canvas.getContext('2d', { alpha:true });

  // 1) Activer le CSS battle AVANT toute mesure
  try { document.body.classList.add('mode-battle'); } catch {}

  // 2) Assurer le plein écran du canvas (helper style inline)
  _enterCanvasFullscreen();

  _bottomExtra = bottomExtra;
  _lastTS = 0;

  // 3) Inputs battle
  setupBattleInputs();

  // 4) Callbacks (on injecte notre nettoyage + ceux fournis)
  _onWin  = onWin;
  _onLose = onLose;
 setCallbacksRaw({
  onWin: () => {
    console.log('[battle] onWin triggered');
    try {
      stopBattleFlow(); // Arrête proprement la boucle
      document.body.classList.remove('mode-battle');
      // ✅ Empêche écran blanc en s’assurant que le canvas reste en place
      const c = document.getElementById('c');
      if (c) {
        c.style.position = 'absolute';
        c.style.inset = '0';
        c.style.zIndex = '1';
      }
    } catch (e) {
      console.warn('[battle] cleanup onWin failed', e);
    }
    // ✅ Laisse game.js reprendre la main
    try {
      _onWin && _onWin();
    } catch (e) {
      console.error('[battle] _onWin() failed', e);
    }
  },
  onLose: () => {
    console.log('[battle] onLose triggered');
    try {
      stopBattleFlow();
      document.body.classList.remove('mode-battle');
    } catch (e) {
      console.warn('[battle] cleanup onLose failed', e);
    }
    try {
      _onLose && _onLose();
    } catch (e) {
      console.error('[battle] _onLose() failed', e);
    }
  }
});

  // munitions
  setAmmoRaw(ammo || {});

  // sprites
  _sprites = await preloadBattleAssets({ bossSprite, backdrop });
  if (generation !== _generation) return;

  // sizing + listeners
  _sizeCanvas();
  window.addEventListener('resize', _onResize, { passive:true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', _onResize, { passive:true });
  }
  window.addEventListener('orientationchange', _onResize, { passive:true });

  // go!
  startBattleRaw(foeType);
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

  // --- AJOUT : on restaure le style initial du canvas
  _exitCanvasFullscreen();
}

export function isBattleActive() { return isActiveRaw(); }
