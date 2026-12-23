import { powertrain } from '../vehicles/powertrain.js'
import { opts } from '../core/options.js'
import { previewEngine, stopPreview } from '../audio/mixer.js'
import { $ } from '../core/dom.js'
import { clamp } from '../core/math.js'
import { write } from '../core/storage.js'
import { paintCar, selectCar } from '../vehicles/garage.js'
import { exterior, paints, palette, selection } from '../vehicles/selection.js'

function applyFinish() {
  const [name, hex] = palette[paints[+selection.rx]]
  const specs = powertrain(selection.rx)
  $('engineCode').textContent = specs.code
  $('engineType').textContent = specs.detail
  $('drive').textContent = specs.drive
  $('layout').textContent = specs.layout
  const muted = !opts.sound || !opts.vol || !opts.engineVol
  $('listen').disabled = muted
  $('listenText').textContent = muted ? 'Звук выкл.' : 'Послушать'
  $('listen').title = muted
    ? 'Включите звук и громкость двигателя в настройках'
    : 'Послушать двигатель ' + specs.code
  paintCar(hex)
  $('activeCar').textContent = selection.rx ? 'MAZDA RX-7  /  FD3S' : 'SKYLINE GT-R  /  R32'
  $('garage').style.setProperty('--coat', hex)
  $('paintName').textContent = name
  for (let b of $('showroom').querySelectorAll(
    'button[data-model],button[data-color],button[data-view]',
  )) {
    let d = b.dataset
    b.setAttribute(
      'aria-pressed',
      String(
        +d.model === +selection.rx ||
          +d.color === paints[+selection.rx] ||
          +d.view === selection.viewMode,
      ),
    )
  }
}
function setupGarage() {
  $('chips').innerHTML = palette
    .map(
      ([name, color], k) =>
        '<button data-color="' +
        k +
        '" style="--swatch:' +
        color +
        '" title="' +
        name +
        '" aria-label="' +
        name +
        '"></button>',
    )
    .join('')
  const spin = $('spin')
  let grip = null
  spin.onpointerdown = (e) => {
    if (exterior()) {
      spin.setPointerCapture(e.pointerId)
      grip = [e.clientX, e.clientY, selection.orbit, selection.lift]
    }
  }
  spin.onpointermove = (e) => {
    if (grip && exterior()) {
      selection.orbit = grip[2] - ((e.clientX - grip[0]) * 6) / innerWidth
      selection.lift = clamp(grip[3] + (e.clientY - grip[1]) / innerHeight, 0.025, 0.62)
    }
  }
  spin.onlostpointercapture = () => (grip = null)
  $('showroom').onclick = (e) => {
    if (e.target.closest('#listen')) return previewEngine()
    if (e.target.closest('#ready')) stopPreview()
    let d = e.target.closest('button')?.dataset
    if (!d) return
    if (d.model !== undefined) {
      if (selection.rx !== !!+d.model) stopPreview()
      selection.rx = !!+d.model
      selectCar()
    }
    if (d.color !== undefined) paints[+selection.rx] = +d.color
    if (d.view !== undefined) {
      selection.viewMode = +d.view
      selection.orbit = selection.viewMode === 1 ? 2.45 : -0.68
      selection.lift = 0.176
    }
    applyFinish()
    write('garage', {
      model: +selection.rx,
      paints,
    })
  }
}

export { applyFinish, setupGarage }
