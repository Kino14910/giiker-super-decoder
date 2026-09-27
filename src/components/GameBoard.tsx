import { For, Show } from 'solid-js'
import { COLORS, type Attempt, type LevelConfig } from '~/lib/game'

interface Props {
  cfg: LevelConfig
  guess: (number | null)[]
  history: Attempt[]
  playing: boolean
  overSlot: number | null
  onPlace: (slot: number, color: number) => void
  onClear: (slot: number) => void
}

function Pegs(props: { exact: number; colorOnly: number; total: number; animate?: boolean }) {
  return (
    <div class='grid grid-cols-2 gap-1 w-max content-center'>
      <For each={Array.from({ length: props.total }, (_, i) => i)}>
        {i => (
          <div
            class={`w-3.5 h-3.5 rounded-full border ${props.animate ? 'animate-pop' : ''} ${
              i < props.exact
                ? 'bg-green-500 border-green-600'
                : i < props.exact + props.colorOnly
                  ? 'bg-blue-500 border-blue-600'
                  : 'bg-gray-200 border-gray-300'
            }`}
            style={props.animate ? { 'animation-delay': `${i * 90}ms` } : {}}
            title={
              i < props.exact
                ? '颜色和位置都正确'
                : i < props.exact + props.colorOnly
                  ? '颜色正确但位置错误'
                  : '不匹配'
            }
          />
        )}
      </For>
    </div>
  )
}

function Slots(props: { values: (number | null)[]; size?: 'md' | 'sm' }) {
  const cls = () => (props.size === 'sm' ? 'w-8 h-8' : 'w-10 h-10 sm:w-12 sm:h-12')
  return (
    <div class='flex gap-1.5 sm:gap-2'>
      <For each={props.values}>
        {color => (
          <div
            class={`${cls()} rounded-lg ${
              color === null
                ? 'bg-gray-100 border-2 border-dashed border-gray-300'
                : 'shadow-md'
            }`}
            style={color !== null ? { 'background-color': COLORS[color].hex } : {}}
            aria-label={color !== null ? `${COLORS[color].label}色` : '空槽位'}
          />
        )}
      </For>
    </div>
  )
}

export default function GameBoard(props: Props) {
  const emptyRows = () =>
    Math.max(0, props.cfg.maxAttempts - props.history.length - (props.playing ? 1 : 0))

  return (
    <div class='space-y-2'>
      <div class='flex flex-wrap justify-between gap-2 text-xs sm:text-sm text-gray-500 px-1'>
        <span>
          已猜 {props.history.length} / {props.cfg.maxAttempts} 次
        </span>
        <span class='flex items-center gap-3'>
          <span class='flex items-center gap-1'>
            <span class='inline-block w-3 h-3 rounded-full bg-green-500' />
            位置正确
          </span>
          <span class='flex items-center gap-1'>
            <span class='inline-block w-3 h-3 rounded-full bg-blue-500' />
            仅颜色正确
          </span>
        </span>
      </div>

      <For each={props.history}>
        {(attempt, index) => (
          <div
            class={`flex items-center justify-center gap-3 sm:gap-4 p-2.5 bg-gray-50 rounded-lg ${
              index() === props.history.length - 1 ? 'animate-rise' : ''
            }`}
          >
            <span class='w-5 text-xs text-gray-400 text-right font-mono'>{index() + 1}</span>
            <Slots values={attempt.guess} size='sm' />
            <Pegs
              exact={attempt.exact}
              colorOnly={attempt.colorOnly}
              total={props.cfg.slots}
              animate={index() === props.history.length - 1}
            />
          </div>
        )}
      </For>

      <Show when={props.playing}>
        <div class='flex flex-wrap items-center justify-center gap-3 sm:gap-4 p-3 bg-blue-50 rounded-lg border-2 border-blue-200'>
          <div class='flex gap-1.5 sm:gap-2'>
            <For each={props.guess}>
              {(color, index) => (
                <div
                  role='button'
                  tabIndex={0}
                  data-slot={index()}
                  onClick={() => color !== null && props.onClear(index())}
                  onKeyDown={e => {
                    if ((e.key === 'Delete' || e.key === 'Backspace') && color !== null)
                      props.onClear(index())
                  }}
                  class={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg transition-all duration-150 cursor-pointer flex items-center justify-center text-gray-400 font-semibold ${
                    color !== null
                      ? 'shadow-md hover:opacity-70 hover:scale-95 animate-pop'
                      : 'bg-white border-2 border-dashed hover:bg-blue-100'
                  } ${
                    props.overSlot === index()
                      ? 'ring-2 ring-blue-500 ring-offset-2 scale-110 border-blue-400'
                      : color === null
                        ? 'border-gray-300 hover:border-blue-400'
                      : ''
                  }`}
                  style={color !== null ? { 'background-color': COLORS[color].hex } : {}}
                  title={color !== null ? '点击取消该颜色' : '拖拽颜色到此处'}
                  aria-label={
                    color !== null
                      ? `第 ${index() + 1} 槽：${COLORS[color].label}色，点击取消`
                      : `第 ${index() + 1} 槽：空，可拖入颜色`
                  }
                >
                  {color === null && index() + 1}
                </div>
              )}
            </For>
          </div>
        </div>
      </Show>

      <For each={Array.from({ length: emptyRows() })}>
        {() => (
          <div class='flex items-center justify-center gap-3 sm:gap-4 p-2.5 opacity-40'>
            <span class='w-5' />
            <Slots values={Array(props.cfg.slots).fill(null)} size='sm' />
            <Pegs exact={0} colorOnly={0} total={props.cfg.slots} />
          </div>
        )}
      </For>
    </div>
  )
}
