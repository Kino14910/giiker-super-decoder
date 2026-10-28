import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js'
import { COLORS, generatePassword, levelConfig, scoreGuess, type Attempt } from '~/lib/game'
import { createColorDrag } from '~/lib/drag'
import { sfx, setMuted } from '~/lib/sound'
import {
  clearGame,
  emptyStats,
  loadGame,
  loadStats,
  saveGame,
  saveStats,
  type Stats,
} from '~/lib/storage'
import ColorPalette from './ColorPalette'
import GameBoard from './GameBoard'
import Tutorial from './Tutorial'

type Status = 'playing' | 'won' | 'lost'

function formatTime(sec: number) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
}

function AnswerRow(props: { secret: number[] }) {
  return (
    <div class='flex justify-center gap-2'>
      <For each={props.secret}>
        {color => (
          <div
            class='w-10 h-10 rounded-lg shadow-md animate-pop'
            style={{ 'background-color': COLORS[color].hex }}
            title={`${COLORS[color].label}色`}
          />
        )}
      </For>
    </div>
  )
}

function Confetti() {
  const pieces = Array.from({ length: 48 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 1.5,
    duration: 2.5 + Math.random() * 2,
    hex: COLORS[i % COLORS.length].hex,
    size: 6 + Math.random() * 8,
    rotate: Math.random() * 360,
  }))
  return (
    <div class='pointer-events-none fixed inset-0 overflow-hidden z-40' aria-hidden='true'>
      <For each={pieces}>
        {p => (
          <div
            class='absolute top-[-5%] rounded-sm animate-confetti'
            style={{
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: `${p.size * 0.5}px`,
              'background-color': p.hex,
              'animation-delay': `${p.delay}s`,
              'animation-duration': `${p.duration}s`,
              transform: `rotate(${p.rotate}deg)`,
            }}
          />
        )}
      </For>
    </div>
  )
}

export default function MastermindGame() {
  const [ready, setReady] = createSignal(false)
  const [level, setLevel] = createSignal(1)
  const cfg = createMemo(() => levelConfig(level()))
  const [secret, setSecret] = createSignal<number[]>(generatePassword(cfg()))
  const [guess, setGuess] = createSignal<(number | null)[]>(Array(cfg().slots).fill(null))
  const [history, setHistory] = createSignal<Attempt[]>([])
  const [status, setStatus] = createSignal<Status>('playing')
  const [elapsed, setElapsed] = createSignal(0)
  const [stats, setStats] = createSignal<Stats>(emptyStats())
  const [newBest, setNewBest] = createSignal(false)

  const playing = () => status() === 'playing'

  const drag = createColorDrag({
    onDrop: (slot, color) => placeColor(slot, color),
    onTap: color => pickColor(color),
  })

  const startLevel = (n: number) => {
    const c = levelConfig(n)
    setLevel(n)
    setSecret(generatePassword(c))
    setGuess(Array(c.slots).fill(null))
    setHistory([])
    setStatus('playing')
    setElapsed(0)
    setNewBest(false)
    clearGame()
  }

  const placeColor = (slot: number, color: number) => {
    if (!playing() || color < 0 || color >= cfg().colorCount) return
    const g = [...guess()]
    g[slot] = color
    setGuess(g)
    sfx.place()
    if (g.every(c => c !== null)) setTimeout(submit, 400)
  }

  const pickColor = (color: number) => {
    if (!playing()) return
    const slot = guess().indexOf(null)
    if (slot !== -1) placeColor(slot, color)
  }

  const clearSlot = (slot: number) => {
    if (!playing()) return
    const g = [...guess()]
    if (g[slot] === null) return
    g[slot] = null
    setGuess(g)
    sfx.clear()
  }

  const clearLast = () => {
    const g = guess()
    for (let i = g.length - 1; i >= 0; i--) {
      if (g[i] !== null) {
        clearSlot(i)
        return
      }
    }
  }

  const submit = () => {
    if (!playing() || guess().some(c => c === null)) return
    const g = guess() as number[]
    const { exact, colorOnly } = scoreGuess(secret(), g)
    const h = [...history(), { guess: g, exact, colorOnly }]
    setHistory(h)
    if (exact === cfg().slots) {
      const prevBest = stats().best[level()]
      const isBest = prevBest === undefined || h.length < prevBest
      setNewBest(isBest)
      const s = {
        ...stats(),
        wins: stats().wins + 1,
        streak: stats().streak + 1,
        best: isBest ? { ...stats().best, [level()]: h.length } : stats().best,
      }
      setStats(s)
      setStatus('won')
      clearGame()
      sfx.win()
    } else if (h.length >= cfg().maxAttempts) {
      setStats({ ...stats(), losses: stats().losses + 1, streak: 0 })
      setStatus('lost')
      clearGame()
      sfx.lose()
    } else {
      setGuess(Array(cfg().slots).fill(null))
      sfx.submit()
    }
  }

  const toggleMute = () => {
    const s = { ...stats(), muted: !stats().muted }
    setStats(s)
    setMuted(s.muted)
    if (!s.muted) sfx.place()
  }

  onMount(() => {
    const s = loadStats()
    setStats(s)
    setMuted(s.muted)

    const saved = loadGame()
    if (saved) {
      setLevel(saved.level)
      setSecret(saved.secret)
      setGuess(saved.guess)
      setHistory(saved.history)
      setElapsed(saved.elapsed)
    }
    setReady(true)

    const timer = setInterval(() => {
      if (playing()) setElapsed(e => e + 1)
    }, 1000)
    onCleanup(() => clearInterval(timer))

    const onKey = (e: KeyboardEvent) => {
      if (!playing() || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key >= '1' && e.key <= '8') {
        const c = Number(e.key) - 1
        if (c < cfg().colorCount) pickColor(c)
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault()
        clearLast()
      }
    }
    window.addEventListener('keydown', onKey)
    onCleanup(() => window.removeEventListener('keydown', onKey))
  })

  createEffect(() => {
    if (!ready()) return
    saveStats(stats())
  })

  let saveTimer: ReturnType<typeof setTimeout> | undefined
  createEffect(() => {
    if (!ready() || status() !== 'playing') return
    const snapshot = {
      level: level(),
      secret: secret(),
      guess: guess(),
      history: history(),
      elapsed: elapsed(),
    }
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => saveGame(snapshot), 300)
  })

  const currentBest = () => stats().best[level()]

  return (
    <div class='min-h-screen bg-linear-to-br from-gray-50 to-blue-50 py-6 sm:py-8 px-3 sm:px-4'>
      <div class='max-w-2xl mx-auto space-y-5 sm:space-y-6'>
        <header class='text-center'>
          <h1 class='text-3xl md:text-4xl font-bold text-gray-800'>Mastermind 猜色游戏</h1>
          <p class='text-xs sm:text-sm text-gray-500 mt-2'>
            拖拽（支持触屏）或点击填入颜色，填满自动判定；点击槽位取消；键盘 1-8 选色、Backspace 撤销。
          </p>
        </header>

        <Show
          when={ready()}
          fallback={
            <div class='bg-white rounded-xl shadow-lg p-16 flex items-center justify-center'>
              <div class='inline-block h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-500' />
              <span class='ml-3 text-gray-500'>加载存档中…</span>
            </div>
          }
        >
          <div class='bg-white rounded-xl shadow-lg p-4 sm:p-6 space-y-5 sm:space-y-6'>
            <div class='flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200'>
              <div class='flex items-center gap-3'>
                <div class='text-xl font-bold text-blue-600'>第 {level()} 关</div>
                <div class='flex flex-wrap gap-1.5 text-xs'>
                  <span class='px-2 py-1 bg-gray-100 rounded-full text-gray-600'>
                    {cfg().slots} 槽位
                  </span>
                  <span class='px-2 py-1 bg-gray-100 rounded-full text-gray-600'>
                    {cfg().colorCount} 颜色
                  </span>
                  <span class='px-2 py-1 bg-gray-100 rounded-full text-gray-600'>
                    {cfg().allowDuplicates ? '可重复' : '不重复'}
                  </span>
                  <span class='px-2 py-1 bg-gray-100 rounded-full text-gray-600'>
                    {cfg().maxAttempts} 次
                  </span>
                </div>
              </div>

              <div class='flex items-center gap-2 text-sm text-gray-500'>
                <span class='tabular-nums font-mono' aria-live='polite'>
                  {formatTime(elapsed())}
                </span>
                <Show when={currentBest() !== undefined}>
                  <span class='text-xs px-2 py-1 bg-amber-50 text-amber-600 rounded-full'>
                    最佳 {currentBest()} 次
                  </span>
                </Show>
                <Show when={stats().streak > 1}>
                  <span class='text-xs px-2 py-1 bg-green-50 text-green-600 rounded-full'>
                    连胜 {stats().streak}
                  </span>
                </Show>
                <button
                  type='button'
                  onClick={toggleMute}
                  class='w-9 h-9 rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300'
                  aria-label={stats().muted ? '取消静音' : '静音'}
                  title={stats().muted ? '取消静音' : '静音'}
                >
                  {stats().muted ? '🔇' : '🔊'}
                </button>
                <button
                  type='button'
                  onClick={() => startLevel(level())}
                  class='px-3 h-9 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300'
                  title='重开本关'
                >
                  重开
                </button>
                <Tutorial />
              </div>
            </div>

            <ColorPalette
              colorCount={cfg().colorCount}
              disabled={!playing()}
              onPointerPick={(e, color) => playing() && drag.start(e, color)}
              onKeyPick={pickColor}
            />

            <GameBoard
              cfg={cfg()}
              guess={guess()}
              history={history()}
              playing={playing()}
              overSlot={drag.drag()?.overSlot ?? null}
              onPlace={placeColor}
              onClear={clearSlot}
            />
          </div>
        </Show>
      </div>

      <Show when={drag.drag()}>
        {d => (
          <div
            class='fixed z-50 pointer-events-none rounded-full shadow-2xl -translate-x-1/2 -translate-y-1/2 scale-110 opacity-90 animate-pop'
            style={{
              left: `${d().x}px`,
              top: `${d().y}px`,
              width: '2.75rem',
              height: '2.75rem',
              'background-color': COLORS[d().color].hex,
            }}
            aria-hidden='true'
          />
        )}
      </Show>

      <Show when={status() === 'won'}>
        <Confetti />
        <div class='fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-fade-in p-4'>
          <div class='bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center space-y-5 animate-pop-in'>
            <div class='text-5xl animate-bounce'>🎉</div>
            <h2 class='text-2xl font-bold text-green-600'>恭喜破解密码！</h2>
            <p class='text-gray-600'>
              第 {level()} 关 · {history().length} 次尝试 · {formatTime(elapsed())}
              <Show when={newBest()}>
                <span class='ml-2 px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded-full font-semibold'>
                  新纪录！
                </span>
              </Show>
            </p>
            <AnswerRow secret={secret()} />
            <div class='flex gap-3 justify-center pt-2'>
              <button
                type='button'
                onClick={() => startLevel(level() + 1)}
                class='px-5 py-2.5 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg shadow transition-all hover:scale-105 active:scale-95'
              >
                下一关
              </button>
              <button
                type='button'
                onClick={() => startLevel(level())}
                class='px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg transition-all hover:scale-105 active:scale-95'
              >
                重玩本关
              </button>
            </div>
          </div>
        </div>
      </Show>

      <Show when={status() === 'lost'}>
        <div class='fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-fade-in p-4'>
          <div class='bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center space-y-5 animate-lose-in'>
            <div class='text-5xl'>😞</div>
            <h2 class='text-2xl font-bold text-red-500'>挑战失败</h2>
            <p class='text-gray-600'>正确答案是：</p>
            <AnswerRow secret={secret()} />
            <div class='flex gap-3 justify-center pt-2'>
              <button
                type='button'
                onClick={() => startLevel(level())}
                class='px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg shadow transition-all hover:scale-105 active:scale-95'
              >
                重新开始
              </button>
              <button
                type='button'
                onClick={() => startLevel(1)}
                class='px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg transition-all hover:scale-105 active:scale-95'
              >
                回到第 1 关
              </button>
            </div>
          </div>
        </div>
      </Show>
    </div>
  )
}
