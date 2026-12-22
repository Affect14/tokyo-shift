import { soundUpdate } from '../audio/mixer.js'
import { $ } from '../core/dom.js'
import { clamp, max } from '../core/math.js'
import { opts } from '../core/options.js'
import { timing } from '../core/timing.js'
import { session } from './session.js'
import { stepFrame } from './simulation.js'
import { render, resize } from '../render/renderer.js'
import { hud } from '../ui/hud.js'
import { capture } from '../ui/recording.js'

function startLoop() {
  let last = performance.now(),
    perf = 0,
    count = 0,
    previous = '',
    lastDraw = 0
  function loop(t) {
    requestAnimationFrame(loop)
    timing.delta = clamp((t - last) * 0.001, 0, 0.1)
    last = t
    timing.uiTime += timing.delta
    if (session.state === 'play') {
      stepFrame(timing.delta)
      hud()
    } else {
      $('flash').style.opacity = 0
    }
    soundUpdate()
    if (
      session.state !== 'play' &&
      t - lastDraw < (session.state === 'home' ? 58 : 180) &&
      previous === session.state
    )
      return
    previous = session.state
    lastDraw = t
    timing.frame++
    render()
    capture()
    if (opts.quality === 'auto' && session.state === 'play' && timing.frame > 5) {
      perf += timing.delta
      count++
      if (count >= 30) {
        if (perf > 1.04 && timing.quality > 0.56) {
          timing.quality = max(0.53, timing.quality * 0.8)
          resize()
        }
        perf = count = 0
      }
    }
  }
  requestAnimationFrame(loop)
}

export { startLoop }
