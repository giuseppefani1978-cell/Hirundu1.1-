import React, { useState } from 'react';
import { LANG } from '../i18n.js';
import { DISCOVERY_CARDS } from '../features/bonus/discoveryCards';
import { BONUS_MAPS, type BonusKey } from '../features/bonus/bonusData';
import { withBase } from '../utils/basePath.js';

const labels = {
  fr: ['Essayer l’échange', 'Démo · ta collection reste intacte', 'Rejouer', 'Carte reçue', 'Ton double', 'En échange'],
  it: ['Prova lo scambio', 'Demo · la tua collezione non cambia', 'Riprova', 'Carta ricevuta', 'Il tuo doppione', 'In cambio'],
  en: ['Try a swap', 'Demo · your collection stays the same', 'Replay', 'Card received', 'Your duplicate', 'In return'],
  es: ['Probar el intercambio', 'Demo · tu colección no cambia', 'Repetir', 'Tarjeta recibida', 'Tu duplicado', 'A cambio'],
};

export interface TradePair {give:BonusKey; take:BonusKey}

export function TradeScene({give,take,play=false,example=false}:TradePair & {play?:boolean; example?:boolean}) {
  const t = labels[LANG as keyof typeof labels] ?? labels.fr;
  return <div className={'h14-scene'+(play?' h14-play':'')}>
    <div className="h14-table">
      {[give,take].map((city,i)=><figure key={city} className={'h14-souvenir h14-souvenir--'+i}>
        <img src={withBase('assets/'+DISCOVERY_CARDS[city].image)} alt="" />
        <figcaption><small>{i===0?t[4]:play&&!example?t[3]:t[5]}</small>{BONUS_MAPS[city].title}</figcaption>
      </figure>)}
      <b className="h14-orbit" aria-hidden="true">{play&&!example?'✓':'⇄'}</b>
      {play && <div className="h14-sparks" aria-hidden="true">{Array.from({length:14},(_,i)=>
        <i key={i} style={{'--angle':i*360/14+'deg','--range':(i%2?124:91)+'px'} as React.CSSProperties}>✦</i>)}</div>}
    </div>
  </div>;
}

// The preview only owns an animation counter. It has no inventory or QR dependency.
export function TradeDemo(){
  const [replay,setReplay]=useState(0);
  const t=labels[LANG as keyof typeof labels]??labels.fr;
  return <section className="h14-demo">
    <TradeScene key={replay} give="otranto" take="lecce" play={replay>0} example/>
    <button className="trade-primary" type="button" onClick={()=>setReplay(n=>n+1)}>⇄ {t[replay?2:0]}</button>
    <small>{t[1]}</small>
  </section>;
}
