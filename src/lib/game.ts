// 顺序按色相差异最大化排列：任意前 N 个颜色都尽量分散（4 色 = 红黄蓝绿）
export const COLORS = [
  { name: 'red', label: '红', hex: '#ef4444' },
  { name: 'yellow', label: '黄', hex: '#eab308' },
  { name: 'blue', label: '蓝', hex: '#3b82f6' },
  { name: 'green', label: '绿', hex: '#22c55e' },
  { name: 'purple', label: '紫', hex: '#a855f7' },
  { name: 'orange', label: '橙', hex: '#f97316' },
  { name: 'cyan', label: '青', hex: '#06b6d4' },
  { name: 'pink', label: '粉', hex: '#ec4899' },
] as const

export interface LevelConfig {
  slots: number
  colorCount: number
  allowDuplicates: boolean
  maxAttempts: number
  possibilities: number
}

export interface Attempt {
  guess: number[]
  exact: number
  colorOnly: number
}

/*
 * 难度模型：Mastermind 的难度 ≈ 解空间信息量 log2|Ω| 与猜测预算的比值，
 * 即"每次猜测平均必须获得多少比特信息"。|Ω| = C^L（可重复）或 P(C,L)（不可重复）。
 * 递增手段：每 3 关 +1 槽位，每 2 关 +1 颜色（上限 8），第 4 关起允许重复颜色
 * （解空间由排列变为笛卡尔积，且反馈更难解读）；同时每关提高 bits/次 的预算系数，
 * 使"信息量/猜测次数"随关卡单调上升——猜解效率要求越来越高，难度平滑递增。
 */
export function levelConfig(level: number): LevelConfig {
  const slots = 4 + Math.floor((level - 1) / 3)
  const colorCount = Math.min(4 + Math.floor((level - 1) / 2), COLORS.length)
  const allowDuplicates = level >= 4
  const possibilities = allowDuplicates
    ? colorCount ** slots
    : Array.from({ length: slots }, (_, i) => colorCount - i).reduce((a, b) => a * b, 1)
  const bitsPerAttempt = 1.0 + 0.22 * level
  const maxAttempts = Math.min(
    12,
    Math.max(5, Math.ceil(Math.log2(possibilities) / bitsPerAttempt)),
  )
  return { slots, colorCount, allowDuplicates, maxAttempts, possibilities }
}

export function generatePassword(cfg: LevelConfig): number[] {
  const pool = Array.from({ length: cfg.colorCount }, (_, i) => i)
  if (cfg.allowDuplicates) {
    return Array.from({ length: cfg.slots }, () => pool[Math.floor(Math.random() * pool.length)])
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, cfg.slots)
}

export function scoreGuess(secret: readonly number[], guess: readonly number[]) {
  let exact = 0
  const secretRest: number[] = []
  const guessRest: number[] = []
  for (let i = 0; i < secret.length; i++) {
    if (guess[i] === secret[i]) exact++
    else {
      secretRest.push(secret[i])
      guessRest.push(guess[i])
    }
  }
  let colorOnly = 0
  for (const c of guessRest) {
    const idx = secretRest.indexOf(c)
    if (idx !== -1) {
      colorOnly++
      secretRest.splice(idx, 1)
    }
  }
  return { exact, colorOnly }
}
