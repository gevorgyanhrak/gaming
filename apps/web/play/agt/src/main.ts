/**
 * The shared client of the AGT-style house slots (owner, 2026-11-24). Every game is drawn from the layout the server
 * sends with the session (grid, lines, symbols, pay tables — House\Agt\AgtSlot::layout()), and every round comes
 * from the server: the browser only shows it. A game's own page (play/<slug>/index.html) only says which game it is
 * (data-game) and its colours (data-theme).
 */
import i18n from '@/shared/i18n'
import { HouseError, fishkas, openGame, settleWin, spin, tellLowBalance } from '../../shared/house'
import { symbolSvg as drawSymbol } from './symbols'

type Layout = {
  title: string
  cols: number
  rows: number
  lines: number[][]
  symbols: string[]
  line_pay: number[][]
  scatter: string | null
  scatter_pay: number[]
  /** Pays only when the first scatter doesn't. */
  scatter2?: string | null
  scatter2_pay?: number[]
  /** The multipliers on the three mini reels; three alike multiply the whole win. */
  mini?: number[] | null
  /** Free games won by scatter count; `wild_only`: the wild stands in for others only during them. */
  free?: { awards: number[]; wild_only: boolean } | null
  wild: string | null
  wild_mode: 'none' | 'substitute' | 'expanding' | 'line_wild'
  /** Whole reels of one of these symbols multiply every line win (counted from the left, or around the middle). */
  fill?: { from: 'left' | 'center' | 'all'; symbols: string[] } | null
}
type LineWin = { line: number; symbol: string; count: number; amount: number; positions: [number, number][] }
type Round = {
  grid: string[][]
  lineWins: LineWin[]
  scatterWin: { symbol: string; count: number; amount: number; positions: [number, number][] } | null
  expanded: number[]
  multiplier?: number
  mini?: number[]
  freeGames?: number
  free?: { spins: Round[]; totalWin: number }
  totalWin: number
}

const root = document.getElementById('app')!
const GAME = root.dataset.game ?? ''
// A page can ask for another drawing of a symbol: data-<symbol>="<drawing>", e.g. data-wild="joker" (see symbols.ts).
const symbolSvg = (name: string, id: string) => drawSymbol(name, id, root.dataset[name])
const t = (key: string, options?: Record<string, unknown>) => i18n.t(`agt.${key}`, options)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const LINE_COLOURS = ['#ffe14d', '#ff5c8a', '#4dd2ff', '#7dff6b', '#ff9f43', '#c084fc', '#f87171', '#34d399', '#fbbf24', '#60a5fa']

let layout: Layout
let bets: number[] = [10]
let betIndex = 0
let balance = 0
let won = 0
let busy = false
let autoLeft = 0
let settling = 0
/** Free games are being shown; Start then skips to their result (the server has already dealt and paid them). */
let inFree = false
let skipFree = false
let wake: (() => void) | null = null

root.innerHTML = `
  <div id="stage">
    <header class="top"><h1 id="title"></h1><p id="lines-label"></p><div id="mini" hidden></div></header>
    <div id="board"><div id="reels"></div><svg id="paylines" aria-hidden="true"></svg></div>
    <p id="message" role="status" aria-live="polite"></p>
    <footer class="panel">
      <div class="box"><span>${t('credits')}</span><output id="credits">—</output></div>
      <div class="box bet">
        <button type="button" id="bet-down" aria-label="${t('betDown')}">−</button>
        <div><span>${t('bet')}</span><output id="bet">—</output></div>
        <button type="button" id="bet-up" aria-label="${t('betUp')}">+</button>
      </div>
      <div class="box"><span>${t('win')}</span><output id="win">0</output></div>
      <div class="buttons">
        <button type="button" id="info" class="round">${t('info')}</button>
        <button type="button" id="max" class="round">${t('maxBet')}</button>
        <button type="button" id="auto" class="round">${t('auto')}</button>
        <button type="button" id="start" class="start">${t('start')}</button>
      </div>
    </footer>
    <div id="overlay" role="dialog" aria-modal="true" aria-labelledby="pay-title" hidden></div>
  </div>
  <p id="rotate">${i18n.t('slots.rotate')}</p>`

const $ = <T extends Element>(selector: string) => root.querySelector(selector) as T
const reelsEl = $<HTMLDivElement>('#reels')
const linesSvg = $<SVGSVGElement>('#paylines')
const message = $<HTMLParagraphElement>('#message')
const overlay = $<HTMLDivElement>('#overlay')
const stage = $<HTMLDivElement>('#stage')

// The stage keeps its design size (16:9, or 9:16 held upright) and is scaled to the window.
function fit() {
  const upright = innerHeight > innerWidth * 1.15
  stage.classList.toggle('upright', upright)
  const [w, h] = upright ? [720, 1280] : [1280, 720]
  const scale = Math.min(innerWidth / w, innerHeight / h)
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`
}
addEventListener('resize', fit)
fit()

let cellId = 0
function cell(symbol: string): HTMLDivElement {
  const el = document.createElement('div')
  el.className = 'cell'
  el.dataset.symbol = symbol
  el.innerHTML = symbolSvg(symbol, `s${cellId++}`)
  return el
}

/** Draws a column: `symbols` top to bottom (the visible rows at the end of a spin). */
function drawReel(reel: number, symbols: string[]) {
  const column = reelsEl.children[reel] as HTMLDivElement
  const strip = column.firstElementChild as HTMLDivElement
  strip.replaceChildren(...symbols.map(cell))
  strip.style.transition = 'none'
  strip.style.transform = 'translateY(0)'
}

function randomSymbols(n: number): string[] {
  const pool = layout.symbols.filter((s) => s !== layout.wild || layout.wild_mode !== 'expanding')
  return Array.from({ length: n }, () => pool[Math.floor(Math.random() * pool.length)]!)
}

/** Spins every reel and stops them left to right on the server's screen. */
async function roll(grid: string[][]) {
  // One row's height in layout pixels (the stage's scaling doesn't change it).
  const rowPx = (reelsEl.firstElementChild as HTMLDivElement).clientHeight / layout.rows
  await Promise.all(
    grid.map(
      (column, reel) =>
        new Promise<void>((done) => {
          const extra = still ? 0 : 14 + reel * 5
          const strip = (reelsEl.children[reel] as HTMLDivElement).firstElementChild as HTMLDivElement
          // The result on top, random symbols below: the strip slides down until the result shows.
          strip.replaceChildren(...[...column, ...randomSymbols(extra)].map(cell))
          strip.style.transition = 'none'
          strip.style.transform = `translateY(-${extra * rowPx}px)`
          strip.parentElement!.classList.toggle('rolling', extra > 0)
          void strip.offsetHeight
          const ms = still ? 0 : 700 + reel * 220
          strip.style.transition = `transform ${ms}ms cubic-bezier(.2,.1,.15,1.04)`
          strip.style.transform = 'translateY(0)'
          setTimeout(() => {
            strip.parentElement!.classList.remove('rolling')
            while (strip.children.length > layout.rows) strip.lastElementChild?.remove()
            done()
          }, ms + 30)
        }),
    ),
  )
}

/** The mini reels (Egypt): they flicker while the reels spin and stop with them on the server's three multipliers. */
async function rollMini(result: number[], reelsStopped: Promise<void>) {
  const values = layout.mini
  if (!values || result.length === 0) return
  const boxes = [...$('#mini').children] as HTMLElement[]
  $('#mini').classList.remove('hit')
  let n = 0
  const flicker = still
    ? 0
    : setInterval(() => {
        n += 1
        boxes.forEach((box, i) => (box.textContent = `×${values[(n + i) % values.length]}`))
      }, 90)
  await reelsStopped
  clearInterval(flicker)
  boxes.forEach((box, i) => (box.textContent = `×${result[i]}`))
  $('#mini').classList.toggle('hit', new Set(result).size === 1)
}

function cellAt(reel: number, row: number): HTMLDivElement | null {
  const strip = (reelsEl.children[reel] as HTMLDivElement | undefined)?.firstElementChild
  return (strip?.children[row] as HTMLDivElement | undefined) ?? null
}

function clearWins() {
  linesSvg.replaceChildren()
  for (const el of reelsEl.querySelectorAll('.cell')) el.classList.remove('lit', 'dim')
}

function drawLine(index: number, colour: string) {
  const rows = layout.lines[index]!
  const w = 100 / layout.cols
  const h = 100 / layout.rows
  const points = rows.map((row, reel) => `${(reel + 0.5) * w},${(row + 0.5) * h}`).join(' ')
  const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
  poly.setAttribute('points', points)
  poly.setAttribute('stroke', colour)
  linesSvg.append(poly)
}

/** Waits, unless the player skips the free games. */
function pause(ms: number) {
  if (skipFree) return Promise.resolve()
  return new Promise<void>((done) => {
    const timer = setTimeout(done, ms)
    wake = () => {
      clearTimeout(timer)
      done()
    }
  })
}

/** Shows the round's free games one after another, adding up the win; the base screen's win is already shown. */
async function playFree(round: Round, bet: number) {
  if (!round.free) return
  const label = $('#lines-label')
  let total = round.freeGames ?? 0
  let sum = round.totalWin - round.free.totalWin
  won = Math.floor(bet * sum + 1e-9) // what the screen that won the free games paid itself
  inFree = true
  skipFree = false
  say(t('freeWon', { games: total }), true)
  stage.classList.add('free')
  render()
  await pause(still || total <= 3 ? 1200 : 2200) // a few games come often: a short announcement
  for (const [index, spin] of round.free.spins.entries()) {
    if (skipFree) break
    label.textContent = t('freeCount', { game: index + 1, games: total })
    say('')
    clearWins()
    await roll(spin.grid)
    if (spin.expanded.length) await expand(spin.expanded)
    showWins(spin)
    sum += spin.totalWin
    won = Math.floor(bet * sum + 1e-9)
    if (spin.freeGames) {
      total += spin.freeGames
      say(t('freeMore', { games: spin.freeGames }), true)
    }
    render()
    await pause(spin.freeGames ? 1500 : spin.totalWin > 0 ? 900 : 250)
  }
  inFree = false
  stage.classList.remove('free')
  label.textContent = t('lines', { count: layout.lines.length })
}

/** The expanding wild: the reel turns wild from top to bottom before the wins are counted. */
async function expand(reels: number[]) {
  for (const reel of reels) {
    for (let row = 0; row < layout.rows; row++) {
      const el = cellAt(reel, row)
      if (el && el.dataset.symbol !== layout.wild) {
        el.replaceWith(Object.assign(cell(layout.wild!), { className: 'cell grown' }))
      }
    }
    if (!still) await new Promise((r) => setTimeout(r, 220))
  }
}

function showWins(round: Round) {
  clearWins()
  const lit = new Set<string>()
  round.lineWins.forEach((win, i) => {
    drawLine(win.line, LINE_COLOURS[i % LINE_COLOURS.length]!)
    for (const [reel, row] of win.positions) lit.add(`${reel}:${row}`)
  })
  for (const [reel, row] of round.scatterWin?.positions ?? []) lit.add(`${reel}:${row}`)
  if (lit.size === 0) return
  for (let reel = 0; reel < layout.cols; reel++) {
    for (let row = 0; row < layout.rows; row++) {
      cellAt(reel, row)?.classList.add(lit.has(`${reel}:${row}`) ? 'lit' : 'dim')
    }
  }
}

function render() {
  const bet = bets[betIndex]!
  $('#credits').textContent = fishkas(balance)
  $('#bet').textContent = fishkas(bet)
  $('#win').textContent = fishkas(won)
  $('#auto').classList.toggle('on', autoLeft > 0)
  $<HTMLButtonElement>('#auto').textContent = autoLeft > 0 ? String(autoLeft) : t('auto')
  for (const id of ['#bet-down', '#bet-up', '#max', '#info']) $<HTMLButtonElement>(id).disabled = busy || autoLeft > 0
  $<HTMLButtonElement>('#start').disabled = busy && autoLeft === 0 && !inFree
  $<HTMLButtonElement>('#start').textContent = inFree ? t('skip') : autoLeft > 0 ? t('stop') : t('start')
}
const say = (text: string, win = false) => {
  message.textContent = text
  message.classList.toggle('win', win)
}

async function play() {
  if (busy) return
  const bet = bets[betIndex]!
  if (balance < bet) {
    autoLeft = 0
    if (!tellLowBalance()) say(t('lowBalance'))
    render()
    return
  }
  busy = true
  won = 0
  say('')
  clearWins()
  render()
  try {
    const dealt = await spin<Round>(GAME, bet)
    // The bet leaves the credits at once; a win is added after it has been shown (HayBet item 17).
    balance = dealt.balance - dealt.win
    render()
    const stopped = roll(dealt.round.grid)
    await rollMini(dealt.round.mini ?? [], stopped)
    await stopped
    if (dealt.round.expanded.length) await expand(dealt.round.expanded)
    showWins(dealt.round)
    await playFree(dealt.round, bet)
    won = dealt.win
    if (dealt.win > 0) {
      const times = dealt.round.multiplier ?? 1
      say(times > 1 ? t('wonTimes', { amount: fishkas(dealt.win), times }) : t('won', { amount: fishkas(dealt.win) }), true)
    }
    render()
    const token = ++settling
    await settleWin(balance, dealt.balance, (value) => {
      if (token !== settling) return
      balance = value
      render()
    })
  } catch (error) {
    autoLeft = 0
    const failed = error as HouseError
    if (typeof failed.balance === 'number') balance = failed.balance
    say(failed.message)
  } finally {
    busy = false
    inFree = false
    render()
  }
  if (autoLeft > 0) {
    autoLeft -= 1
    render()
    if (autoLeft > 0) setTimeout(() => void play(), won > 0 ? 900 : 350)
  }
}

/** How the scatters give free games: one each, any number of them, or so many for so many. */
function freeRule(): string {
  const awards = layout.free?.awards ?? []
  if (awards.length > 1 && awards.every((games, i) => games === i + 1)) return t('freeEach')
  if (awards.length === 1) return t('freeAny', { games: awards[0] })
  return awards.map((games, i) => (games > 0 ? t('freeRule', { scatters: i + 1, games }) : '')).join(' ')
}

function payTable() {
  const rows = layout.symbols
    .map((name, i) => ({ name, pays: layout.line_pay[i] ?? [] }))
    .filter(({ pays, name }) => pays.some((p) => p > 0) || name === layout.scatter || name === layout.scatter2 || name === layout.wild)
  const line = (pays: number[]) =>
    pays
      .map((p, i) => (p > 0 ? `<li><b>${i + 1}×</b> ${p}</li>` : ''))
      .reverse()
      .join('')
  overlay.innerHTML = `
    <button type="button" class="close" aria-label="${t('close')}">×</button>
    <h2 id="pay-title">${layout.title}</h2>
    <div class="pays">${rows
      .map(({ name, pays }) => {
        const special =
          name === layout.scatter
            ? layout.scatter_pay.some((p) => p > 0)
              ? `<p>${t('scatterRule')}</p><ul>${line(layout.scatter_pay)}</ul>`
              : `<p>${freeRule()}</p>`
            : name === layout.scatter2
              ? `<p>${t('scatter2Rule')}</p><ul>${line(layout.scatter2_pay ?? [])}</ul>`
              : name === layout.wild
              ? `<p>${t(layout.free?.wild_only ? 'wildFree' : layout.wild_mode === 'expanding' ? 'wildExpanding' : 'wildSubstitute')}</p>${pays.some((p) => p > 0) ? `<ul>${line(pays)}</ul>` : ''}`
              : `<ul>${line(pays)}</ul>`
        return `<div class="pay"><span class="icon">${symbolSvg(name, `p-${name}`)}</span><div>${special}</div></div>`
      })
      .join('')}</div>
    ${layout.fill ? `<p class="rules">${t({ left: 'fillLeft', center: 'fillCenter', all: 'fillAll' }[layout.fill.from])}</p><div class="fill-icons">${layout.fill.symbols.map((name) => `<span class="icon">${symbolSvg(name, `f-${name}`)}</span>`).join('')}</div>` : ''}
    ${layout.free ? `<p class="rules">${layout.scatter_pay.some((p) => p > 0) ? freeRule() : ''} ${t('freeAgain')}</p>` : ''}
    ${layout.mini ? `<p class="rules">${t('miniRule', { times: layout.mini.map((m) => `×${m}`).join(', ') })}</p>` : ''}
    <p class="rules">${t('rules', { lines: layout.lines.length })}</p>`
  overlay.hidden = false
  overlay.querySelector<HTMLButtonElement>('.close')?.focus()
  overlay.querySelector('.close')?.addEventListener('click', () => {
    overlay.hidden = true
  })
}

function bindButtons() {
  $('#start').addEventListener('click', () => {
    if (inFree) {
      skipFree = true
      wake?.()
      return
    }
    if (autoLeft > 0) {
      autoLeft = 0
      render()
      return
    }
    void play()
  })
  $('#bet-down').addEventListener('click', () => {
    betIndex = Math.max(0, betIndex - 1)
    render()
  })
  $('#bet-up').addEventListener('click', () => {
    betIndex = Math.min(bets.length - 1, betIndex + 1)
    render()
  })
  $('#max').addEventListener('click', () => {
    betIndex = bets.length - 1
    render()
  })
  $('#auto').addEventListener('click', () => {
    if (autoLeft > 0) {
      autoLeft = 0
      render()
      return
    }
    autoLeft = 10
    render()
    void play()
  })
  $('#info').addEventListener('click', payTable)
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape') overlay.hidden = true
    if (event.code === 'Space' && !event.repeat && overlay.hidden) {
      event.preventDefault()
      $<HTMLButtonElement>('#start').click()
    }
  })
}

async function boot() {
  try {
    const session = (await openGame(GAME)) as Awaited<ReturnType<typeof openGame>> & { layout?: Layout }
    if (!session.layout) throw new HouseError(t('unavailable'))
    layout = session.layout
    bets = session.bets.length ? session.bets : [10]
    balance = session.balance
  } catch (error) {
    say((error as Error).message)
    return
  }
  document.title = layout.title
  $('#title').textContent = layout.title
  $('#lines-label').textContent = t('lines', { count: layout.lines.length })
  stage.style.setProperty('--cols', String(layout.cols))
  stage.style.setProperty('--rows', String(layout.rows))
  if (layout.mini) {
    $<HTMLDivElement>('#mini').hidden = false
    $('#mini').replaceChildren(...layout.mini.map((m) => Object.assign(document.createElement('b'), { textContent: `×${m}` })))
  }
  linesSvg.setAttribute('viewBox', '0 0 100 100')
  linesSvg.setAttribute('preserveAspectRatio', 'none')
  for (let reel = 0; reel < layout.cols; reel++) {
    const column = document.createElement('div')
    column.className = 'reel'
    column.append(Object.assign(document.createElement('div'), { className: 'strip' }))
    reelsEl.append(column)
  }
  // A cell's height in layout pixels: the reel's height shared by its rows (set once the grid exists).
  const sizeCells = () =>
    reelsEl.style.setProperty('--cell', `${(reelsEl.firstElementChild as HTMLDivElement).clientHeight / layout.rows}px`)
  sizeCells()
  addEventListener('resize', sizeCells)
  for (let reel = 0; reel < layout.cols; reel++) drawReel(reel, randomSymbols(layout.rows))
  bindButtons()
  render()
}

void boot()
