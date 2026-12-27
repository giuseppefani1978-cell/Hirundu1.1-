import { LANG } from '../i18n.js';
import LanguageSelect from '../ui/LanguageSelect';
import './H10.css';

const messages = {
  fr: {
    play: 'Jouer',
    resume: 'Continuer',
    again: 'Rejouer',
    menu: 'Menu',
    close: 'Fermer',
    guide: 'Guide du jeu',
    map: 'Parcours',
    cards: 'Découvertes',
    book: 'Passeport',
    info: 'Détails',
  },
  it: {
    play: 'Gioca',
    resume: 'Continua',
    again: 'Rigioca',
    menu: 'Menu',
    close: 'Chiudi',
    guide: 'Guida al gioco',
    map: 'Percorso',
    cards: 'Scoperte',
    book: 'Passaporto',
    info: 'Dettagli',
  },
  en: {
    play: 'Play',
    resume: 'Continue',
    again: 'Replay',
    menu: 'Menu',
    close: 'Close',
    guide: 'Game guide',
    map: 'Journey',
    cards: 'Discoveries',
    book: 'Passport',
    info: 'Details',
  },
  es: {
    play: 'Jugar',
    resume: 'Continuar',
    again: 'Repetir',
    menu: 'Menú',
    close: 'Cerrar',
    guide: 'Guía del juego',
    map: 'Recorrido',
    cards: 'Hallazgos',
    book: 'Pasaporte',
    info: 'Detalles',
  },
};

export function labels() {
  return messages[LANG as keyof typeof messages] ?? messages.en;
}

export function Locale() {
  return (
    <div className="h10-lang h10-glass">
      <span aria-hidden="true">{LANG} ▾</span>
      <LanguageSelect />
    </div>
  );
}

export function PlayArrow() {
  return (
    <svg className="h10-arrow" aria-hidden="true" viewBox="0 0 24 24">
      <path d="M4 4Q4 0 8 2L21 10Q24 12 21 14L8 22Q4 24 4 20Z" fill="currentColor" />
    </svg>
  );
}

export function Banner({ title, home = false }: { title: string; home?: boolean }) {
  const id = home ? 'h10-ribbon' : 'h10-parcours';
  return (
    <svg className="h10-banner" viewBox="0 0 320 88" aria-hidden="true">
      <defs>
        <linearGradient id={id + '-fill'} x2="0" y2="1">
          <stop stopColor={home ? '#8bfffc' : '#1071b4'} />
          <stop offset=".48" stopColor={home ? '#2be7ff' : '#004584'} />
          <stop offset="1" stopColor={home ? '#00a4de' : '#001f52'} />
        </linearGradient>
        <path id={id} d="M 28,67 Q 160,10 292,67" />
        <g id={id + '-leaf'} fill="#ffcf36" stroke="#984718" strokeWidth="1">
          <path d="M35 9Q14 2 14 -14Q32 -11 35 9M36 10Q42 1 36 -11Q27 0 36 10M35 11Q18 19 9 9Q20 4 35 11" />
        </g>
      </defs>
      <path
        d="M7 51Q160 -30 313 51Q324 63 306 81Q161 25 14 81Q-4 63 7 51Z"
        fill={'url(#' + id + '-fill)'}
        stroke={home ? '#072952' : '#ffce44'}
        strokeWidth="4"
      />
      <path d="M12 52Q160 -24 308 52" fill="none" stroke="#fff" opacity=".56" strokeWidth="2" />
      <use href={'#' + id + '-leaf'} y="54" />
      <use href={'#' + id + '-leaf'} transform="translate(320 54) scale(-1 1)" />
      <text fill={home ? '#002452' : '#fff1c5'} fontSize={home ? 23 : 26} textAnchor="middle">
        <textPath
          href={'#' + id}
          startOffset="50%"
          textLength={home ? 204 : 201}
          lengthAdjust="spacingAndGlyphs"
        >
          {title.toUpperCase()}
        </textPath>
      </text>
    </svg>
  );
}

export function Souvenir({ kind }: { kind: 'map' | 'cards' | 'book' }) {
  return (
    <svg className="h10-souvenir" aria-hidden="true" viewBox="0 0 64 64" strokeLinejoin="round">
      {kind === 'map' && (
        <g transform="rotate(-12 32 32)">
          <path
            d="M4 13L23 18L41 11L60 16V56L41 51L23 58L4 53Z"
            fill="#ffecb3"
            stroke="#fffbdf"
            strokeWidth="3"
          />
          <path d="M23 18L41 11V51L23 58Z" fill="#edc47a" />
          <path d="M5 31Q15 16 24 24T59 19V41Q46 38 29 32T5 47Z" fill="#57d8eb" />
          <path
            d="M13 44Q14 32 27 38T47 26"
            stroke="#913a11"
            strokeWidth="2.7"
            fill="none"
            strokeLinecap="round"
            strokeDasharray="1 5"
          />
          <circle cx="13" cy="45" r="4" fill="#fa640b" />
          <path
            d="M46 30C43 23 35 20 35 12A11 11 0 1 1 57 12Q57 19 46 30"
            fill="#ef3021"
            stroke="#fff6d5"
            strokeWidth="2"
          />
          <circle cx="46" cy="12" r="4" fill="white" />
        </g>
      )}
      {kind === 'cards' && (
        <g transform="rotate(-12 32 32)">
          <rect
            x="7"
            y="12"
            width="50"
            height="42"
            fill="#fff3cf"
            stroke="#fff3cf"
            strokeDasharray="3 3"
            strokeWidth="5"
          />
          <path fill="#40ccf7" d="M10 15H54V49H10Z" />
          <circle cx="43" cy="23" r="6" fill="#ffe34c" />
          <path fill="#076689" d="M10 36H54V49H10Z" />
          <path d="M10 38V28H16V23H21V29H27V20H32V30H36V33H41V38Z" fill="#fffdf5" />
          <path d="M10 38H41L37 41H10Z" fill="#da8346" />
          <path d="M45 32V42H52Z" fill="#fff" />
          <path d="M41 43H53L51 46H43Z" fill="#ff7836" />
        </g>
      )}
      {kind === 'book' && (
        <g transform="rotate(10 32 32)">
          <rect x="11" y="7" width="42" height="53" rx="5" fill="#ffdf92" />
          <rect x="10" y="4" width="42" height="52" rx="5" fill="#9b1641" stroke="#ffcf70" strokeWidth="2" />
          <path d="M15 5V55" stroke="#500f39" strokeWidth="3" />
          <g stroke="#ffdc68" fill="none" strokeWidth="2">
            <circle cx="33" cy="25" r="12" />
            <ellipse cx="33" cy="25" rx="5" ry="12" />
            <path d="M21 25H45M22 43H44M26 48H40" />
          </g>
        </g>
      )}
    </svg>
  );
}
