/**
 * The symbols of the AGT-style games (owner, 2026-11-24: "symbols similar to the originals"), drawn here as SVG in
 * the classic glossy fruit-machine style — our own drawings, no copied art. Each is a 100×100 picture; gradient ids
 * are prefixed with the symbol's name so many can share a page.
 */

type Draw = (id: string) => string

const gloss = (id: string) =>
  `<radialGradient id="${id}-g" cx="35%" cy="28%" r="55%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".35" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`

const ball = (id: string, cx: number, cy: number, r: number, light: string, dark: string) =>
  `<radialGradient id="${id}" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>`

const leaf = (x: number, y: number, rot: number) =>
  `<path d="M${x} ${y} q10 -14 24 -10 q-6 14 -24 10z" fill="#3fae3a" stroke="#1d5e1c" stroke-width="1.5" transform="rotate(${rot} ${x} ${y})"/>`

/** A cut gem: an outline split into facets, each a shade of the stone's colour, with a white glint. */
const gem = (id: string, light: string, mid: string, dark: string, shape: 'round' | 'square' | 'oval' | 'heart' | 'drop' | 'brilliant') => {
  const outline: Record<typeof shape, string> = {
    brilliant: 'M50 88 L12 40 L28 18 L72 18 L88 40 Z',
    round: 'M50 10 L78 22 L90 50 L78 78 L50 90 L22 78 L10 50 L22 22 Z',
    square: 'M24 14 L76 14 L88 26 L88 74 L76 86 L24 86 L12 74 L12 26 Z',
    oval: 'M50 8 L72 18 L82 50 L72 82 L50 92 L28 82 L18 50 L28 18 Z',
    heart: 'M50 88 L14 48 L14 28 L30 14 L50 26 L70 14 L86 28 L86 48 Z',
    drop: 'M50 8 L76 50 L72 76 L50 92 L28 76 L24 50 Z',
  }
  const table: Record<typeof shape, string> = {
    brilliant: 'M34 30 L66 30 L72 40 L50 70 L28 40 Z',
    round: 'M50 28 L66 34 L72 50 L66 66 L50 72 L34 66 L28 50 L34 34 Z',
    square: 'M32 30 L68 30 L72 34 L72 66 L68 70 L32 70 L28 66 L28 34 Z',
    oval: 'M50 26 L62 32 L66 50 L62 68 L50 74 L38 68 L34 50 L38 32 Z',
    heart: 'M50 70 L30 46 L32 34 L42 30 L50 38 L58 30 L68 34 L70 46 Z',
    drop: 'M50 30 L64 52 L60 70 L50 76 L40 70 L36 52 Z',
  }
  return `<defs><linearGradient id="${id}-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient><linearGradient id="${id}-b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient></defs>
    <path d="${outline[shape]}" fill="url(#${id}-a)" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="${table[shape]}" fill="url(#${id}-b)" stroke="rgba(255,255,255,.55)" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="${outline[shape]}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="1" transform="translate(50 50) scale(.82) translate(-50 -50)"/>
    <path d="M36 34 l8 -4 l-4 8 z M64 60 l5 -2 l-2 5z" fill="#fff" opacity=".9"/>`
}

const star = (id: string, light: string, dark: string, ring: string) => `
    <defs><radialGradient id="${id}-t" cx="40%" cy="32%" r="70%"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs>
    <circle cx="50" cy="50" r="44" fill="${ring}" opacity=".25"/>
    <path d="M50 8l11 28 30 2-23 19 8 29-26-17-26 17 8-29-23-19 30-2z" fill="url(#${id}-t)" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M50 20l6 16-6 6-6-6z" fill="#fff" opacity=".55"/>`

/** A heart outline (100×100), scaled and moved by the Valentine's symbols. */
const heart = 'M50 86 C20 64 10 46 18 30 C26 14 44 16 50 30 C56 16 74 14 82 30 C90 46 80 64 50 86Z'

const gold = (id: string) =>
  `<defs><linearGradient id="${id}-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#e8ac1c"/><stop offset="1" stop-color="#8a5202"/></linearGradient></defs>`

/** A card letter in relief on a gold cartouche (Egypt's low symbols). */
const letter =
  (text: string, light: string, dark: string): Draw =>
  (id) => `
    ${gold(id)}<defs><linearGradient id="${id}-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
    <rect x="16" y="8" width="68" height="78" rx="30" fill="#fbe9c0" stroke="url(#${id}-gold)" stroke-width="6"/><path d="M22 92 H78" stroke="url(#${id}-gold)" stroke-width="7" stroke-linecap="round"/>
    <text x="50" y="66" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="54" fill="url(#${id}-l)" stroke="#3a1a08" stroke-width="1.8">${text}</text>`

const SYMBOLS: Record<string, Draw> = {
  seven: (id) => `
    <defs><linearGradient id="${id}-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b5b"/><stop offset=".55" stop-color="#d4141c"/><stop offset="1" stop-color="#7d0610"/></linearGradient>${gloss(id)}</defs>
    <path d="M18 14h66v14L50 90H30l30-58H18z" fill="url(#${id}-r)" stroke="#ffd35a" stroke-width="5" stroke-linejoin="round"/>
    <path d="M18 14h66v14L50 90H30l30-58H18z" fill="url(#${id}-g)"/>`,
  bell: (id) => `
    <defs><linearGradient id="${id}-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#f5bd1f"/><stop offset="1" stop-color="#a86a05"/></linearGradient>${gloss(id)}</defs>
    <path d="M50 12c-6 0-8 4-8 7-14 4-20 16-20 30v14l-8 10h72l-8-10V49c0-14-6-26-20-30 0-3-2-7-8-7z" fill="url(#${id}-b)" stroke="#7a4a02" stroke-width="2.5"/>
    <circle cx="50" cy="80" r="8" fill="#c07a08" stroke="#7a4a02" stroke-width="2"/>
    <path d="M50 12c-6 0-8 4-8 7-14 4-20 16-20 30v14l-8 10h72l-8-10V49c0-14-6-26-20-30 0-3-2-7-8-7z" fill="url(#${id}-g)"/>`,
  cherry: (id) => `
    <defs>${gloss(id)}</defs>
    <path d="M60 14c-6 18-22 28-32 40M60 14c2 18 8 28 14 36" fill="none" stroke="#3d7a1f" stroke-width="4" stroke-linecap="round"/>
    ${leaf(60, 16, -10)}
    ${ball(`${id}-c1`, 30, 66, 19, '#ff6a6a', '#8a0010')}${ball(`${id}-c2`, 70, 62, 19, '#ff6a6a', '#8a0010')}
    <circle cx="24" cy="58" r="6" fill="#fff" opacity=".7"/><circle cx="64" cy="54" r="6" fill="#fff" opacity=".7"/>`,
  strawberry: (id) => `
    <defs><radialGradient id="${id}-s" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ff7d7d"/><stop offset="1" stop-color="#a10a1c"/></radialGradient>${gloss(id)}</defs>
    <path d="M50 92C26 76 16 52 22 36c6-12 22-12 28-6 6-6 22-6 28 6 6 16-4 40-28 56z" fill="url(#${id}-s)" stroke="#5e0410" stroke-width="2"/>
    ${[...Array(10)].map((_, i) => `<ellipse cx="${32 + (i % 4) * 12 + (i % 2) * 2}" cy="${44 + Math.floor(i / 4) * 14}" rx="2" ry="3" fill="#ffe27a"/>`).join('')}
    <path d="M32 30l8-14 10 10 10-10 8 14z" fill="#3fae3a" stroke="#1d5e1c" stroke-width="2"/>
    <path d="M50 92C26 76 16 52 22 36c6-12 22-12 28-6 6-6 22-6 28 6 6 16-4 40-28 56z" fill="url(#${id}-g)"/>`,
  blueberry: (id) => `
    <defs>${gloss(id)}</defs>
    ${ball(`${id}-a`, 34, 62, 18, '#8fa8ff', '#1a2a8a')}${ball(`${id}-b`, 66, 62, 18, '#8fa8ff', '#1a2a8a')}${ball(`${id}-c`, 50, 38, 18, '#9db3ff', '#20309a')}
    <path d="M46 26l4-6 4 6" fill="none" stroke="#0c1450" stroke-width="3"/>
    <circle cx="44" cy="31" r="5" fill="#fff" opacity=".6"/><circle cx="28" cy="55" r="5" fill="#fff" opacity=".5"/><circle cx="60" cy="55" r="5" fill="#fff" opacity=".5"/>`,
  plum: (id) => `
    <defs><radialGradient id="${id}-p" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#d58cff"/><stop offset="1" stop-color="#4a0a6e"/></radialGradient>${gloss(id)}</defs>
    <ellipse cx="50" cy="56" rx="32" ry="34" fill="url(#${id}-p)" stroke="#2a0540" stroke-width="2"/>
    <path d="M50 24c-2 14 2 40 0 64" fill="none" stroke="#3a0758" stroke-width="2" opacity=".6"/>
    <path d="M50 24l2-10" stroke="#5a3a14" stroke-width="4" stroke-linecap="round"/>${leaf(52, 16, 0)}
    <ellipse cx="50" cy="56" rx="32" ry="34" fill="url(#${id}-g)"/>`,
  pear: (id) => `
    <defs><radialGradient id="${id}-p" cx="38%" cy="40%" r="70%"><stop offset="0" stop-color="#e8ff7a"/><stop offset="1" stop-color="#6e9a0c"/></radialGradient>${gloss(id)}</defs>
    <path d="M50 18c10 0 12 14 14 22 6 6 16 14 16 28 0 16-14 24-30 24S20 84 20 68c0-14 10-22 16-28 2-8 4-22 14-22z" fill="url(#${id}-p)" stroke="#3d5806" stroke-width="2"/>
    <path d="M50 18l2-8" stroke="#5a3a14" stroke-width="4" stroke-linecap="round"/>${leaf(52, 12, -20)}
    <path d="M50 18c10 0 12 14 14 22 6 6 16 14 16 28 0 16-14 24-30 24S20 84 20 68c0-14 10-22 16-28 2-8 4-22 14-22z" fill="url(#${id}-g)"/>`,
  peach: (id) => `
    <defs><radialGradient id="${id}-p" cx="35%" cy="35%" r="75%"><stop offset="0" stop-color="#ffe0a0"/><stop offset=".55" stop-color="#ff9a4a"/><stop offset="1" stop-color="#c2361c"/></radialGradient>${gloss(id)}</defs>
    <circle cx="50" cy="56" r="34" fill="url(#${id}-p)" stroke="#7a2a0a" stroke-width="2"/>
    <path d="M50 24c-6 12-6 50 0 66" fill="none" stroke="#c2361c" stroke-width="2.5" opacity=".7"/>${leaf(50, 22, -30)}
    <circle cx="50" cy="56" r="34" fill="url(#${id}-g)"/>`,
  papaya: (id) => `
    <defs><radialGradient id="${id}-p" cx="40%" cy="40%" r="70%"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#e2681c"/></radialGradient>${gloss(id)}</defs>
    <ellipse cx="50" cy="52" rx="24" ry="38" fill="#4c9a2a" stroke="#235a10" stroke-width="2" transform="rotate(-20 50 52)"/>
    <ellipse cx="52" cy="54" rx="18" ry="32" fill="url(#${id}-p)" transform="rotate(-20 52 54)"/>
    ${[...Array(9)].map((_, i) => `<circle cx="${46 + (i % 3) * 5}" cy="${44 + Math.floor(i / 3) * 8}" r="2.4" fill="#2a1a10"/>`).join('')}
    <ellipse cx="50" cy="52" rx="24" ry="38" fill="url(#${id}-g)" transform="rotate(-20 50 52)"/>`,
  grapes: (id) => `
    <defs>${gloss(id)}</defs>
    ${[
      [36, 34],
      [52, 32],
      [68, 36],
      [44, 48],
      [60, 48],
      [36, 62],
      [52, 62],
      [68, 60],
      [44, 76],
      [60, 76],
      [52, 88],
    ]
      .map(([x, y], i) => ball(`${id}-${i}`, x!, y!, 10, '#c89cff', '#4a1678'))
      .join('')}
    <path d="M52 22l4-12" stroke="#5a3a14" stroke-width="4" stroke-linecap="round"/>${leaf(56, 14, 10)}`,
  melon: (id) => `
    <defs>${gloss(id)}</defs>
    <path d="M10 46a40 40 0 0 0 80 0z" fill="#2f8f2a" stroke="#14500f" stroke-width="2"/>
    <path d="M15 46a35 35 0 0 0 70 0z" fill="#f0fff0"/>
    <path d="M19 46a31 31 0 0 0 62 0z" fill="#ff3b4c"/>
    ${[...Array(7)].map((_, i) => `<ellipse cx="${28 + i * 7.5}" cy="${56 + (i % 2) * 8}" rx="2" ry="3.4" fill="#1a1010"/>`).join('')}
    <path d="M10 46a40 40 0 0 0 80 0z" fill="url(#${id}-g)"/>`,
  orange: (id) => `
    <defs><radialGradient id="${id}-o" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#e2620c"/></radialGradient>${gloss(id)}</defs>
    <circle cx="50" cy="54" r="34" fill="url(#${id}-o)" stroke="#8a3a04" stroke-width="2"/>
    ${[...Array(14)].map((_, i) => `<circle cx="${30 + (i * 37) % 42}" cy="${36 + ((i * 23) % 38)}" r="1.4" fill="#c2560a" opacity=".6"/>`).join('')}
    <path d="M50 20l2-6" stroke="#5a3a14" stroke-width="4" stroke-linecap="round"/>${leaf(52, 16, -15)}
    <circle cx="50" cy="54" r="34" fill="url(#${id}-g)"/>`,
  lemon: (id) => `
    <defs><radialGradient id="${id}-l" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="#fffbb0"/><stop offset="1" stop-color="#d9b60a"/></radialGradient>${gloss(id)}</defs>
    <ellipse cx="50" cy="54" rx="36" ry="27" fill="url(#${id}-l)" stroke="#8a7004" stroke-width="2"/>
    <ellipse cx="50" cy="54" rx="36" ry="27" fill="url(#${id}-g)"/>`,
  diamond: (id) => gem(id, '#ffffff', '#cfe9ff', '#6a8fb8', 'brilliant'),
  heliodor: (id) => gem(id, '#fff6a0', '#f2c81c', '#9a6a02', 'oval'),
  aquamarine: (id) => gem(id, '#d6fbff', '#4fd6e8', '#13708a', 'drop'),
  sapphire: (id) => gem(id, '#a8c4ff', '#2a56e0', '#0c1a6a', 'round'),
  emerald: (id) => gem(id, '#b8ffcc', '#18b04a', '#065a22', 'square'),
  topaz: (id) => gem(id, '#ffd0a0', '#f2801c', '#8a3a02', 'heart'),
  greenstar: (id) => star(id, '#c8ff9a', '#1f9a2a', '#3fe04a'),
  redstar: (id) => star(id, '#ffb0a0', '#c4141c', '#ff4d3d'),
  apple: (id) => `
    <defs>${gloss(id)}</defs>
    <path d="M50 30 C34 18 12 26 14 52 C16 76 34 92 50 84 C66 92 84 76 86 52 C88 26 66 18 50 30Z" fill="#d81e2a" stroke="#6a060c" stroke-width="2"/>
    <path d="M50 30 C34 18 12 26 14 52 C16 76 34 92 50 84 C66 92 84 76 86 52 C88 26 66 18 50 30Z" fill="url(#${id}-g)"/>
    <path d="M50 30 Q48 18 54 10" fill="none" stroke="#5a3a1a" stroke-width="4" stroke-linecap="round"/>
    ${leaf(54, 16, -10)}`,
  // Valentine's Day set.
  angel: (id) => `
    <defs><radialGradient id="${id}-h" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ff9aa8"/><stop offset="1" stop-color="#c4102a"/></radialGradient>${gloss(id)}</defs>
    <ellipse cx="50" cy="14" rx="16" ry="5" fill="none" stroke="#ffd35a" stroke-width="4"/>
    <path d="M30 50 C10 36 4 54 8 66 C16 62 20 70 28 64 C24 72 32 74 38 66Z" fill="#fff" stroke="#9aaac8" stroke-width="2"/>
    <path d="M70 50 C90 36 96 54 92 66 C84 62 80 70 72 64 C76 72 68 74 62 66Z" fill="#fff" stroke="#9aaac8" stroke-width="2"/>
    <path d="M50 88 C26 70 18 54 24 40 C30 26 46 28 50 40 C54 28 70 26 76 40 C82 54 74 70 50 88Z" fill="url(#${id}-h)" stroke="#6a0414" stroke-width="2"/>
    <path d="M50 88 C26 70 18 54 24 40 C30 26 46 28 50 40 C54 28 70 26 76 40 C82 54 74 70 50 88Z" fill="url(#${id}-g)"/>`,
  nymph: (id) => `
    <defs><radialGradient id="${id}-r" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#ff7a8a"/><stop offset="1" stop-color="#9a0418"/></radialGradient></defs>
    <path d="M50 52 Q48 72 52 94" fill="none" stroke="#1d6e1c" stroke-width="5" stroke-linecap="round"/>
    ${leaf(50, 74, 200)}${leaf(52, 68, -20)}
    <circle cx="50" cy="36" r="26" fill="url(#${id}-r)" stroke="#5a0410" stroke-width="2"/>
    <path d="M46 32 a6 6 0 1 1 8 8 M40 34 Q42 22 56 24 M60 30 Q66 42 56 48 M34 40 Q40 54 54 52 M30 28 Q36 16 48 14" fill="none" stroke="#5a0410" stroke-width="2.5" stroke-linecap="round"/>`,
  soul: (id) => `
    <defs><linearGradient id="${id}-o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#f2b81c"/><stop offset="1" stop-color="#9a5a02"/></linearGradient></defs>
    <circle cx="38" cy="56" r="22" fill="none" stroke="url(#${id}-o)" stroke-width="8"/>
    <circle cx="62" cy="56" r="22" fill="none" stroke="url(#${id}-o)" stroke-width="8"/>
    <path d="M62 16 l7 9 -7 9 -7 -9z" fill="#dff6ff" stroke="#5a8ab8" stroke-width="1.5"/>
    <circle cx="38" cy="56" r="22" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1"/>`,
  toy: (id) => `
    <defs><radialGradient id="${id}-b" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#e0a060"/><stop offset="1" stop-color="#8a4a1a"/></radialGradient></defs>
    <circle cx="28" cy="20" r="11" fill="url(#${id}-b)" stroke="#5a2a0a" stroke-width="2"/><circle cx="72" cy="20" r="11" fill="url(#${id}-b)" stroke="#5a2a0a" stroke-width="2"/>
    <ellipse cx="50" cy="72" rx="26" ry="22" fill="url(#${id}-b)" stroke="#5a2a0a" stroke-width="2"/>
    <circle cx="50" cy="38" r="24" fill="url(#${id}-b)" stroke="#5a2a0a" stroke-width="2"/>
    <ellipse cx="50" cy="46" rx="11" ry="8" fill="#f2d0a0"/><circle cx="50" cy="43" r="3.5" fill="#2a1406"/>
    <circle cx="41" cy="34" r="3" fill="#2a1406"/><circle cx="59" cy="34" r="3" fill="#2a1406"/>
    <path d="${heart}" transform="translate(37 60) scale(.26)" fill="#e0142a" stroke="#6a0414" stroke-width="6"/>`,
  balloon: (id) => `
    <defs><radialGradient id="${id}-l" cx="38%" cy="30%" r="70%"><stop offset="0" stop-color="#ffb0c8"/><stop offset="1" stop-color="#d4146a"/></radialGradient>${gloss(id)}</defs>
    <path d="M50 74 Q44 84 52 90 Q58 96 50 100" fill="none" stroke="#7a7a8a" stroke-width="2"/>
    <path d="${heart}" transform="translate(5 -8) scale(.9)" fill="url(#${id}-l)" stroke="#7a0434" stroke-width="2.2"/>
    <path d="${heart}" transform="translate(5 -8) scale(.9)" fill="url(#${id}-g)"/>`,
  hearts: (id) => `
    <defs><radialGradient id="${id}-a" cx="38%" cy="30%" r="70%"><stop offset="0" stop-color="#ff8a9a"/><stop offset="1" stop-color="#b0081e"/></radialGradient><radialGradient id="${id}-p" cx="38%" cy="30%" r="70%"><stop offset="0" stop-color="#ffd0e0"/><stop offset="1" stop-color="#e05a8a"/></radialGradient></defs>
    <path d="${heart}" transform="translate(2 4) scale(.62)" fill="url(#${id}-p)" stroke="#7a1a44" stroke-width="3"/>
    <path d="${heart}" transform="translate(32 26) scale(.66)" fill="url(#${id}-a)" stroke="#5a0410" stroke-width="3"/>`,
  medallion: (id) => `
    <defs><linearGradient id="${id}-m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#e2a21c"/><stop offset="1" stop-color="#7a4402"/></linearGradient></defs>
    <path d="M24 8 Q50 34 76 8" fill="none" stroke="url(#${id}-m)" stroke-width="3" stroke-dasharray="4 3"/>
    <circle cx="50" cy="24" r="5" fill="none" stroke="url(#${id}-m)" stroke-width="3"/>
    <path d="${heart}" transform="translate(12 22) scale(.76)" fill="url(#${id}-m)" stroke="#5a3002" stroke-width="2.6"/>
    <path d="${heart}" transform="translate(24 36) scale(.52)" fill="#c4102a" stroke="#5a3002" stroke-width="3"/>`,
  // Shining Stars set.
  scatter1: (id) => star(id, '#fff7b0', '#d98a00', '#ffd35a'),
  scatter2: (id) => star(id, '#e8f4ff', '#3a6ac8', '#8ac8ff'),
  grape: (id) => SYMBOLS.grapes!(id),
  watermelon: (id) => SYMBOLS.melon!(id),
  avocado: (id) => `
    <defs><linearGradient id="${id}-f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6ffb0"/><stop offset="1" stop-color="#a8cf3a"/></linearGradient>${gloss(id)}</defs>
    <path d="M50 8 C66 8 68 28 74 42 C90 62 78 92 50 92 C22 92 10 62 26 42 C32 28 34 8 50 8Z" fill="#2f5a1a" stroke="#142e08" stroke-width="2"/>
    <path d="M50 15 C61 15 62 31 68 45 C81 63 71 85 50 85 C29 85 19 63 32 45 C38 31 39 15 50 15Z" fill="url(#${id}-f)"/>
    ${ball(`${id}-s`, 50, 62, 15, '#c98a52', '#5a2c0c')}<circle cx="45" cy="56" r="4" fill="#fff" opacity=".6"/>`,
  pomegranate: (id) => `
    <defs>${gloss(id)}</defs>
    <path d="M40 22 L36 6 L45 13 L50 4 L55 13 L64 6 L60 22Z" fill="#c4202c" stroke="#5a0410" stroke-width="2" stroke-linejoin="round"/>
    ${ball(`${id}-b`, 50, 56, 36, '#ff6a5a', '#8a0618')}
    <path d="M50 32 C70 34 78 52 70 72 C58 82 40 78 34 62 C32 46 38 34 50 32Z" fill="#ffe8c0" stroke="#7a1a14" stroke-width="2"/>
    ${[[46, 43], [57, 43], [41, 53], [52, 53], [63, 53], [42, 64], [53, 64], [64, 64], [54, 74]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="5.2" fill="#d4102c" stroke="#7a0414" stroke-width="1"/><circle cx="${x! - 1.5}" cy="${y! - 2}" r="1.3" fill="#fff" opacity=".8"/>`).join('')}`,
  carambola: (id) => `
    <defs><radialGradient id="${id}-c" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#fffbb0"/><stop offset=".7" stop-color="#f0cc1c"/><stop offset="1" stop-color="#b08a02"/></radialGradient></defs>
    <path d="M50 7 Q60 24 61 35 Q74 33 92 39 Q80 53 69 59 Q74 73 74 90 Q58 83 50 74 Q42 83 26 90 Q26 73 31 59 Q20 53 8 39 Q26 33 39 35 Q40 24 50 7Z" fill="url(#${id}-c)" stroke="#7a6402" stroke-width="3" stroke-linejoin="round"/>
    ${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="50" cy="40" rx="2.6" ry="5" fill="#8a5a14" transform="rotate(${r} 50 52)"/><path d="M50 22 V32" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6" transform="rotate(${r} 50 52)"/>`).join('')}`,
  maracuya: (id) => `
    <defs><radialGradient id="${id}-p" cx="50%" cy="50%" r="55%"><stop offset="0" stop-color="#ffe04a"/><stop offset="1" stop-color="#f08a0c"/></radialGradient>${gloss(id)}</defs>
    ${ball(`${id}-b`, 50, 52, 40, '#b05ad0', '#3a0a50')}
    <circle cx="50" cy="52" r="31" fill="#fff2dc"/><circle cx="50" cy="52" r="26" fill="url(#${id}-p)"/>
    ${[0, 45, 90, 135, 180, 225, 270, 315].map((r) => `<ellipse cx="50" cy="36" rx="3" ry="5" fill="#2a1a20" transform="rotate(${r} 50 52)"/>`).join('')}${[30, 150, 270].map((r) => `<ellipse cx="50" cy="45" rx="2.6" ry="4" fill="#2a1a20" transform="rotate(${r} 50 52)"/>`).join('')}
    <circle cx="50" cy="52" r="40" fill="url(#${id}-g)"/>`,
  // Egypt set.
  anubis: (id) => `
    ${gold(id)}
    <path d="M26 92 C24 70 30 58 34 48 L30 10 L44 30 L56 30 L70 10 L66 48 C70 58 76 70 74 92Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2"/>
    <path d="M36 46 L33 18 L45 36 L55 36 L67 18 L64 46 C62 58 57 64 56 76 C54 82 46 82 44 76 C43 64 38 58 36 46Z" fill="#1c1a2a" stroke="#0a0812" stroke-width="2" stroke-linejoin="round"/>
    <path d="M38 47 l9 3 -8 3z M62 47 l-9 3 8 3z" fill="#ffd35a"/><path d="M46 75 h8 l-4 5z" fill="#4a465e"/>
    <path d="M28 74 L42 82 M72 74 L58 82 M27 84 L44 90 M73 84 L56 90" stroke="#1a4a9a" stroke-width="5"/>`,
  sphinx: (id) => `
    ${gold(id)}
    <path d="M50 8 C28 8 24 28 22 50 L14 90 H86 L78 50 C76 28 72 8 50 8Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2"/>
    ${[34, 48, 62, 76].map((y) => `<path d="M${25 - (y - 34) * 0.12} ${y} L33 ${y + 3} M${75 + (y - 34) * 0.12} ${y} L67 ${y + 3}" stroke="#1a4a9a" stroke-width="6"/>`).join('')}
    <path d="M34 34 C34 22 66 22 66 34 V54 C66 68 58 76 50 76 C42 76 34 68 34 54Z" fill="#e8b878" stroke="#7a4a1a" stroke-width="2"/>
    <path d="M38 44 q5 -4 9 0 q-5 3 -9 0z M53 44 q5 -4 9 0 q-5 3 -9 0z" fill="#fff" stroke="#1a1010" stroke-width="2"/><circle cx="43" cy="44" r="1.8" fill="#1a1010"/><circle cx="57" cy="44" r="1.8" fill="#1a1010"/>
    <path d="M50 46 L47 56 H53Z" fill="#c08a4a"/><path d="M44 63 Q50 67 56 63" fill="none" stroke="#8a2a1a" stroke-width="3" stroke-linecap="round"/>
    <path d="M46 76 h8 l-1 14 h-6z" fill="#1a4a9a" stroke="#0a1a4a" stroke-width="1.5"/><circle cx="50" cy="19" r="5" fill="#d4202c" stroke="#5a0410" stroke-width="1.5"/>`,
  snake: (id) => `
    <defs><linearGradient id="${id}-s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8affa0"/><stop offset="1" stop-color="#0a6a34"/></linearGradient></defs>
    <path d="M22 84 C22 72 80 80 78 66 C76 54 40 66 44 50" fill="none" stroke="#04381a" stroke-width="17" stroke-linecap="round"/>
    <path d="M22 84 C22 72 80 80 78 66 C76 54 40 66 44 50" fill="none" stroke="url(#${id}-s)" stroke-width="12" stroke-linecap="round"/>
    <path d="M50 8 C62 8 64 18 64 24 C76 32 74 50 58 58 H42 C26 50 24 32 36 24 C36 18 38 8 50 8Z" fill="url(#${id}-s)" stroke="#04381a" stroke-width="2.5"/>
    <path d="M42 34 H58 M41 42 H59 M44 50 H56" stroke="#ffd35a" stroke-width="4" stroke-linecap="round"/>
    <circle cx="44" cy="19" r="3.4" fill="#ffe04a" stroke="#1a1010" stroke-width="1.5"/><circle cx="56" cy="19" r="3.4" fill="#ffe04a" stroke="#1a1010" stroke-width="1.5"/>
    <path d="M50 26 V33 M50 33 l-4 5 M50 33 l4 5" stroke="#d4202c" stroke-width="2.4" stroke-linecap="round"/>`,
  mummy: (id) => `
    <defs><linearGradient id="${id}-m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff8e0"/><stop offset="1" stop-color="#c0a878"/></linearGradient></defs>
    <path d="M50 6 C74 6 78 26 76 44 C76 56 72 62 70 68 L84 92 H16 L30 68 C28 62 24 56 24 44 C22 26 26 6 50 6Z" fill="url(#${id}-m)" stroke="#6a5428" stroke-width="2.5"/>
    <path d="M26 24 L74 14 M24 34 L76 28 M27 60 L74 54 M31 70 L70 64 M25 80 L76 74 M20 90 L80 84" stroke="#8a7444" stroke-width="2.5"/>
    <path d="M27 40 L74 36 L73 50 L28 53Z" fill="#2a2010"/><circle cx="41" cy="45.5" r="4.5" fill="#7aff5a"/><circle cx="60" cy="44" r="4.5" fill="#7aff5a"/>`,
  wall: (id) => `
    <defs><linearGradient id="${id}-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2d49a"/><stop offset="1" stop-color="#b07c34"/></linearGradient></defs>
    <path d="M14 14 L84 10 L88 86 L12 90Z" fill="url(#${id}-w)" stroke="#5a3a10" stroke-width="3" stroke-linejoin="round"/>
    <path d="M37 14 V88 M62 13 V87" stroke="#8a5c20" stroke-width="2"/>
    <path d="M18 28 Q26 18 33 28 Q26 36 18 28Z" fill="#1a4a9a" stroke="#2a1a08" stroke-width="1.5"/><circle cx="26" cy="27" r="3" fill="#2a1a08"/>
    <path d="M19 48 q3.5 -7 7 0 t7 0 M19 56 q3.5 -7 7 0 t7 0" fill="none" stroke="#1a6a8a" stroke-width="3"/><path d="M21 80 L26 66 L32 80Z" fill="#c4302c" stroke="#2a1a08" stroke-width="1.5"/>
    <circle cx="49.5" cy="28" r="6" fill="#d4202c" stroke="#2a1a08" stroke-width="1.5"/><path d="M49.5 44 V62 M43 50 H56" stroke="#2a1a08" stroke-width="4" stroke-linecap="round"/><circle cx="49.5" cy="41" r="5" fill="none" stroke="#2a1a08" stroke-width="3.5"/><path d="M42 80 C44 68 54 68 57 74 L50 80Z" fill="#1a6a3a" stroke="#2a1a08" stroke-width="1.5"/>
    <path d="M67 32 L82 24 M68 24 L82 32" stroke="#1a4a9a" stroke-width="4" stroke-linecap="round"/><path d="M69 46 H81 V60 H69Z" fill="#1a6a3a" stroke="#2a1a08" stroke-width="1.5"/><path d="M68 78 Q75 64 83 78" fill="none" stroke="#c4302c" stroke-width="4" stroke-linecap="round"/>`,
  cat: (id) => `
    ${gold(id)}
    <path d="M50 92 H28 C24 74 34 62 38 50 C30 42 30 32 32 26 L31 8 L42 17 H58 L69 8 L68 26 C70 32 70 42 62 50 C66 62 76 74 72 92Z" fill="#1c1a2a" stroke="#0a0812" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M36 51 Q50 62 64 51 L67 60 Q50 74 33 60Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2"/><circle cx="50" cy="63" r="4.5" fill="#1a8a9a" stroke="#04343a" stroke-width="1.5"/>
    <path d="M37 32 q6 -6 10 1 q-6 4 -10 -1z M63 32 q-6 -6 -10 1 q6 4 10 -1z" fill="#ffd35a"/><path d="M42.5 29 v6 M57.5 29 v6" stroke="#0a0812" stroke-width="2"/>
    <path d="M47 40 h6 l-3 4z" fill="#ffb0a0"/><circle cx="69" cy="22" r="4" fill="none" stroke="#ffd35a" stroke-width="2.5"/>`,
  ace: letter('A', '#ff8a6a', '#b0141c'),
  king: letter('K', '#ffd36a', '#c0700a'),
  queen: letter('Q', '#e0a0ff', '#6a1a9a'),
  jack: letter('J', '#9ac8ff', '#1a3a9a'),
  star: (id) => star(id, '#fff7b0', '#d98a00', '#ffd35a'),
  // Halloween set.
  pumpkin: (id) => `
    <defs><radialGradient id="${id}-p" cx="42%" cy="35%" r="70%"><stop offset="0" stop-color="#ffc05a"/><stop offset="1" stop-color="#d0500a"/></radialGradient>${gloss(id)}</defs>
    <path d="M48 24 C46 14 52 8 60 8 L62 14 C56 16 56 20 57 25Z" fill="#3f8a2a" stroke="#1d4a12" stroke-width="2"/>
    <ellipse cx="28" cy="57" rx="20" ry="30" fill="url(#${id}-p)" stroke="#7a2a04" stroke-width="2"/><ellipse cx="72" cy="57" rx="20" ry="30" fill="url(#${id}-p)" stroke="#7a2a04" stroke-width="2"/><ellipse cx="50" cy="56" rx="24" ry="33" fill="url(#${id}-p)" stroke="#7a2a04" stroke-width="2"/>
    <path d="M24 50 L42 50 L33 36Z M58 50 L76 50 L67 36Z M46 60 L54 60 L50 52Z M20 63 L32 68 L38 64 L46 70 L54 70 L62 64 L68 68 L80 63 C76 82 62 86 50 86 C38 86 24 82 20 63Z" fill="#3a1204"/><path d="M27 48 L39 48 L33 40Z M61 48 L73 48 L67 40Z M26 68 L32 72 L38 68 L46 74 L54 74 L62 68 L68 72 L74 68 C68 80 60 82 50 82 C40 82 32 80 26 68Z" fill="#ffe04a"/>`,
  witch: (id) => `
    <defs><linearGradient id="${id}-h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a3ac0"/><stop offset="1" stop-color="#2a0a4a"/></linearGradient></defs>
    <path d="M26 52 C20 70 20 84 26 92 L38 78 M74 52 C80 70 80 84 74 92 L62 78" fill="#e0701c" stroke="#7a3204" stroke-width="2"/>
    <path d="M32 46 H68 V60 C68 76 58 88 50 90 C42 88 32 76 32 60Z" fill="#9ad05a" stroke="#3f6a1a" stroke-width="2"/>
    <path d="M36 54 L46 57 M64 54 L54 57" stroke="#2a3a0a" stroke-width="3" stroke-linecap="round"/><circle cx="42" cy="61" r="3" fill="#1a1010"/><circle cx="58" cy="61" r="3" fill="#1a1010"/>
    <path d="M50 58 L46 71 L53 70" fill="#7ab03a" stroke="#3f6a1a" stroke-width="1.5"/><path d="M41 77 Q50 84 60 75" fill="none" stroke="#5a1024" stroke-width="3" stroke-linecap="round"/>
    <path d="M6 46 Q50 62 94 46 Q80 38 68 38 L62 16 L72 6 Q50 4 42 20 L32 38 Q20 38 6 46Z" fill="url(#${id}-h)" stroke="#1a0430" stroke-width="2"/><path d="M33 36 Q50 43 67 36 L69 41 Q50 49 31 41Z" fill="#ff9a1c"/><rect x="45" y="37" width="10" height="9" fill="none" stroke="#ffe04a" stroke-width="2.5"/>`,
  castle: (id) => `
    <defs><linearGradient id="${id}-n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a8a"/><stop offset="1" stop-color="#b04a8a"/></linearGradient></defs>
    <circle cx="50" cy="50" r="44" fill="url(#${id}-n)" stroke="#1a0a3a" stroke-width="2"/><circle cx="68" cy="30" r="14" fill="#fff2b0"/>
    <path d="M14 76 V50 H18 V54 H22 V50 H26 L22 50 L31 32 L38 50 V58 H42 V34 L52 12 L62 34 V58 H66 V48 L74 32 L82 48 V78 C72 96 28 96 14 76Z" fill="#241a3a" stroke="#0a0618" stroke-width="2" stroke-linejoin="round"/>
    ${[[48, 38], [28, 54], [71, 52], [48, 54]].map(([x, y]) => `<path d="M${x} ${y! + 9} v-6 q4 -6 8 0 v6z" fill="#ffd34a"/>`).join('')}<path d="M43 90 V76 Q52 64 61 76 V90Z" fill="#7a3a14" stroke="#0a0618" stroke-width="2"/>
    <path d="M16 26 q5 -6 8 0 q3 -6 8 0 q-5 -1 -8 5 q-3 -6 -8 -5z" fill="#0a0618"/>`,
  scarecrow: (id) => `
    <defs><radialGradient id="${id}-s" cx="42%" cy="35%" r="70%"><stop offset="0" stop-color="#f2d49a"/><stop offset="1" stop-color="#b07c34"/></radialGradient></defs>
    <path d="M50 70 V96 M10 84 H90" stroke="#6a4018" stroke-width="7" stroke-linecap="round"/><path d="M24 74 H76 L84 90 L70 88 L68 96 H32 L30 88 L16 90Z" fill="#3a6ab0" stroke="#142a5a" stroke-width="2"/><path d="M36 78 h12 v12 h-12z" fill="#d4402c" stroke="#ffe0a0" stroke-width="1.5" stroke-dasharray="3 2"/>
    <circle cx="50" cy="52" r="25" fill="url(#${id}-s)" stroke="#6a4018" stroke-width="2"/>
    <path d="M36 44 l9 9 m0 -9 l-9 9 M55 44 l9 9 m0 -9 l-9 9" stroke="#2a1406" stroke-width="3.5" stroke-linecap="round"/><path d="M34 63 Q50 74 66 63 M40 62 v7 M47 65 v7 M54 65 v7 M61 62 v7" fill="none" stroke="#2a1406" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M12 38 Q50 22 88 38 Q50 46 12 38Z" fill="#c08a2a" stroke="#5a3a0a" stroke-width="2"/><path d="M28 34 L40 8 Q52 4 60 10 L72 34 Q50 40 28 34Z" fill="#d8a43a" stroke="#5a3a0a" stroke-width="2"/><path d="M30 30 Q50 37 70 30" fill="none" stroke="#b0302c" stroke-width="5"/>`,
  ghost: (id) => `
    <defs><linearGradient id="${id}-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#a8bce8"/></linearGradient></defs>
    <path d="M50 8 C72 8 78 28 78 46 C88 40 94 48 88 56 C84 62 80 62 78 62 V88 L68 80 L59 92 L50 81 L41 92 L32 80 L22 88 V62 C20 62 16 62 12 56 C6 48 12 40 22 46 C22 28 28 8 50 8Z" fill="url(#${id}-w)" stroke="#5a6aa0" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="41" cy="36" rx="5" ry="8" fill="#1a1a3a"/><ellipse cx="60" cy="36" rx="5" ry="8" fill="#1a1a3a"/><circle cx="42" cy="33" r="1.8" fill="#fff"/><circle cx="61" cy="33" r="1.8" fill="#fff"/><ellipse cx="50" cy="55" rx="7" ry="10" fill="#1a1a3a"/><path d="M45 59 Q50 53 55 59 L53 64 H47Z" fill="#ff7a8a"/>`,
  spider: (id) => `
    <path d="M50 2 V40 M8 8 Q50 26 92 8 M8 8 L50 40 L92 8 M22 20 Q50 34 78 20" fill="none" stroke="#9aa4c8" stroke-width="2"/>
    <path d="M38 54 C22 40 16 44 8 34 M36 60 C20 54 14 58 4 54 M36 68 C22 70 18 78 8 80 M40 76 C32 84 30 90 22 96 M62 54 C78 40 84 44 92 34 M64 60 C80 54 86 58 96 54 M64 68 C78 70 82 78 92 80 M60 76 C68 84 70 90 78 96" fill="none" stroke="#1a1026" stroke-width="4" stroke-linecap="round"/>
    ${ball(`${id}-b`, 50, 68, 20, '#7a4ab0', '#140a24')}${ball(`${id}-h`, 50, 46, 12, '#6a3aa0', '#140a24')}
    <circle cx="45" cy="44" r="3.4" fill="#ff3a2c"/><circle cx="55" cy="44" r="3.4" fill="#ff3a2c"/><circle cx="46" cy="43" r="1" fill="#fff"/><circle cx="56" cy="43" r="1" fill="#fff"/><path d="M44 60 H56 L47 70 L56 80 H44 L53 70Z" fill="#ff5a2c"/>`,
  skeleton: (id) => `
    <defs><radialGradient id="${id}-k" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#b8ac8a"/></radialGradient></defs>
    <path d="M14 78 L86 92 M86 78 L14 92" stroke="#5a5038" stroke-width="11" stroke-linecap="round"/><path d="M14 78 L86 92 M86 78 L14 92" stroke="#f4f0e0" stroke-width="7" stroke-linecap="round"/>
    <path d="M50 6 C76 6 86 24 84 42 C83 54 74 58 72 62 V76 C64 82 36 82 28 76 V62 C26 58 17 54 16 42 C14 24 24 6 50 6Z" fill="url(#${id}-k)" stroke="#5a5038" stroke-width="2.5"/>
    <circle cx="35" cy="42" r="10" fill="#1a1010"/><circle cx="65" cy="42" r="10" fill="#1a1010"/><circle cx="36" cy="43" r="3" fill="#ff5a2c"/><circle cx="66" cy="43" r="3" fill="#ff5a2c"/><path d="M50 50 L45 60 H55Z" fill="#1a1010"/><path d="M34 68 H66 M40 63 V76 M47 63 V78 M53 63 V78 M60 63 V76" stroke="#1a1010" stroke-width="2.5"/>`,
  candles: (id) => `
    <defs><radialGradient id="${id}-f" cx="50%" cy="70%" r="65%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#ffd34a"/><stop offset="1" stop-color="#ff6a1c"/></radialGradient><linearGradient id="${id}-c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff4d8"/><stop offset="1" stop-color="#d0a870"/></linearGradient></defs>
    ${[[14, 52, 20], [40, 34, 20], [66, 58, 20]].map(([x, y, w]) => `<path d="M${x! + 10} ${y! - 28} q11 15 0 24 q-11 -9 0 -24z" fill="url(#${id}-f)"/><path d="M${x} ${y} q10 -6 ${w} 0 V88 H${x}Z" fill="url(#${id}-c)" stroke="#8a6430" stroke-width="2"/><path d="M${x! + 10} ${y! + 1} v-7" stroke="#2a1a10" stroke-width="2"/><path d="M${x! + 4} ${y} v11 M${x! + 14} ${y} v17" stroke="#fffbea" stroke-width="4" stroke-linecap="round"/>`).join('')}
    <path d="M8 86 H92 L84 96 H16Z" fill="#5a3a8a" stroke="#2a1450" stroke-width="2"/>`,
  // Zeus set.
  armor: (id) => `
    ${gold(id)}
    <path d="M26 12 C34 20 40 22 50 22 C60 22 66 20 74 12 L88 28 L78 42 C76 58 80 70 76 78 C62 86 38 86 24 78 C20 70 24 58 22 42 L12 28Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M50 26 V80 M26 40 Q38 56 50 44 Q62 56 74 40 M34 60 H66 M34 70 H66" fill="none" stroke="#7a4a02" stroke-width="2.5"/><path d="M24 78 L22 94 M36 82 V97 M50 84 V98 M64 82 V97 M76 78 L78 94" stroke="#a02a1c" stroke-width="9"/><circle cx="50" cy="30" r="5" fill="#2a6ad0" stroke="#5a3002" stroke-width="1.5"/>`,
  boots: (id) => `
    ${gold(id)}
    <path d="M36 10 H60 L58 52 C60 62 84 66 88 78 V86 H30 L34 60Z" fill="#b8642c" stroke="#5a2a0a" stroke-width="2.5" stroke-linejoin="round"/><path d="M28 86 H90 V93 H28Z" fill="#5a2a0a"/>
    <path d="M36 20 H60 M36 32 H59 M35 44 H58 M35 56 L62 60" stroke="url(#${id}-gold)" stroke-width="5"/>
    <path d="M36 52 C20 50 8 38 6 22 C16 28 20 28 26 28 C24 32 26 36 34 38 C30 42 32 46 38 48Z" fill="#fff" stroke="#7a8ab0" stroke-width="2" stroke-linejoin="round"/><path d="M14 30 Q22 42 34 44" fill="none" stroke="#7a8ab0" stroke-width="1.5"/>`,
  crown: (id) => `
    ${gold(id)}
    <path d="M12 74 L8 28 L30 50 L50 14 L70 50 L92 28 L88 74Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2.5" stroke-linejoin="round"/><rect x="11" y="72" width="78" height="14" rx="4" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2.5"/>
    <circle cx="8" cy="26" r="6" fill="#e0342c" stroke="#5a3002" stroke-width="1.5"/><circle cx="50" cy="12" r="7" fill="#2a8ae0" stroke="#5a3002" stroke-width="1.5"/><circle cx="92" cy="26" r="6" fill="#e0342c" stroke="#5a3002" stroke-width="1.5"/>
    <path d="M50 46 l9 12 -9 12 -9 -12z" fill="#e0342c" stroke="#5a3002" stroke-width="1.5"/><circle cx="28" cy="79" r="3.5" fill="#2ab05a"/><circle cx="50" cy="79" r="3.5" fill="#2a8ae0"/><circle cx="72" cy="79" r="3.5" fill="#2ab05a"/>`,
  staff: (id) => `
    ${gold(id)}
    <path d="M50 18 V96" stroke="#5a3002" stroke-width="9" stroke-linecap="round"/><path d="M50 18 V96" stroke="url(#${id}-gold)" stroke-width="6" stroke-linecap="round"/>
    <path d="M50 28 C30 12 14 18 6 26 C18 26 20 30 24 34 C30 32 32 36 34 40 C40 36 46 38 50 38 C54 38 60 36 66 40 C68 36 70 32 76 34 C80 30 82 26 94 26 C86 18 70 12 50 28Z" fill="#fff" stroke="#7a8ab0" stroke-width="2"/>
    <path d="M50 88 C32 82 32 72 50 68 C68 64 68 54 50 50 C38 46 36 42 40 38 M50 88 C68 82 68 72 50 68 C32 64 32 54 50 50 C62 46 64 42 60 38" fill="none" stroke="#0a4a24" stroke-width="7" stroke-linecap="round"/><path d="M50 88 C32 82 32 72 50 68 C68 64 68 54 50 50 C38 46 36 42 40 38 M50 88 C68 82 68 72 50 68 C32 64 32 54 50 50 C62 46 64 42 60 38" fill="none" stroke="#3ac06a" stroke-width="4" stroke-linecap="round"/>
    <circle cx="50" cy="14" r="9" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2"/>`,
  pantheon: (id) => `
    <defs><linearGradient id="${id}-m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#b0bcd8"/></linearGradient></defs>
    <path d="M50 12 L94 36 V42 H6 V36Z" fill="url(#${id}-m)" stroke="#4a5a80" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 20 L74 34 H26Z" fill="#4a7ac0"/><circle cx="50" cy="29" r="4" fill="#ffd35a"/>
    ${[14, 31, 48, 65].map((x) => `<rect x="${x + 1}" y="46" width="12" height="32" fill="url(#${id}-m)" stroke="#4a5a80" stroke-width="2"/><path d="M${x + 5} 49 V75 M${x + 9} 49 V75" stroke="#8a9ac0" stroke-width="1.5"/>`).join('')}
    <path d="M10 42 H90 V47 H10Z M8 78 H92 V84 H8Z M3 84 H97 V92 H3Z" fill="url(#${id}-m)" stroke="#4a5a80" stroke-width="2"/>`,
  shield: (id) => `
    ${gold(id)}
    <circle cx="50" cy="50" r="43" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2.5"/><circle cx="50" cy="50" r="33" fill="#a02a1c" stroke="#5a3002" stroke-width="2"/>
    ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<circle cx="50" cy="12" r="2.6" fill="#7a4a02" transform="rotate(${a} 50 50)"/><path d="M50 21 L55 36 H45Z" fill="url(#${id}-gold)" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="13" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2"/><circle cx="46" cy="45" r="4" fill="#fff" opacity=".7"/>`,
  glove: (id) => `
    ${gold(id)}
    <path d="M32 56 V26 q4 -7 9 0 V18 q5 -8 10 0 V22 q5 -8 10 0 V32 q5 -6 9 1 V60 L66 70 H36 L18 52 q0 -9 9 -6Z" fill="#b8642c" stroke="#5a2a0a" stroke-width="2.5" stroke-linejoin="round"/><path d="M41 28 V46 M51 24 V46 M61 32 V48" stroke="#5a2a0a" stroke-width="2"/>
    <path d="M32 66 H70 L78 94 H24Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2.5" stroke-linejoin="round"/><path d="M31 74 H71 M28 86 H75" stroke="#7a4a02" stroke-width="2"/><circle cx="51" cy="80" r="4.5" fill="#2a6ad0" stroke="#5a3002" stroke-width="1.5"/>`,
  // Christmas sets (Merry Christmas, Santa).
  snowman: (id) => `
    <path d="M22 54 L4 42 M10 46 L6 36 M78 54 L96 42 M90 46 L94 36" stroke="#6a4018" stroke-width="4" stroke-linecap="round"/>
    ${ball(`${id}-b`, 50, 72, 25, '#ffffff', '#a8c4e8')}${ball(`${id}-h`, 50, 36, 18, '#ffffff', '#b4cdee')}
    <path d="M32 50 Q50 60 68 50 L69 58 Q50 67 31 58Z M60 57 L68 76 L59 79 L53 59Z" fill="#d4202c" stroke="#6a060c" stroke-width="1.5"/>
    <circle cx="43" cy="33" r="2.8" fill="#1a1a2a"/><circle cx="57" cy="33" r="2.8" fill="#1a1a2a"/><path d="M50 37 L66 41 L50 43Z" fill="#ff8a1c" stroke="#a04a04" stroke-width="1"/><path d="M43 46 Q50 51 57 46" fill="none" stroke="#1a1a2a" stroke-width="2" stroke-linecap="round"/>
    <circle cx="48" cy="73" r="3" fill="#1a1a2a"/><circle cx="48" cy="85" r="3" fill="#1a1a2a"/><path d="M30 21 H70 V25 H30Z M37 4 H63 V21 H37Z" fill="#2a2a3a" stroke="#0a0a14" stroke-width="1.5"/><path d="M37 15 H63 V21 H37Z" fill="#d4202c"/>`,
  ice: (id) => `
    <defs><linearGradient id="${id}-i" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8fbff"/><stop offset="1" stop-color="#2a8ad0"/></linearGradient></defs>
    <circle cx="50" cy="50" r="45" fill="#0f3a7a"/>
    ${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M50 50 V11 M50 24 L40 14 M50 24 L60 14 M50 36 L41 28 M50 36 L59 28" stroke="url(#${id}-i)" stroke-width="5" stroke-linecap="round" fill="none" transform="rotate(${a} 50 50)"/><circle cx="50" cy="10" r="3" fill="#fff" transform="rotate(${a} 50 50)"/>`).join('')}<path d="M50 38 L60 44 V56 L50 62 L40 56 V44Z" fill="#fff" stroke="#2a8ad0" stroke-width="2"/>`,
  sled: (id) => `
    ${gold(id)}
    <path d="M10 88 H80 Q96 86 92 70" fill="none" stroke="#5a3002" stroke-width="8" stroke-linecap="round"/><path d="M10 88 H80 Q96 86 92 70" fill="none" stroke="url(#${id}-gold)" stroke-width="5" stroke-linecap="round"/><path d="M28 72 V88 M66 72 V88" stroke="#8a5202" stroke-width="5"/>
    <path d="M22 34 L30 14 L42 28 L56 10 L64 30 L74 22 V46 H22Z" fill="#3a9a4a" stroke="#14501f" stroke-width="2" stroke-linejoin="round"/><rect x="44" y="20" width="18" height="24" fill="#ffd35a" stroke="#8a5202" stroke-width="2"/><path d="M53 20 V44 M44 31 H62" stroke="#d4202c" stroke-width="3"/>
    <path d="M12 34 C12 22 24 24 24 36 V48 H78 C80 40 92 40 90 50 C88 68 78 74 66 74 H30 C16 74 12 54 12 34Z" fill="#c4142c" stroke="#5a0410" stroke-width="2.5"/><path d="M20 56 H84" stroke="url(#${id}-gold)" stroke-width="4"/>`,
  house: () => `
    <rect x="20" y="46" width="60" height="44" fill="#b8703a" stroke="#5a2a0a" stroke-width="2.5"/><path d="M20 58 H80 M20 70 H80 M20 81 H80" stroke="#8a4a1c" stroke-width="2"/><path d="M64 12 H76 V36 H64Z" fill="#8a3a2a" stroke="#4a1408" stroke-width="2"/>
    <path d="M50 14 L94 50 H6Z" fill="#8a3a2a" stroke="#4a1408" stroke-width="2"/><path d="M50 9 L96 47 Q92 57 86 50 Q80 60 73 50 Q66 60 58 49 Q50 58 42 49 Q34 60 27 50 Q20 60 14 50 Q8 57 4 47Z M62 9 h16 v7 h-16z" fill="#fff" stroke="#9ab4d8" stroke-width="2" stroke-linejoin="round"/>
    <path d="M42 90 V70 Q50 60 58 70 V90Z" fill="#5a2a0a" stroke="#2a1004" stroke-width="2"/><circle cx="54" cy="79" r="1.8" fill="#ffd35a"/><rect x="25" y="64" width="12" height="13" fill="#ffe27a" stroke="#5a2a0a" stroke-width="2"/><rect x="63" y="64" width="12" height="13" fill="#ffe27a" stroke="#5a2a0a" stroke-width="2"/><path d="M4 90 Q50 82 96 90 V96 H4Z" fill="#fff" stroke="#9ab4d8" stroke-width="1.5"/>`,
  deer: (id) => `
    <defs><radialGradient id="${id}-d" cx="42%" cy="32%" r="72%"><stop offset="0" stop-color="#d89a5a"/><stop offset="1" stop-color="#84481a"/></radialGradient></defs>
    <path d="M38 32 C28 28 22 18 24 6 M29 23 L14 20 M25 14 L14 8 M62 32 C72 28 78 18 76 6 M71 23 L86 20 M75 14 L86 8" fill="none" stroke="#6a4018" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M32 42 C20 32 10 36 8 44 C16 52 26 52 34 50Z M68 42 C80 32 90 36 92 44 C84 52 74 52 66 50Z" fill="url(#${id}-d)" stroke="#5a2a0a" stroke-width="2"/>
    <path d="M50 26 C68 26 72 40 69 54 C68 64 66 72 64 78 C60 90 40 90 36 78 C34 72 32 64 31 54 C28 40 32 26 50 26Z" fill="url(#${id}-d)" stroke="#5a2a0a" stroke-width="2.5"/><ellipse cx="50" cy="75" rx="13" ry="11" fill="#f2d4a8"/>
    <circle cx="41" cy="50" r="4" fill="#1a1010"/><circle cx="59" cy="50" r="4" fill="#1a1010"/><circle cx="42" cy="49" r="1.3" fill="#fff"/><circle cx="60" cy="49" r="1.3" fill="#fff"/>${ball(`${id}-n`, 50, 69, 8, '#ff7a6a', '#b0081e')}<path d="M43 80 Q50 85 57 80" fill="none" stroke="#5a2a0a" stroke-width="2" stroke-linecap="round"/>`,
  gnomes: () => `
    ${[[30, 0, '#d4202c', '#6a060c'], [70, 4, '#2a9a4a', '#0a4a1c']].map(([x, y, c, d]) => `<g transform="translate(${x} ${y})"><path d="M-20 92 Q-22 58 0 58 Q22 58 20 92Z" fill="${c}" stroke="${d}" stroke-width="2"/><path d="M-19 44 C-20 74 -8 88 0 90 C8 88 20 74 19 44Z" fill="#fff" stroke="#9aaac8" stroke-width="2"/><path d="M-23 46 Q-12 34 0 4 Q14 32 23 46 Q0 54 -23 46Z" fill="${c}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/><circle cx="0" cy="52" r="6.5" fill="#f2b48a" stroke="#a0683a" stroke-width="1.5"/><circle cx="0" cy="5" r="5" fill="#fff" stroke="#9aaac8" stroke-width="1.5"/></g>`).join('')}<path d="M4 94 H96" stroke="#c8dcf4" stroke-width="5" stroke-linecap="round"/>`,
  'christmas-tree': (id) => `
    <defs><linearGradient id="${id}-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ad06a"/><stop offset="1" stop-color="#0c5a24"/></linearGradient></defs>
    <rect x="43" y="80" width="14" height="14" fill="#7a4418" stroke="#3a1c04" stroke-width="2"/>
    <path d="M50 14 L68 38 H60 L78 60 H67 L88 84 H12 L33 60 H22 L40 38 H32Z" fill="url(#${id}-t)" stroke="#063a14" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M36 42 Q50 50 64 42 M28 64 Q50 74 72 64" fill="none" stroke="#ffd35a" stroke-width="3"/>${[[45, 34, '#ff4d3d'], [40, 54, '#4dc8ff'], [58, 56, '#ff4d3d'], [30, 77, '#ff4d3d'], [50, 78, '#ffb01d'], [70, 77, '#4dc8ff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${c}" stroke="rgba(0,0,0,.4)"/>`).join('')}
    <path d="M50 2 l4 9 10 1 -8 6 3 9 -9 -5 -9 5 3 -9 -8 -6 10 -1z" fill="#ffd35a" stroke="#a86a05" stroke-width="1.5"/>`,
  socks: () => `
    <path d="M34 22 H68 V56 C74 62 72 66 64 72 L44 88 C28 98 10 84 20 70 C26 64 34 60 34 50Z" fill="#d4202c" stroke="#6a060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 70 C10 84 28 98 42 89 C40 78 32 70 20 70Z M68 50 V56 C74 62 72 66 64 72 L61 74 C56 66 58 54 68 50Z" fill="#2a9a4a" stroke="#0a4a1c" stroke-width="1.5"/>
    <path d="M34 40 H68" stroke="#fff" stroke-width="4" stroke-dasharray="5 4"/><path d="M28 10 H74 Q80 18 74 27 H28 Q22 18 28 10Z" fill="#fff" stroke="#9aaac8" stroke-width="2"/><path d="M74 12 q12 0 8 12" fill="none" stroke="#6a060c" stroke-width="3"/>`,
  balls: (id) => `
    ${gold(id)}
    <path d="M34 4 V24 M68 4 V38" stroke="#8a6a1a" stroke-width="2.5"/><rect x="28" y="22" width="12" height="9" rx="2" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="1.5"/><rect x="62" y="36" width="12" height="9" rx="2" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="1.5"/>
    ${ball(`${id}-r`, 34, 53, 24, '#ff8a7a', '#9a0818')}<path d="M11 48 Q34 60 57 48 M11 57 Q34 70 57 57" fill="none" stroke="#ffd35a" stroke-width="3"/>${ball(`${id}-b`, 68, 68, 24, '#8ac8ff', '#123a9a')}<path d="M68 53 l4 10 10 1 -8 7 3 10 -9 -6 -9 6 3 -10 -8 -7 10 -1z" fill="#fff" opacity=".9"/><circle cx="25" cy="42" r="5" fill="#fff" opacity=".7"/>`,
  sweets: () => `
    <path d="M36 92 V34 C36 8 74 8 74 34 V42" fill="none" stroke="#8a1420" stroke-width="19" stroke-linecap="round"/><path d="M36 92 V34 C36 8 74 8 74 34 V42" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/><path d="M36 92 V34 C36 8 74 8 74 34 V42" fill="none" stroke="#e0202c" stroke-width="15" stroke-dasharray="9 10"/>
    <path d="M36 64 C20 50 12 58 16 70 C20 78 30 72 36 66 C42 72 54 78 58 70 C62 58 50 50 36 64Z M34 68 L24 88 M38 68 L50 88" fill="#2a9a4a" stroke="#0a4a1c" stroke-width="2.5" stroke-linejoin="round"/><circle cx="36" cy="66" r="5" fill="#ffd35a" stroke="#8a5202" stroke-width="1.5"/>`,
  present: (id) => `
    <defs><linearGradient id="${id}-p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a9aff"/><stop offset="1" stop-color="#1c2e9a"/></linearGradient></defs>
    <path d="M50 32 C38 6 14 10 20 24 C24 32 40 32 50 32 C60 32 76 32 80 24 C86 10 62 6 50 32Z" fill="none" stroke="#a8740a" stroke-width="10"/><path d="M50 32 C38 6 14 10 20 24 C24 32 40 32 50 32 C60 32 76 32 80 24 C86 10 62 6 50 32Z" fill="none" stroke="#ffd35a" stroke-width="6.5"/>
    <rect x="16" y="46" width="68" height="46" rx="3" fill="url(#${id}-p)" stroke="#0c1650" stroke-width="2.5"/><rect x="10" y="32" width="80" height="17" rx="3" fill="url(#${id}-p)" stroke="#0c1650" stroke-width="2.5"/><path d="M43 32 H57 V92 H43Z" fill="#ffd35a" stroke="#a8740a" stroke-width="1.5"/>`,
  bells: (id) => `
    <g transform="translate(-6 14) rotate(14 50 50) scale(.72)">${SYMBOLS.bell!(`${id}-1`)}</g><g transform="translate(36 14) rotate(-14 30 50) scale(.72)">${SYMBOLS.bell!(`${id}-2`)}</g>
    <path d="M50 22 C34 4 16 10 22 24 C28 32 42 28 50 22 C58 28 72 32 78 24 C84 10 66 4 50 22Z" fill="#d4202c" stroke="#6a060c" stroke-width="2.5"/><circle cx="50" cy="22" r="6" fill="#ff6a5a" stroke="#6a060c" stroke-width="2"/>`,
  // Panda set.
  bonsai: (id) => `
    <path d="M50 78 C46 64 60 60 50 48 C44 40 34 42 28 36 M52 56 C62 52 66 46 74 44" fill="none" stroke="#5a3010" stroke-width="8" stroke-linecap="round"/>
    ${ball(`${id}-1`, 26, 32, 16, '#8ae06a', '#1a6a24')}${ball(`${id}-2`, 48, 22, 19, '#9aec7a', '#1c7228')}${ball(`${id}-3`, 74, 38, 17, '#8ae06a', '#1a6a24')}
    ${[[22, 28], [32, 36], [42, 16], [54, 26], [70, 34], [80, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#ffc0d8"/>`).join('')}<path d="M18 74 H82 L76 90 H24Z" fill="#b83a2c" stroke="#5a1008" stroke-width="2.5"/><path d="M14 72 H86 V79 H14Z" fill="#d85a44" stroke="#5a1008" stroke-width="2"/><path d="M28 90 V95 H36 V90 M64 90 V95 H72 V90" fill="#5a1008"/>`,
  fish: (id) => `
    <defs><linearGradient id="${id}-f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd06a"/><stop offset="1" stop-color="#e0441c"/></linearGradient></defs>
    <path d="M66 50 C78 28 92 22 96 28 C90 38 90 46 88 50 C90 56 90 64 96 74 C92 80 78 74 66 50Z" fill="url(#${id}-f)" stroke="#7a1c04" stroke-width="2.5"/><path d="M30 34 C40 14 56 18 62 36Z M36 68 C44 84 56 82 58 66Z" fill="#ff7a2c" stroke="#7a1c04" stroke-width="2"/>
    <path d="M4 52 C16 30 44 26 72 50 C44 78 16 74 4 52Z" fill="url(#${id}-f)" stroke="#7a1c04" stroke-width="2.5"/><path d="M26 36 Q34 52 26 68" fill="none" stroke="#7a1c04" stroke-width="2"/>
    ${[[36, 44], [36, 58], [46, 51], [56, 46], [56, 57]].map(([x, y]) => `<path d="M${x} ${y! - 5} q8 5 0 10" fill="none" stroke="#fff2c0" stroke-width="2.2"/>`).join('')}<circle cx="17" cy="47" r="5" fill="#fff" stroke="#7a1c04" stroke-width="1.5"/><circle cx="16" cy="47" r="2.4" fill="#1a1010"/>`,
  fan: (id) => `
    <defs><linearGradient id="${id}-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a5a"/><stop offset="1" stop-color="#a0081c"/></linearGradient></defs>
    <path d="M50 86 L5 40 A64 64 0 0 1 95 40Z" fill="url(#${id}-f)" stroke="#5a0410" stroke-width="2.5" stroke-linejoin="round"/>${[-40, -27, -13, 0, 13, 27, 40].map((a) => `<path d="M50 88 V22" stroke="#ffd35a" stroke-width="2.5" transform="rotate(${a} 50 88)"/>`).join('')}
    <path d="M27 63 A32 32 0 0 1 73 63" fill="none" stroke="#ffd35a" stroke-width="4"/>${[[30, 38], [50, 30], [70, 38]].map(([x, y]) => `${[0, 72, 144, 216, 288].map((a) => `<circle cx="${x}" cy="${y! - 5}" r="3.4" fill="#ffd0e0" transform="rotate(${a} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="2.4" fill="#ffd35a"/>`).join('')}<circle cx="50" cy="87" r="5" fill="#ffd35a" stroke="#5a3002" stroke-width="1.5"/>`,
  lamp: (id) => `
    ${gold(id)}<defs><radialGradient id="${id}-l" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#ffe27a"/><stop offset=".45" stop-color="#ff5a3c"/><stop offset="1" stop-color="#b00a1c"/></radialGradient></defs>
    <path d="M50 2 V14" stroke="#5a3002" stroke-width="3"/><ellipse cx="50" cy="44" rx="37" ry="29" fill="url(#${id}-l)" stroke="#5a0410" stroke-width="2.5"/><path d="M50 15 V73 M50 15 C24 26 24 62 50 73 M50 15 C76 26 76 62 50 73" fill="none" stroke="#7a0818" stroke-width="2"/>
    <path d="M35 11 H65 V19 H35Z M35 69 H65 V77 H35Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2"/><path d="M42 77 V94 M50 77 V98 M58 77 V94" stroke="#e8ac1c" stroke-width="4" stroke-linecap="round"/>`,
  pot: () => `
    <path d="M76 40 C96 36 98 66 74 68" fill="none" stroke="#123a8a" stroke-width="7"/><path d="M22 54 C8 50 12 36 4 30 L14 26 C20 34 20 40 28 42Z" fill="#fff" stroke="#123a8a" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M28 34 H72 C86 50 82 78 68 86 H32 C18 78 14 50 28 34Z" fill="#fff" stroke="#123a8a" stroke-width="2.5"/><path d="M28 34 Q50 14 72 34Z" fill="#dfe9ff" stroke="#123a8a" stroke-width="2.5"/><circle cx="50" cy="20" r="5" fill="#2a5ad0" stroke="#123a8a" stroke-width="1.5"/><path d="M32 86 H68 V92 H32Z" fill="#2a5ad0" stroke="#123a8a" stroke-width="1.5"/>
    <path d="M22 44 Q50 52 78 44" fill="none" stroke="#2a5ad0" stroke-width="3"/>${[0, 72, 144, 216, 288].map((a) => `<path d="M50 65 q-7 -9 0 -14 q7 5 0 14z" fill="#2a5ad0" transform="rotate(${a} 50 65)"/>`).join('')}<circle cx="50" cy="65" r="3.5" fill="#ffd35a"/>`,
  flower: (id) => `
    <defs><linearGradient id="${id}-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8ac0"/><stop offset="1" stop-color="#fff0f6"/></linearGradient></defs><g transform="translate(10.5 10) scale(.79)">
    <path d="M4 74 Q50 56 96 74 Q50 98 4 74Z" fill="#2a9a4a" stroke="#0a4a1c" stroke-width="2"/>
    ${[-78, 78, -56, 56, -34, 34, -14, 14, 0].map((a) => `<path d="M50 80 C36 60 38 34 50 ${a === 0 ? 14 : 18} C62 34 64 60 50 80Z" fill="url(#${id}-l)" stroke="#b02a6a" stroke-width="2" transform="rotate(${a} 50 80)"/>`).join('')}<ellipse cx="50" cy="78" rx="11" ry="6" fill="#ffd35a" stroke="#a86a05" stroke-width="1.5"/></g>`,
  button: (id) => `
    ${gold(id)}
    <circle cx="50" cy="50" r="42" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2.5"/><circle cx="50" cy="50" r="33" fill="none" stroke="#7a4a02" stroke-width="2.5"/><rect x="38" y="38" width="24" height="24" rx="2" fill="#f4f6fc" stroke="#5a3002" stroke-width="2.5"/>
    ${[0, 90, 180, 270].map((a) => `<path d="M43 24 H57 M50 20 V32 M44 31 H56" stroke="#7a4a02" stroke-width="3" stroke-linecap="round" transform="rotate(${a} 50 50)"/>`).join('')}<path d="M22 32 A34 34 0 0 1 40 17" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
  bar: (id) => `
    <defs><linearGradient id="${id}-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#0a0a0a"/></linearGradient></defs>
    <rect x="12" y="32" width="76" height="36" rx="6" fill="url(#${id}-b)" stroke="#ffd35a" stroke-width="4"/>
    <text x="50" y="60" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="26" fill="#ffd35a">BAR</text>`,
  scatter: (id) => `
    <defs><radialGradient id="${id}-s" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff7b0"/><stop offset=".6" stop-color="#ffc21a"/><stop offset="1" stop-color="#c46a00"/></radialGradient></defs>
    <circle cx="50" cy="50" r="44" fill="#2a1a6a" stroke="#ffd35a" stroke-width="3"/>
    <path d="M50 12l10 26 28 2-22 17 8 27-24-16-24 16 8-27-22-17 28-2z" fill="url(#${id}-s)" stroke="#8a4a00" stroke-width="2" stroke-linejoin="round"/>`,
  wild: (id) => `
    <defs><linearGradient id="${id}-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#f2b81c"/><stop offset="1" stop-color="#9a5a02"/></linearGradient></defs>
    <rect x="6" y="20" width="88" height="60" rx="12" fill="#7a0a2a" stroke="url(#${id}-w)" stroke-width="5"/>
    <text x="50" y="62" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="30" fill="url(#${id}-w)" stroke="#4a0414" stroke-width="1.5">WILD</text>`,
}

/** Other drawings of a symbol, chosen per game page (data-<symbol>="<drawing>"). */
const STYLES: Record<string, Draw> = {
  joker: (id) => `
    <defs><linearGradient id="${id}-j" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset="1" stop-color="#c48a02"/></linearGradient></defs>
    <path d="M18 40 Q20 10 50 30 Q80 10 82 40 L74 44 Q70 26 50 40 Q30 26 26 44 Z" fill="#7a2ad0" stroke="#2a0a50" stroke-width="2"/>
    <path d="M50 30 Q60 6 82 40" fill="#d4141c" stroke="#5a0408" stroke-width="2"/>
    <circle cx="18" cy="40" r="6" fill="url(#${id}-j)"/><circle cx="82" cy="40" r="6" fill="url(#${id}-j)"/><circle cx="50" cy="22" r="5" fill="url(#${id}-j)"/>
    <ellipse cx="50" cy="60" rx="22" ry="24" fill="#ffe2c8" stroke="#8a5a3a" stroke-width="2"/>
    <circle cx="42" cy="56" r="3" fill="#1a1a1a"/><circle cx="58" cy="56" r="3" fill="#1a1a1a"/>
    <circle cx="36" cy="66" r="4" fill="#ff7a8a" opacity=".7"/><circle cx="64" cy="66" r="4" fill="#ff7a8a" opacity=".7"/>
    <path d="M40 70 Q50 80 60 70" fill="none" stroke="#a01020" stroke-width="3" stroke-linecap="round"/>
    <rect x="22" y="80" width="56" height="16" rx="5" fill="#7a0a2a" stroke="url(#${id}-j)" stroke-width="2"/>
    <text x="50" y="93" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="12" fill="url(#${id}-j)">WILD</text>`,
  clover: (id) => `
    <defs><radialGradient id="${id}-c" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#b8ff8a"/><stop offset="1" stop-color="#127a1c"/></radialGradient></defs>
    <path d="M50 52 Q58 70 54 92" fill="none" stroke="#0e5a14" stroke-width="5" stroke-linecap="round"/>
    ${[0, 90, 180, 270].map((r) => `<path d="M50 50 C34 46 24 30 34 20 C42 12 50 22 50 30 C50 22 58 12 66 20 C76 30 66 46 50 50Z" transform="rotate(${r + 45} 50 50) translate(0 -2)" fill="url(#${id}-c)" stroke="#0a4a10" stroke-width="2"/>`).join('')}
    <circle cx="50" cy="50" r="6" fill="#ffd35a" stroke="#8a5a02" stroke-width="1.5"/>`,
  crystal: (id) => `${gem(id, '#ffe0ff', '#c43ae0', '#4a0a6a', 'brilliant')}
    <text x="50" y="50" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="17" fill="#fff" stroke="#4a0a6a" stroke-width="1">WILD</text>`,
  scarab: (id) => `
    ${gold(id)}<defs><radialGradient id="${id}-s" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#8affff"/><stop offset="1" stop-color="#0a4a8a"/></radialGradient></defs>
    <path d="M42 46 C20 20 4 30 6 48 C8 62 26 66 40 60Z M58 46 C80 20 96 30 94 48 C92 62 74 66 60 60Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2"/>
    <circle cx="50" cy="14" r="10" fill="#e8402c" stroke="#ffd35a" stroke-width="3"/><circle cx="50" cy="32" r="9" fill="#0a3a6a" stroke="#04183a" stroke-width="2"/>
    <ellipse cx="50" cy="55" rx="17" ry="22" fill="url(#${id}-s)" stroke="#04183a" stroke-width="2.5"/><path d="M50 40 V76 M34 48 Q50 40 66 48" fill="none" stroke="#04183a" stroke-width="2"/>
    <rect x="12" y="74" width="76" height="21" rx="7" fill="#7a0a2a" stroke="url(#${id}-gold)" stroke-width="3"/>
    <text x="50" y="91" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="17" fill="#ffe27a">WILD</text>`,
  pyramid: (id) => `
    ${gold(id)}<defs><radialGradient id="${id}-n" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#ffb04a"/><stop offset="1" stop-color="#5a1a5a"/></radialGradient></defs>
    <circle cx="50" cy="50" r="44" fill="url(#${id}-n)" stroke="#ffd35a" stroke-width="3"/><circle cx="50" cy="27" r="11" fill="#fff6b0"/>
    <path d="M50 24 L88 72 H12Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2" stroke-linejoin="round"/><path d="M50 24 L88 72 H58Z" fill="#6a3c04" opacity=".55"/>
    <path d="M38 40 H60 M29 51 H70 M20 62 H80" stroke="#6a3c04" stroke-width="1.5" opacity=".6"/>
    <path d="M14 72 H86 Q76 90 50 94 Q24 90 14 72Z" fill="#c88a3a"/>`,
  zeus: (id) => `
    ${gold(id)}<defs><linearGradient id="${id}-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#a8b8e0"/></linearGradient></defs>
    <path d="M50 6 C22 6 16 28 20 46 C16 62 26 84 50 92 C74 84 84 62 80 46 C84 28 78 6 50 6Z" fill="url(#${id}-b)" stroke="#4a5a90" stroke-width="2.5"/>
    <path d="M32 32 C34 24 66 24 68 32 V50 C68 60 60 66 50 66 C40 66 32 60 32 50Z" fill="#f0c090" stroke="#8a5a2a" stroke-width="1.5"/><path d="M34 38 L46 41 M66 38 L54 41" stroke="#8a9ac8" stroke-width="5" stroke-linecap="round"/><circle cx="41" cy="45" r="2.8" fill="#1a4ab0"/><circle cx="59" cy="45" r="2.8" fill="#1a4ab0"/><path d="M50 44 L46 54 H54Z" fill="#d09a60"/>
    <path d="M34 58 Q42 52 50 58 Q58 52 66 58 Q60 64 50 62 Q40 64 34 58Z" fill="#fff" stroke="#8a9ac8" stroke-width="1.5"/><path d="M22 28 L26 18 L36 24 L50 12 L64 24 L74 18 L78 28 Q50 20 22 28Z" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2"/>
    <rect x="12" y="75" width="76" height="21" rx="7" fill="#12307a" stroke="url(#${id}-gold)" stroke-width="3"/><text x="50" y="92" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="17" fill="#ffe27a">WILD</text>`,
  bolt: (id) => `
    ${gold(id)}<defs><radialGradient id="${id}-s" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#8ac8ff"/><stop offset="1" stop-color="#1a2a8a"/></radialGradient></defs>
    <circle cx="50" cy="50" r="44" fill="url(#${id}-s)" stroke="url(#${id}-gold)" stroke-width="5"/><path d="M16 62 q4 -14 18 -10 q8 -12 20 -2 q14 -6 18 6 q12 2 10 12 q-32 14 -66 -6z" fill="#dfeaff" opacity=".55"/>
    <path d="M60 8 L28 54 H46 L36 92 L74 40 H54Z" fill="#fff07a" stroke="#c46a00" stroke-width="3" stroke-linejoin="round"/>`,
  greek: (id) => `
    ${gold(id)}
    <path d="M50 8 C24 8 18 32 22 54 C24 72 18 84 26 92 H74 C82 84 76 72 78 54 C82 32 76 8 50 8Z" fill="#a8541c" stroke="#5a2404" stroke-width="2.5"/>
    <path d="M42 66 H58 V78 L76 92 H24 L42 78Z" fill="#f2c8a0" stroke="#a0683a" stroke-width="1.5"/><path d="M24 92 L42 80 Q50 88 58 80 L76 92Z" fill="#fff" stroke="#8a9ac0" stroke-width="1.5"/>
    <path d="M32 34 C34 24 66 24 68 34 V50 C68 64 58 72 50 72 C42 72 32 64 32 50Z" fill="#ffdcb8" stroke="#a0683a" stroke-width="1.5"/><path d="M31 40 C34 26 48 26 50 22 C54 28 66 28 69 40 C74 22 62 14 50 14 C38 14 26 22 31 40Z" fill="#a8541c"/>
    <path d="M37 44 q5 -5 9 0 q-4 4 -9 0z M54 44 q5 -5 9 0 q-4 4 -9 0z" fill="#fff" stroke="#3a1a0a" stroke-width="1.8"/><circle cx="42" cy="44" r="1.9" fill="#1a7a4a"/><circle cx="58" cy="44" r="1.9" fill="#1a7a4a"/><path d="M50 48 L48 55 H52" fill="none" stroke="#c08a5a" stroke-width="1.8"/><path d="M44 61 Q50 58 56 61 Q50 67 44 61Z" fill="#d4304a"/>
    ${[-60, -36, -12, 12, 36, 60].map((a) => `<path d="M50 9 q7 5 0 13 q-7 -8 0 -13z" fill="#4ab04a" stroke="#1d5e1c" stroke-width="1" transform="rotate(${a} 50 48)"/>`).join('')}`,
  santa: () => `
    <path d="M22 44 C14 70 34 92 50 92 C66 92 86 70 78 44Z" fill="#fff" stroke="#9aaac8" stroke-width="2.5"/><ellipse cx="50" cy="48" rx="22" ry="17" fill="#f8c8a0" stroke="#b07a4a" stroke-width="1.5"/>
    <circle cx="41" cy="45" r="2.8" fill="#1a1a2a"/><circle cx="59" cy="45" r="2.8" fill="#1a1a2a"/><circle cx="35" cy="54" r="4.5" fill="#ff8a7a" opacity=".7"/><circle cx="65" cy="54" r="4.5" fill="#ff8a7a" opacity=".7"/><path d="M50 58 C40 54 32 62 28 60 C32 70 44 70 50 63 C56 70 68 70 72 60 C68 62 60 54 50 58Z" fill="#fff" stroke="#9aaac8" stroke-width="1.5"/><circle cx="50" cy="53" r="5.5" fill="#f09a78"/>
    <path d="M22 34 C26 8 54 0 74 12 C86 18 90 30 90 42 L80 40 C78 30 74 28 70 28 L78 36Z" fill="#d4202c" stroke="#6a060c" stroke-width="2.5" stroke-linejoin="round"/><path d="M18 30 Q50 20 82 30 Q88 36 82 42 Q50 32 18 42 Q12 36 18 30Z" fill="#fff" stroke="#9aaac8" stroke-width="2"/><circle cx="88" cy="46" r="7" fill="#fff" stroke="#9aaac8" stroke-width="2"/>
    <rect x="12" y="76" width="76" height="20" rx="7" fill="#0c5a24" stroke="#ffd35a" stroke-width="3"/><text x="50" y="92" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="16" fill="#ffe27a">WILD</text>`,
  wreath: (id) => `
    <circle cx="50" cy="50" r="33" fill="none" stroke="#0c5a24" stroke-width="22"/>${[...Array(18)].map((_, i) => `<path d="M50 6 q10 9 0 20 q-10 -11 0 -20z" fill="${i % 2 ? '#3ab04a' : '#1c8a34'}" stroke="#063a14" stroke-width="1" transform="rotate(${i * 20} 50 50)"/>`).join('')}
    ${[30, 100, 170, 240, 310].map((a, i) => `<g transform="rotate(${a} 50 50)">${ball(`${id}-${i}`, 50, 17, 6, i % 2 ? '#fff2a0' : '#ff8a7a', i % 2 ? '#c48a02' : '#a0081c')}</g>`).join('')}
    <path d="M50 78 C36 60 20 66 24 80 C28 92 42 84 50 78 C58 84 72 92 76 80 C80 66 64 60 50 78Z M46 80 L36 98 M54 80 L64 98" fill="#d4202c" stroke="#6a060c" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="78" r="6" fill="#ffd35a" stroke="#8a5202" stroke-width="1.5"/>`,
  panda: (id) => `
    <circle cx="23" cy="20" r="13" fill="#1a1a24"/><circle cx="77" cy="20" r="13" fill="#1a1a24"/>${ball(`${id}-h`, 50, 44, 36, '#ffffff', '#c8d0de')}
    <ellipse cx="35" cy="42" rx="9" ry="12" fill="#1a1a24" transform="rotate(24 35 42)"/><ellipse cx="65" cy="42" rx="9" ry="12" fill="#1a1a24" transform="rotate(-24 65 42)"/><circle cx="37" cy="41" r="4" fill="#fff"/><circle cx="63" cy="41" r="4" fill="#fff"/><circle cx="38" cy="41" r="2" fill="#1a1a24"/><circle cx="62" cy="41" r="2" fill="#1a1a24"/>
    <ellipse cx="50" cy="55" rx="6" ry="4" fill="#1a1a24"/><path d="M50 59 V63 M42 64 Q50 71 58 64" fill="none" stroke="#1a1a24" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="12" y="76" width="76" height="20" rx="7" fill="#a0081c" stroke="#ffd35a" stroke-width="3"/><text x="50" y="92" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="16" fill="#ffe27a">WILD</text>`,
  yinyang: (id) => `
    ${gold(id)}
    <circle cx="50" cy="50" r="45" fill="url(#${id}-gold)" stroke="#5a3002" stroke-width="2"/><circle cx="50" cy="50" r="37" fill="#fff" stroke="#5a3002" stroke-width="2"/><path d="M50 13 A37 37 0 0 1 50 87 A18.5 18.5 0 0 1 50 50 A18.5 18.5 0 0 0 50 13Z" fill="#1a1a24"/><circle cx="50" cy="31.5" r="6" fill="#1a1a24"/><circle cx="50" cy="68.5" r="6" fill="#fff"/>`,
}

/** The picture for a symbol (an unknown one: its name on a tile, so a new game never shows a blank). */
export function symbolSvg(name: string, id: string, style?: string): string {
  const draw = (style ? STYLES[style] : undefined) ?? SYMBOLS[name]
  const body = draw
    ? draw(id)
    : `<rect x="8" y="8" width="84" height="84" rx="14" fill="#1d2a52" stroke="#ffd35a" stroke-width="3"/><text x="50" y="58" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="16" fill="#fff">${name.toUpperCase().slice(0, 8)}</text>`
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`
}
