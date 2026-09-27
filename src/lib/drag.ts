import { createSignal, type Accessor } from 'solid-js'

export interface DragState {
  color: number
  x: number
  y: number
  overSlot: number | null
}

interface DragOptions {
  onDrop: (slot: number, color: number) => void
  onTap: (color: number) => void
}

const DRAG_THRESHOLD = { mouse: 5, touch: 10, pen: 8 } as const

export function createColorDrag(opts: DragOptions): {
  drag: Accessor<DragState | null>
  start: (e: PointerEvent, color: number) => void
} {
  const [drag, setDrag] = createSignal<DragState | null>(null)
  let startX = 0
  let startY = 0
  let threshold: number = DRAG_THRESHOLD.mouse
  let pendingColor = -1
  let dragging = false
  let active = false

  const slotAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest('[data-slot]')
    return el ? Number(el.getAttribute('data-slot')) : null
  }

  const cleanup = () => {
    active = false
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
  }

  const onMove = (e: PointerEvent) => {
    if (!active) return
    if (!dragging) {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) <= threshold) return
      dragging = true
    }
    setDrag({
      color: pendingColor,
      x: e.clientX,
      y: e.clientY,
      overSlot: slotAt(e.clientX, e.clientY),
    })
  }

  const onUp = (e: PointerEvent) => {
    if (!active) return
    const wasDragging = dragging
    const color = pendingColor
    cleanup()
    setDrag(null)
    if (color === -1) return
    if (wasDragging) {
      const slot = slotAt(e.clientX, e.clientY)
      if (slot !== null) opts.onDrop(slot, color)
    } else {
      opts.onTap(color)
    }
  }

  const start = (e: PointerEvent, color: number) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    active = true
    dragging = false
    pendingColor = color
    startX = e.clientX
    startY = e.clientY
    threshold = DRAG_THRESHOLD[e.pointerType as keyof typeof DRAG_THRESHOLD] ?? 8
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  return { drag, start }
}
