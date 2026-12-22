import { $ } from '../core/dom.js'
import { opts } from '../core/options.js'
import { write } from '../core/storage.js'
import { controls } from '../input/state.js'

function cameraName() {
  return opts.cockpit ? 'Салон' : opts.hood ? 'Капот' : 'За машиной'
}
function cameraHint() {
  const button = $('camera'),
    label = 'Сменить вид · ' + cameraName()
  button.title = label + ' · C'
  button.setAttribute('aria-label', label)
}
function cameraMode() {
  if (opts.cockpit) {
    opts.cockpit = false
    opts.hood = false
  } else if (!opts.hood) opts.hood = true
  else {
    opts.cockpit = true
    opts.hood = false
  }
  controls.look = controls.lookY = controls.aimX = controls.aimY = 0
  controls.drag = null
  write('options', opts)
  cameraHint()
}

export { cameraHint, cameraMode, cameraName }
