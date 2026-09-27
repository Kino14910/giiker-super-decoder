let ctx: AudioContext | null = null
let muted = false

export function setMuted(m: boolean) {
  muted = m
}

function beep(freq: number, dur = 0.08, type: OscillatorType = 'sine', delay = 0) {
  if (muted) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.08, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + dur)
  } catch {}
}

export const sfx = {
  place: () => beep(520, 0.07),
  clear: () => beep(320, 0.07),
  submit: () => beep(440, 0.1, 'triangle'),
  win: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.18, 'triangle', i * 0.12)),
  lose: () => [392, 330, 262].forEach((f, i) => beep(f, 0.2, 'sine', i * 0.15)),
}
