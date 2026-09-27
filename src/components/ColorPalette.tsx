import { For } from 'solid-js'
import { COLORS } from '~/lib/game'

interface Props {
  colorCount: number
  disabled: boolean
  onPointerPick: (e: PointerEvent, color: number) => void
  onKeyPick: (color: number) => void
}

export default function ColorPalette(props: Props) {
  return (
    <div class='flex flex-wrap justify-center gap-3'>
      <For each={Array.from({ length: props.colorCount }, (_, i) => i)}>
        {color => (
          <div class='flex flex-col items-center gap-1'>
            <button
              type='button'
              onPointerDown={e => {
                e.preventDefault()
                props.onPointerPick(e, color)
              }}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  props.onKeyPick(color)
                }
              }}
              disabled={props.disabled}
              class='w-11 h-11 rounded-full shadow-md transition-all duration-150 hover:scale-110 hover:shadow-lg active:scale-95 cursor-grab active:cursor-grabbing disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-400 select-none touch-none'
              style={{ 'background-color': COLORS[color].hex }}
              aria-label={`${COLORS[color].label}色，拖到槽位或点击填入`}
              title={`${COLORS[color].label}色`}
            />
            <span class='text-[10px] text-gray-400 font-mono hidden sm:block'>{color + 1}</span>
          </div>
        )}
      </For>
    </div>
  )
}
