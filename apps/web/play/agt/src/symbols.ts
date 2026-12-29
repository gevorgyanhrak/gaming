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

/** Other drawings of the wild and the scatter, chosen per game page (data-wild, data-scatter). */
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
}

/** The picture for a symbol (an unknown one: its name on a tile, so a new game never shows a blank). */
export function symbolSvg(name: string, id: string, style?: string): string {
  const draw = (style ? STYLES[style] : undefined) ?? SYMBOLS[name]
  const body = draw
    ? draw(id)
    : `<rect x="8" y="8" width="84" height="84" rx="14" fill="#1d2a52" stroke="#ffd35a" stroke-width="3"/><text x="50" y="58" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="16" fill="#fff">${name.toUpperCase().slice(0, 8)}</text>`
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`
}
