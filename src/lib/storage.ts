import { levelConfig, type Attempt } from './game'

const GAME_KEY = 'mastermind:game:v2'
const STATS_KEY = 'mastermind:stats:v1'

export interface SavedGame {
  level: number
  secret: number[]
  guess: (number | null)[]
  history: Attempt[]
  elapsed: number
}

export interface Stats {
  best: Record<number, number>
  wins: number
  losses: number
  streak: number
  muted: boolean
}

export const emptyStats = (): Stats => ({
  best: {},
  wins: 0,
  losses: 0,
  streak: 0,
  muted: false,
})

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max

const isColorList = (v: unknown, len: number, colors: number, dup: boolean): v is number[] =>
  Array.isArray(v) &&
  v.length === len &&
  v.every(c => isInt(c, 0, colors - 1)) &&
  (dup || new Set(v).size === v.length)

const isAttempt = (v: unknown, len: number, colors: number): v is Attempt => {
  if (!v || typeof v !== 'object') return false
  const a = v as Partial<Attempt>
  return (
    Array.isArray(a.guess) &&
    a.guess.length === len &&
    a.guess.every(c => isInt(c, 0, colors - 1)) &&
    isInt(a.exact, 0, len) &&
    isInt(a.colorOnly, 0, len) &&
    a.exact + a.colorOnly <= len
  )
}

export function loadGame(): SavedGame | null {
  try {
    const raw = localStorage.getItem(GAME_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Partial<SavedGame>
    if (!isInt(s.level, 1, 9999)) return null
    const cfg = levelConfig(s.level)
    if (!isColorList(s.secret, cfg.slots, cfg.colorCount, cfg.allowDuplicates)) return null
    if (
      !Array.isArray(s.guess) ||
      s.guess.length !== cfg.slots ||
      !s.guess.every(c => c === null || isInt(c, 0, cfg.colorCount - 1))
    ) {
      return null
    }
    if (
      !Array.isArray(s.history) ||
      s.history.length >= cfg.maxAttempts ||
      !s.history.every(a => isAttempt(a, cfg.slots, cfg.colorCount)) ||
      !isInt(s.elapsed, 0, Number.MAX_SAFE_INTEGER)
    ) {
      return null
    }
    return s as SavedGame
  } catch {
    return null
  }
}

export function saveGame(s: SavedGame) {
  try {
    localStorage.setItem(GAME_KEY, JSON.stringify(s))
  } catch {}
}

export function clearGame() {
  try {
    localStorage.removeItem(GAME_KEY)
  } catch {}
}

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(STATS_KEY)
    if (!raw) return emptyStats()
    const s = JSON.parse(raw) as Partial<Stats>
    return {
      best: s.best && typeof s.best === 'object' && !Array.isArray(s.best) ? s.best : {},
      wins: isInt(s.wins, 0, Number.MAX_SAFE_INTEGER) ? s.wins : 0,
      losses: isInt(s.losses, 0, Number.MAX_SAFE_INTEGER) ? s.losses : 0,
      streak: isInt(s.streak, 0, Number.MAX_SAFE_INTEGER) ? s.streak : 0,
      muted: s.muted === true,
    }
  } catch {
    return emptyStats()
  }
}

export function saveStats(s: Stats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(s))
  } catch {}
}
