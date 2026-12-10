import { atom, read, update } from 'claude-code'
import type { Engine, Register, SessionRateLimit } from 'claude-code'

import type { Meter } from '../types'

// Clawd, the Claude Code mascot, as pixel art: 22×6 pixels, drawn 2×2 per cell (11 cells × 3 rows).
// Keys: O body, o shade, l shine, E eyes, K blush, g glasses, Z sweat, C cup, B coffee, S steam, '.' empty.
const HEAD = '...OOOllOOOOOOO...'
const ROW1 = (eyes: string) => `...OO${eyes}OOOOOO${eyes}OO...`
const ARMS = '.OOOOKOOOOOOKOOOO.'
const BELLY = '...oOOOOOOOOOOo...'
const LEGS = '....o.o....o.o....'
const LEGS2 = '.....o.o..o.o.....'
const EMPTY = '..................'
const pose = (rows: string[], cup: [number, number, string][] = []) => {
  const g = rows.map(r => r + '....')
  for (const [r, c, s] of cup) g[r] = g[r]!.slice(0, c) + s + g[r]!.slice(c + s.length)
  return g
}
const IDLE = pose([HEAD, ROW1('E'), ARMS, BELLY, LEGS, EMPTY])
const BLINK = pose([HEAD, ROW1('o'), ARMS, BELLY, LEGS, EMPTY])
const WAVE = pose([HEAD, '.O' + ROW1('E').slice(2, 16) + 'O.', '..OOOKOOOOOOKOOO..', BELLY, LEGS, EMPTY])
const STEP = pose([HEAD, ROW1('E'), ARMS, BELLY, LEGS2, EMPTY])
export const FRAMES = [IDLE, IDLE, IDLE, BLINK, IDLE, IDLE, WAVE, IDLE, WAVE, IDLE, STEP, IDLE, STEP, IDLE]

// Coffee break: cup in hand (steam wiggles), sip, eyes closed, put it down.
const LOW: [number, number, string][] = [[2, 17, 'OCBBC'], [3, 18, 'CCCC'], [4, 18, '.CC.']]
// Sip: the cup tipped against the face, raised by the arm from below (a tall narrow cup beside the head read as a raised finger).
const UP: [number, number, string][] = [[0, 15, 'CCC'], [1, 14, 'CCCC'], [2, 14, 'CCOO'], [3, 14, 'OO']]
const HOLD1 = pose(IDLE.map(r => r.slice(0, 18)), [[0, 18, '.S..'], [1, 18, '..S.'], ...LOW])
const HOLD2 = pose(IDLE.map(r => r.slice(0, 18)), [[0, 18, '..S.'], [1, 18, '.S..'], ...LOW])
const SIP = pose(BLINK.map(r => r.slice(0, 18)), UP) // eyes closed while drinking
const BLISS = pose(BLINK.map(r => r.slice(0, 18)), [[0, 18, '.S..'], [1, 18, '..S.'], ...LOW]) // cup down, still savoring
const COFFEE = [HOLD1, HOLD2, HOLD1, HOLD2, SIP, BLISS, BLISS, SIP, HOLD1, HOLD2]
const COFFEE_EVERY = 75 // ticks of 400ms: one break every 30s
const SKILL_COLOR = '#A78BFA'

export const SAD_AFTER = 3 // consecutive failed tool calls

export const wearsGlasses = (model: string, sad: boolean) => !sad && model.toLowerCase().includes('sonnet')

export function clawd(f: number, model = '', stressed = false, busy = false, sad = false): string[] {
  const t = f % COFFEE_EVERY
  const start = COFFEE_EVERY - COFFEE.length
  // Working: feet shuffle every tick, no coffee. Waiting: the idle routine.
  const g = [...(busy ? (f % 2 ? STEP : IDLE) : t >= start ? COFFEE[t - start]! : FRAMES[f % FRAMES.length]!)]
  const eyes = g[1]!, cheeks = g[2]!
  const open = eyes[5] === 'E'
  // Droopy: eyes slide down into the blush. Glasses (Sonnet): blue lenses over open eyes.
  if (sad && open) { g[1] = eyes.replace(/E/g, 'O'); g[2] = cheeks.replace(/K/g, 'E') }
  else if (open && wearsGlasses(model, sad)) g[1] = eyes.slice(0, 4) + 'gg' + eyes.slice(6, 12) + 'gg' + eyes.slice(14)
  if (stressed) { const r = f % 2, row = g[r]!; g[r] = row.slice(0, 1) + 'Z' + row.slice(2) } // sweat drop
  return g
}

const BODY_PALETTE = { O: '#D97757', o: '#A8553B', l: '#F2A585', E: '#2B1D16', K: '#F08A8A', g: '#6A9BCC', Z: '#7FB2E5', C: '#F4EADF', B: '#6B4226', S: '#9AA0A6' }
const SKILL_PALETTE = { ...BODY_PALETTE, O: SKILL_COLOR, o: '#7C5FD6', l: '#C9B8FF' }
export const clawdPalette = (skill: boolean): Record<string, string> => (skill ? SKILL_PALETTE : BODY_PALETTE)

// One hat per model family, two variants that alternate.
const HATS: [string, string, string[]][] = [
  ['opus', '#E5B53D', [' ▗▲▲▲▲▲▖ ', ' ▗▲▲▲▲▲▖ ']], // crown
  ['sonnet', '#6A9BCC', ['   ♪ ♫   ', '  ♫   ♪  ']], // music
  ['haiku', '#E58FB0', ['   ❀ ✿   ', '   ✿ ❀   ']], // flowers
  ['fable', '#7FB77E', ['   ✦ ✧   ', '   ✧ ✦   ']], // sparkles
  ['mythos', '#9A7FD1', ['  ✧ ✦ ✧  ', '  ✦ ✧ ✦  ']], // stars
  ['gpt', '#10A37F', ['   {·}   ', '   {•}   ']], // braces
  ['gemini', '#4285F4', ['   ✦ ✦   ', '   ✧ ✧   ']], // twins
]

// One hat per skill family; replaces the model's hat while the skill runs.
const SKILL_HATS: [RegExp, string, string[]][] = [
  [/caveman/, '#A0703C', ['  ^ ^ ^  ', '  ^^ ^^  ']], // rocks
  [/codex|ejecutar/, '#10A37F', ['  </>    ', '  < />  ']], // code
  [/review|audit|simplify|verif/, '#E5B53D', ['  Q   Q  ', '   Q Q   ']], // magnifiers
  [/brainstorm|plan|grill|research/, '#E5B53D', ['  ~*~*~  ', '  *~*~*  ']], // ideas
  [/plugin|skill|config|keybind/, '#9AA0A6', ['  { } { }', '  {} {}  ']], // tools
]

export function skillHat(skill: string, f: number): { line: string; color: string } {
  const found = SKILL_HATS.find(([re]) => re.test(skill.toLowerCase()))
  return found
    ? { line: found[2][f % 2].padEnd(9), color: found[1] }
    : { line: (f % 2 ? '   ✦ ✧   ' : '   ✧ ✦   '), color: SKILL_COLOR }
}

export function hat(model: string, f: number): { line: string; color?: string } {
  const found = HATS.find(([name]) => model.toLowerCase().includes(name))
  if (!found) return { line: '         ' }
  return { line: found[2][f % 2], color: found[1] }
}

// December: a Santa hat, cone drooping right with shine and shade, small ball pompom, white brim on the head.
// Holidays, local time: Christmas Dec 1–26, New Year Dec 27–Jan 2, normal from Jan 3.
export function season(d: Date): 'xmas' | 'newyear' | undefined {
  const m = d.getMonth(), day = d.getDate()
  if (m === 11) return day <= 26 ? 'xmas' : 'newyear'
  if (m === 0 && day <= 2) return 'newyear'
  return undefined
}
// Every word the band shows, per language (the `language` option).
export const TEXT = {
  en: {
    thinking: 'thinking', waiting: 'waiting', last: 'last', week: 'wk',
    errors: (n: number) => `${n} errors in a row`,
    agents: (n: number) => `${n} ${n === 1 ? 'agent' : 'agents'}`,
    ctxAlert: (p: number) => `⚠ Context almost full: consider /compact (${p}%)`,
    fiveAlert: (p: number) => `⚠ 5-hour limit at ${p}%`,
    weekAlert: (p: number) => `⚠ Weekly limit at ${p}%`,
    newYear: (y: number) => `✦ Happy New Year ${y} ✦`,
  },
  es: {
    thinking: 'pensando', waiting: 'esperando', last: 'último', week: 'sem',
    errors: (n: number) => `${n} errores seguidos`,
    agents: (n: number) => `${n} ${n === 1 ? 'agente' : 'agentes'}`,
    ctxAlert: (p: number) => `⚠ Contexto casi lleno: considera /compact (${p}%)`,
    fiveAlert: (p: number) => `⚠ Límite de 5 horas al ${p}%`,
    weekAlert: (p: number) => `⚠ Límite semanal al ${p}%`,
    newYear: (y: number) => `✦ Feliz Año Nuevo ${y} ✦`,
  },
}
export type Lang = keyof typeof TEXT
export const newYearLabel = (d: Date, lang: Lang = 'en') => TEXT[lang].newYear(d.getFullYear() + (d.getMonth() === 11 ? 1 : 0))
export type Seg = { text: string; color?: string; bg?: string }

// Keys that draw a whole cell as one symbol instead of pixels.
const GLYPHS: Record<string, string> = { '*': '●', X: '✦', x: '✧', F: '✿', f: '❀' }
const QUAD: Record<number, string> = { 0: ' ', 8: '▘', 4: '▝', 2: '▖', 1: '▗', 12: '▀', 3: '▄', 10: '▌', 5: '▐', 9: '▚', 6: '▞', 14: '▛', 13: '▜', 11: '▙', 7: '▟', 15: '█' }

// Draws a pixel grid 2×2 pixels per cell with quadrant blocks. A cell holds at most two colors
// (fg and bg), or one color next to empty pixels; extra colors merge into the most common one.
export function quadRows(grid: string[], palette: Record<string, string>): Seg[][] {
  const rows: Seg[][] = []
  for (let r = 0; r < grid.length; r += 2) {
    const segs: Seg[] = []
    for (let c = 0; c < grid[r]!.length; c += 2) {
      const px = [grid[r]![c], grid[r]![c + 1], grid[r + 1]?.[c], grid[r + 1]?.[c + 1]].map(k => (k && palette[k] ? k : '.'))
      const count = new Map<string, number>()
      for (const k of px) if (k !== '.') count.set(k, (count.get(k) ?? 0) + 1)
      const keep = [...count].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, px.includes('.') ? 1 : 2)
      let cell: Seg = { text: ' ' }
      const glyph = px.find(k => GLYPHS[k])
      if (glyph) cell = { text: GLYPHS[glyph]!, color: palette[glyph] } // a whole cell drawn as one symbol
      else if (keep.length) {
        const [fg, bg] = keep
        const mask = px.reduce((m, k, i) => m | ((k === fg || (k !== '.' && k !== bg)) ? 8 >> i : 0), 0)
        cell = { text: QUAD[mask]!, color: palette[fg!], ...(bg ? { bg: palette[bg] } : {}) }
      }
      const last = segs[segs.length - 1]
      if (last && last.color === cell.color && last.bg === cell.bg) last.text += cell.text
      else segs.push(cell)
    }
    rows.push(segs)
  }
  return rows
}

// Moves a #rrggbb color toward black (k < 1) or white (k > 1).
export function shade(hex: string, k: number): string {
  const ch = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const out = ch.map(v => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)))
  return '#' + out.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')
}

// Holiday hats take the model's color so each model still looks its own; Opus and unknown models keep classic red.
const HOLIDAY_RED = '#D93B3B'
export const holidayColor = (model: string) => {
  const found = HATS.find(([name]) => model.toLowerCase().includes(name))
  return !found || found[0] === 'opus' ? HOLIDAY_RED : found[1]
}

// Everyday hats in pixel art, 2 frames each (they swap every tick), centered over the head (pixel cols 3-14).
const MODEL_HATS: [string, string[][], Record<string, string>][] = [
  ['opus', [['....Y...YY...Y..X.....', '....YY.YYYY.YY........', '....YYYYYYYYYY........', '....YrYYbbYYrY........'], ['..X.Y...YY...Y........', '....YY.YYYY.YY........', '....YYYYYYYYYY........', '....YrYYbbYYrY........']],
    { Y: '#E5B53D', r: '#C0392B', b: '#6A9BCC', X: '#FFF3C4' }], // crown with gems and a glint
  ['sonnet', [['......BB..............', '......B.....bb........', '.....BB.....b.........', '...........bb.........'], ['............bb........', '......BB....b.........', '......B....bb.........', '.....BB...............']],
    { B: '#6A9BCC', b: '#A9C8E8' }], // two notes bobbing
  ['haiku', [['...p..................', '...............p......', '....F...f...F.........', '......gg..gg..........'], ['................p.....', '..p...................', '....f...F...f.........', '......gg..gg..........']],
    { F: '#E58FB0', f: '#F5C2D6', g: '#7FB77E', p: '#F5C2D6' }], // flower crown, petals drifting
  ['fable', [['....X.......x.........', '...............d......', '........x.............', '...d..................'], ['.d..x.......X.........', '......................', '........X.....d.......', '......................']],
    { X: '#7FB77E', x: '#B5DDB4', d: '#7FB77E' }], // twinkling sparkles
  ['mythos', [['..X.....Mm....x.......', '.......MMMm...........', '......MMMMMm..........', '...MMMMMMMMMMMm.......'], ['..x.....Mm....X.......', '.......MMMm...........', '......MMMMMm..........', '...MMMMMMMMMMMm.......']],
    { M: '#9A7FD1', m: '#6E58A8', X: '#E5B53D', x: '#E5B53D' }], // wizard hat and stars
  ['gpt', [['.....PPPPPPPP.........', '........PP............', '......TTTTTT..........', '....TTTWTTWTTT........'], ['.......PPPP...........', '........PP............', '......TTTTTT..........', '....TTTWTTWTTT........']],
    { P: '#E5B53D', T: '#10A37F', W: '#FFFFFF' }], // propeller beanie, spinning
  ['gemini', [['.....G................', '....GGG...............', '.....G......V.........', '......................'], ['......................', '.....G......V.........', '...........VVV........', '............V.........']],
    { G: '#4285F4', V: '#9A7FD1' }], // twin stars taking turns
]
export function modelHat(model: string, f: number): Seg[][] | undefined {
  const found = MODEL_HATS.find(([name]) => model.toLowerCase().includes(name))
  return found && quadRows(found[1][f % 2]!, found[2])
}

// Puts single pixels (snow, confetti) on a grid: [row, col, key].
const sprinkle = (grid: string[], dots: [number, number, string][]) =>
  grid.map((row, r) => dots.filter(([dr]) => dr === r).reduce((acc, [, c, k]) => acc.slice(0, c) + k + acc.slice(c + 1), row))

// Santa: folds (D) and shine (L) on the cone, holly (h) on the brim, small ball pompom, snow drifting down on the sides.
const SNOW: [number, number, string][][] = [
  [[0, 20, 's'], [2, 0, 's']],
  [[1, 21, 's'], [3, 1, 's']],
  [[2, 20, 's'], [0, 1, 's']],
]
export const santaHat = (model: string, f: number) => {
  const c = holidayColor(model)
  return quadRows(
    sprinkle(['.......LRRRRDD........', '.....RLLRRRRDRDD......', '..RRRRRRRRRRRRRRDD*...', '..hhWWWWWWWWWWWW......'], SNOW[f % SNOW.length]!),
    { R: c, D: shade(c, 0.7), L: shade(c, 1.35), W: '#FFFFFF', '*': '#FFFFFF', h: '#3F9E4D', s: '#E8F1FF' },
  )
}

// Party hat: diagonal stripes in the model's color and white, gold tip, confetti that swaps every tick.
// The cone is centered over Clawd's head (pixel cols 3-14).
const CONFETTI: [number, number, string][][] = [
  [[0, 3, 'c'], [0, 14, 'Y'], [1, 16, 'p'], [2, 18, 'c'], [3, 1, 'Y']],
  [[0, 0, 'p'], [0, 15, 'c'], [1, 18, 'Y'], [2, 1, 'c'], [3, 17, 'p']],
]
export const partyHat = (model: string, f: number) => quadRows(
  sprinkle(['........YY............', '.......AAAW...........', '......AWAWAW..........', '.....AWAWAWAW.........'], CONFETTI[f % 2]!),
  { A: holidayColor(model), W: '#FFFFFF', Y: '#E5B53D', p: '#F08AC0', c: '#7FD1E5' },
)

const frame = atom({ plugin: 'spark-meter', key: 'frame' } as const, 0)
const meter = atom({ plugin: 'spark-meter', key: 'meter' } as const, { model: '' })

export function bar(percent: number | undefined, width = 10): string {
  if (percent === undefined) return '—'
  const p = Math.max(0, Math.min(100, percent))
  const full = Math.round((p / 100) * width)
  return `${'━'.repeat(full)}${'─'.repeat(width - full)} ${Math.round(p)}%`
}

const pick = (limits: SessionRateLimit[], kind: string) =>
  limits.find(l => l.kind === kind)?.percentUsed
const resetOf = (limits: SessionRateLimit[], kind: string) =>
  limits.find(l => l.kind === kind)?.resetsAt

// "1h20m", "3d4h", "<1m"; empty when unknown or already past.
export function countdown(iso: string | undefined, nowMs: number): string {
  const ms = iso ? Date.parse(iso) - nowMs : NaN
  if (!(ms > 0)) return ''
  const min = Math.floor(ms / 60000)
  if (min < 1) return '<1m'
  if (min < 60) return `${min}m`
  if (min < 1440) return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}m`
  return `${Math.floor(min / 1440)}d${Math.floor((min % 1440) / 60)}h`
}

// 0 = fine, 85 = warn, 95 = critical.
export const alertLevel = (p: number | undefined) => (p === undefined ? 0 : p >= 95 ? 95 : p >= 85 ? 85 : 0)

const resetLabel = (iso: string | undefined, now: number) => {
  const c = countdown(iso, now)
  return c && `↻${c}`
}

// 950 -> "950", 12_300 -> "12.3k", 4_560_000 -> "4.56M"
export function tokensLabel(n: number | undefined): string {
  if (n === undefined) return ''
  // ~: an approximation (see README: what it leaves out).
  if (n < 1000) return `~${n} tok`
  if (n < 1e6) return `~${(n / 1000).toFixed(n < 1e4 ? 2 : 1)}k tok`
  return `~${(n / 1e6).toFixed(2)}M tok`
}

// 42_000 -> "42s", 125_000 -> "2m05s", 3_725_000 -> "1h02m"
export function duration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s`
  return `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`
}

// `git status --porcelain=v1 -b` -> "main ✎3 ↑1"; empty when not a repo.
export function gitLabel(out: string): string {
  const [head, ...rest] = out.trim().split('\n')
  if (!head?.startsWith('## ')) return ''
  const branch = head.slice(3).replace(/^No commits yet on /, '').split('...')[0].split(' ')[0]
  const dirty = rest.filter(Boolean).length
  const ahead = head.match(/ahead (\d+)/)?.[1]
  return `${branch}${dirty ? ` ✎${dirty}` : ''}${ahead ? ` ↑${ahead}` : ''}`
}

async function refreshGit($: Engine) {
  const r = await $.process.run(['git', 'status', '--porcelain=v1', '-b'], { timeoutMs: 5000 }).catch(() => undefined)
  const git = r && r.exitCode === 0 ? gitLabel(r.stdout) : ''
  await update($, meter, m => (m.git === git ? m : { ...m, git }))
}

// Narrow terminals drop the extras instead of cutting the line.
export function layout(columns: number) {
  return {
    resets: columns >= 120,
    cost: columns >= 100,
    git: columns >= 100,
    effortGauge: columns >= 80,
    barWidth: columns >= 100 ? 10 : columns >= 80 ? 6 : 4,
  }
}

// MCP tools read mcp__server__tool; show the last segment.
export const toolLabel = (tool: string) => tool.split('__').pop() || tool

export function toolsLabel(tools: string[] | undefined): string {
  if (!tools?.length) return ''
  return tools.length === 1 ? toolLabel(tools[0]) : `${toolLabel(tools[0])} +${tools.length - 1}`
}

// ~: the engine's own list-price estimate, not the bill.
export const money = (usd: number | undefined) => (usd === undefined ? '' : `~$${usd.toFixed(2)}`)

async function refresh($: Engine) {
  const [model, usage] = await Promise.all([$.session.model(), $.session.usage()])
  const next: Meter = {
    model,
    context: usage.context.percent,
    fiveHour: pick(usage.rateLimits, 'five_hour'),
    weekly: pick(usage.rateLimits, 'seven_day'),
    fiveHourReset: resetOf(usage.rateLimits, 'five_hour'),
    weeklyReset: resetOf(usage.rateLimits, 'seven_day'),
    cost: usage.cost?.usd,
  }
  await update($, meter, m => ({ ...m, ...next }))
}

const LEVELS = ['low', 'medium', 'high', 'xhigh', 'max']

const EFFORT_COLORS: Record<string, string> = {
  low: 'gray', medium: 'green', high: 'yellow', xhigh: '#E5843D', max: 'red',
}
export const effortColor = (effort?: string) => EFFORT_COLORS[effort ?? '']

// Thought bubbles beside Clawd's head: more effort, bigger bubbles.
export function bubble(effort: string | undefined, f: number): string {
  const b: Record<string, string> = {
    low: f % 4 < 2 ? 'z' : 'zZ',
    medium: '°',
    high: '°o',
    xhigh: '°oO',
    max: f % 2 ? '°oO✽' : '°oO✻',
  }
  return ` ${b[effort ?? ''] ?? ''}`.padEnd(5)
}

export const parseEffort = (text?: string) =>
  text?.match(/effort level to (low|medium|high|xhigh|max)\b/i)?.[1].toLowerCase()

export function effortGauge(effort: string): string {
  const n = LEVELS.indexOf(effort) + 1
  return n === 0 ? effort : `${'●'.repeat(n)}${'○'.repeat(5 - n)} ${effort}`
}

export const register: Register = (on, options) => {
  const useTokens = options.costUnit === 'tokens'
  const forced = options.season // auto | xmas | newyear | normal: lets you preview a season any day
  const lang: Lang = options.language === 'es' ? 'es' : 'en'
  const t = TEXT[lang]
  const warned: Record<string, number> = {}
  // /effort has no getter: read the level off its output ("Set effort level to high ...").
  on('command.run', { command: 'effort' }, async ($, e, next) => {
    const ran = await next(e)
    const effort = parseEffort(ran.text)
    if (effort) await update($, meter, m => ({ ...m, effort }))
    return ran
  })

  on('session.start', async ($, e, next) => {
    const ran = await next(e)
    await refresh($)
    await refreshGit($)
    $.clock.every(400, async () => {
      await update($, frame, f => (f + 1) % (COFFEE_EVERY * FRAMES.length))
      // /model fires no event: poll the name, write only on change.
      const model = await $.session.model()
      if (model !== (await read($, meter)).model) await update($, meter, m => ({ ...m, model }))
      const agents = (await $.agent.list()).filter(a => a.status === 'running' || a.status === 'pending').length
      if (agents !== ((await read($, meter)).agents ?? 0)) await update($, meter, m => ({ ...m, agents }))
    })
    return ran
  })

  // Effort has no getter: read it off each main-loop request.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined && e.effort !== undefined) {
      const effort = String(e.effort)
      if (effort !== (await read($, meter)).effort) await update($, meter, m => ({ ...m, effort }))
    }
    return yield* next(e)
  })

  // Main-loop turn state: working vs waiting for the person.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      const turnStart = await $.clock.now()
      await update($, meter, m => ({ ...m, busy: true, turnStart }))
    }
    return next(e)
  })

  // Tools running right now (parallel calls stack).
  on('tool.call', async ($, e, next) => {
    await update($, meter, m => ({ ...m, tools: [...(m.tools ?? []), e.tool] }))
    try {
      const result = await next(e)
      const errors = result.isError ? ((await read($, meter)).errors ?? 0) + 1 : 0
      await update($, meter, m => ({ ...m, errors }))
      return result
    } finally {
      await update($, meter, m => {
        const tools = [...(m.tools ?? [])]
        const at = tools.indexOf(e.tool)
        if (at >= 0) tools.splice(at, 1)
        return { ...m, tools }
      })
    }
  })

  // Skill in use: Clawd turns purple and shows its name until the turn ends.
  // Fires for /name and the Skill tool alike.
  on('skill.prompt', async ($, e, next) => {
    await update($, meter, m => ({ ...m, skill: e.skill }))
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const u = e.usage
    const used = u ? u.input_tokens + u.output_tokens + u.cache_creation_input_tokens : 0
    // Subagent turns count toward tokens too; only the main loop ends "busy".
    await update($, meter, m => ({
      ...m,
      tokens: (m.tokens ?? 0) + used,
      ...(e.agentId === undefined ? { busy: false, skill: undefined, tools: [], lastTurnMs: e.durationMs } : {}),
    }))
    await refreshGit($) // the turn likely changed files
    return next(e)
  })

  // Model can change via /model; usage pushes here after each turn.
  on('session.measure', async ($, e, next) => {
    await refresh($)
    const readings: [string, (p: number) => string, number | undefined][] = [
      ['ctx', t.ctxAlert, e.context.percent],
      ['five_hour', t.fiveAlert, pick(e.rateLimits, 'five_hour')],
      ['seven_day', t.weekAlert, pick(e.rateLimits, 'seven_day')],
    ]
    for (const [key, alert, p] of readings) {
      const level = alertLevel(p)
      // Toast only when a window climbs to a higher level; falling back re-arms it.
      if (level > (warned[key] ?? 0)) {
        $.ui.toast(alert(Math.round(p!)))
      }
      warned[key] = level
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const m = await read($, meter)
    const f = await read($, frame)
    const now = await $.clock.now()
    const L = layout(e.props.bodyColumns ?? e.viewport?.columns ?? 120)
    const sad = (m.errors ?? 0) >= SAD_AFTER
    const single = (x: { line: string; color?: string }): Seg[][] => [[{ text: x.line, color: x.color }]]
    const today = new Date(now)
    const holiday = forced === 'xmas' || forced === 'newyear' ? forced : forced === 'normal' ? undefined : season(today)
    const hats = m.skill ? single(skillHat(m.skill, f))
      : holiday === 'xmas' ? santaHat(m.model, f)
      : holiday === 'newyear' ? partyHat(m.model, f)
      : modelHat(m.model, f) ?? single(hat(m.model, f))
    const costText = useTokens ? tokensLabel(m.tokens) : money(m.cost)
    const stressed = [m.context, m.fiveHour, m.weekly].some(p => alertLevel(p) > 0)
    const color = (p?: number) => (p === undefined ? undefined : p >= 90 ? 'red' : p >= 70 ? 'yellow' : 'green')

    return (
      <Box gap={2}>
        <Box flexDirection="column">
          {/* mono: the app, VS Code and mobile draw proportional text unless asked, which breaks the pixel art */}
          {hats.map(row => (
            <Text mono>
              {row.map(seg => <Text color={seg.color} backgroundColor={seg.bg}>{seg.text}</Text>)}
            </Text>
          ))}
          {quadRows(clawd(f, m.model, stressed, m.busy, sad), clawdPalette(!!m.skill)).map((row, i) => (
            <Text mono>
              {row.map(seg => <Text color={seg.color} backgroundColor={seg.bg}>{seg.text}</Text>)}
              <Text color={effortColor(m.effort)}>{i === 0 ? bubble(m.effort, f) : '     '}</Text>
            </Text>
          ))}
        </Box>
        <Box flexDirection="column">
          {hats.map((_, i) => (i === 0 && holiday === 'newyear' ? <Text color="#E5B53D" bold>{newYearLabel(today, lang)}</Text> : <Text> </Text>))}
          <Box gap={2}>
            <Text color={hat(m.model, f).color ?? '#D97757'} bold>{m.model || 'Claude'}</Text>
            {m.effort && L.effortGauge && <Text>effort <Text color={effortColor(m.effort) ?? '#D97757'}>{effortGauge(m.effort)}</Text></Text>}
            {m.skill && <Text color={SKILL_COLOR} bold>{f % 2 ? '✦' : '✧'} {m.skill}</Text>}
            {m.busy
              ? <Text color="green">{['◐', '◓', '◑', '◒'][f % 4]} {toolsLabel(m.tools) || t.thinking} ⏱ {duration(now - (m.turnStart ?? now))}</Text>
              : <Text dimColor>○ {t.waiting}{m.lastTurnMs !== undefined ? ` · ${t.last} ${duration(m.lastTurnMs)}` : ''}</Text>}
            {sad && <Text color="red">✖ {t.errors(m.errors ?? 0)}</Text>}
            {L.git && !!m.git && <Text color="#7FB77E">⎇ {m.git}</Text>}
            {!!m.agents && <Text color="#6A9BCC">◈ {t.agents(m.agents)}</Text>}
          </Box>
          <Box gap={2}>
            <Text>ctx <Text color={color(m.context)}>{bar(m.context, L.barWidth)}</Text></Text>
            <Text>5h <Text color={color(m.fiveHour)}>{bar(m.fiveHour, L.barWidth)}</Text>{L.resets && <Text dimColor> {resetLabel(m.fiveHourReset, now)}</Text>}</Text>
            <Text>{t.week} <Text color={color(m.weekly)}>{bar(m.weekly, L.barWidth)}</Text>{L.resets && <Text dimColor> {resetLabel(m.weeklyReset, now)}</Text>}</Text>
            {L.cost && costText && <Text color="#A0703C">{costText}</Text>}
          </Box>
        </Box>
      </Box>
    )
  })
}
