import { grad, halo } from '../core/canvas.js'
import { abs, clamp } from '../core/math.js'
import { gfx } from './context.js'

const weather = {
  streaks: [],
  drops: [],
  sweep: 0,
  autoSweep: 0,
}
function lens(c, s, p) {
  let q = ((s % 2500) + 2500) % 2500,
    t = q >= 900 && q < 1300
  c.save()
  c.globalCompositeOperation = 'screen'
  let col = t ? '#ff8b38' : '#9dbafa'
  c.fillStyle = grad(c, 0, 0, 0, gfx.H * 0.44, col + (t ? '29' : '1c'), col + '08', col + '00')
  c.fillRect(0, 0, gfx.W, gfx.H * 0.44)
  let f = clamp(1 - abs(((s + 28) % 40) - 17) / 12)
  if (f > 0.001) {
    c.globalAlpha = f
    for (let side of [-1, 1])
      halo(c, gfx.W * (0.5 + side * 0.42), 0.03 * gfx.H, 0.47 * gfx.H, t ? '#ffab492e' : '#ffe6c921')
  }
  c.restore()
}

export { lens, weather }
