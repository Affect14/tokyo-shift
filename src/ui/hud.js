import { $ } from '../core/dom.js'
import { PI, abs, clamp, floor, format, max, round, wrap } from '../core/math.js'
import { timing } from '../core/timing.js'
import { isChill, isSprint, session } from '../game/session.js'
import { controls } from '../input/state.js'
import { message } from './notices.js'
import { forkAt, heading, interchanges, names } from '../world/routes.js'

function routeInfo(p) {
  const el = $('direction'),
    n = max(0, floor((p.s - 1950) / 2500)),
    at = forkAt(n),
    d = p.s - at
  el.hidden = isSprint() || d < -300 || d >= 1100
  if (el.hidden) return
  const pair = interchanges[n % 3],
    id = pair[+(p.x >= 0)]
  const tint = ['#71fffb', '#ffbc65', '#ff7fc4']
  const next = d < 0
  const msg = next
    ? 'Развилка · ' + Math.ceil(-d / 10) * 10 + ' м'
    : d >= 900
      ? 'Слияние · ' + Math.ceil((1100 - d) / 10) * 10 + ' м'
      : names[id]
  const description = next ? '↖ ' + names[pair[0]] + '　 ' + names[pair[1]] + ' ↗' : ''
  const tag = msg + description
  if (el.dataset.route !== tag) {
    el.dataset.route = tag
    el.style.borderColor = next ? '#f9d682' : tint[id]
    el.innerHTML =
      '<b style="color:' +
      (next ? '#f9d682' : tint[id]) +
      '">' +
      msg +
      '</b>' +
      (next ? '<span>' + description + '</span>' : '')
  }
}
function hud() {
  let p = session.player
  routeInfo(p)
  $('km').textContent = round(p.speed * 3.6)
  $('gear').textContent = p.gear
  $('score').textContent = isChill()
    ? p.distance < 1000
      ? floor(p.distance) + ' м'
      : (p.distance / 1000).toFixed(2).replace('.', ',') + ' км'
    : session.training
      ? round((abs(wrap(p.yaw - heading(p.s, p.x))) * 180) / PI) + '°'
      : isSprint()
        ? format(p.time + p.penalty)
        : floor(session.high) + ' м'
  if (!isChill())
    $('meta').textContent = session.training
      ? 'Курс относительно трассы'
      : isSprint()
        ? floor(clamp(p.s, 0, 2500)) + ' / 2500 м' + (p.penalty ? '    +' + p.penalty + ' с' : '')
        : '♥ '.repeat(max(0, p.hp)) + '♡ '.repeat(3 - p.hp) + '    ·    Обгоны  ' + p.pass
  $('progress').style.width = clamp(p.s / 2500) * 100 + '%'
  $('toast').textContent =
    message.expiry > timing.uiTime
      ? message.notice
      : !p.started
        ? controls.touch
          ? 'Нажмите «Газ»'
          : 'W  /  ↑   Дать газ'
        : ''
  $('flash').style.opacity = isChill() ? 0 : p.shake ** 3 * 0.36
}

export { hud }
