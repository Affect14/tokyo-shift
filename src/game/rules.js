import { impact, syncMusic, tone } from '../audio/mixer.js'
import { abs, floor, format, min } from '../core/math.js'
import { write } from '../core/storage.js'
import { isChill, isSprint, records, session } from './session.js'
import { controls } from '../input/state.js'
import { ui } from '../ui/menus.js'
import { announce } from '../ui/notices.js'
import { stopVideo } from '../ui/recording.js'

function crash(wall) {
  let p = session.player
  if (p.safe > 0) return
  p.safe = wall ? 1.05 : 1.6
  p.shake = 1
  p.hits++
  p.drift = 0
  impact()
  if (isChill()) return
  if (session.training) {
    announce('Касание отбойника', 0.65)
    return
  }
  if (session.mode === 'free') {
    p.hp--
    announce('УДАР   −1 ♥', 1)
    if (p.hp <= 0) finish()
  } else {
    p.penalty += 2
    announce('ШТРАФ   +2 с', 1.25)
  }
}
function finish() {
  if (session.training || isChill()) return
  let p = session.player
  session.state = 'finish'
  controls.keys = {}
  session.hidden = false
  syncMusic()
  stopVideo()
  let list = records[session.mode],
    value = isSprint() ? p.time + p.penalty : floor(session.high),
    dir = isSprint() ? 1 : -1
  session.latest = !list.length || dir * (value - list[0].value) < 0
  list.push({
    value,
    splits: p.splits,
    date: new Date().toLocaleDateString('ru-RU'),
  })
  list.sort((a, b) => dir * (a.value - b.value))
  list.length = min(list.length, 5)
  write('board', records)
  ui()
  tone(session.latest ? 847 : 260, 0.44)
}
function splitTime(p) {
  let t = p.time + p.penalty,
    i = p.splits.length,
    best = records.sprint[0]?.splits?.[i]
  p.splits.push(t)
  if (p.safe > 0.76) return
  let diff = t - best
  announce(
    (i + 1) * 500 +
      ' м    ·    ' +
      (best == null ? format(t) : (diff > 0 ? '+' : '−') + abs(diff).toFixed(2) + ' с'),
    1.2,
  )
  tone(622, 0.11, 0.047)
}

export { crash, finish, splitTime }
