import { initSound, syncMusic, tone } from '../audio/mixer.js'
import { $ } from '../core/dom.js'
import { write } from '../core/storage.js'
import { isChill, session } from './session.js'
import { reset } from './simulation.js'
import { updateCars } from './traffic.js'
import { controls } from '../input/state.js'
import { gfx } from '../render/context.js'
import { hud } from '../ui/hud.js'
import { panel, syncTraffic, ui } from '../ui/menus.js'
import { recording, stopVideo } from '../ui/recording.js'

function toggleTraffic() {
  if (!isChill()) return
  gfx.spray.uniforms.cleared.value = session.clock
  session.chillTraffic = !session.chillTraffic
  write('chillTraffic', session.chillTraffic)
  syncTraffic()
  updateCars(0, session.chillTraffic)
  if (session.state === 'pause') panel()
}
function start(spawn = 0) {
  initSound()
  stopVideo()
  session.state = 'play'
  session.hidden = false
  session.sub = ''
  reset(typeof spawn === 'number' && isChill() ? spawn : 0)
  syncMusic(true)
  ui()
  tone(481, 0.19)
  hud()
}
function home() {
  session.training = false
  stopVideo()
  session.state = 'home'
  session.hidden = false
  session.sub = ''
  syncMusic()
  reset()
  ui()
}
function pause() {
  if (session.state !== 'play') return
  controls.keys = {}
  controls.drag = null
  session.state = 'pause'
  session.hidden = false
  syncMusic()
  if (recording.rec?.state === 'recording') recording.rec.pause()
  for (let b of $('touch').children) b.classList.remove('down')
  ui()
}
function resume() {
  session.sub = ''
  session.state = 'play'
  initSound()
  syncMusic()
  if (recording.rec?.state === 'paused') recording.rec.resume()
  ui()
}
function back() {
  if (session.sub) {
    session.sub = ''
    ui()
  } else if (session.state === 'play') pause()
  else if (session.state === 'pause') resume()
  else if (session.state === 'finish') home()
}
function openPanel(n) {
  session.sub = n
  $('panel').scrollTop = 0
  ui()
}

export { back, home, openPanel, pause, resume, start, toggleTraffic }
