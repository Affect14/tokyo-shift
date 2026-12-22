import { PI, clamp, floor, min, sin } from '../core/math.js'
import { isSprint } from '../game/session.js'

const center = (s) => 42 * sin((s - 75) / 169) + 20 * sin(s / 97) + 37 * sin(s / 310),
  elev = (s) => 3.2 * sin(s / 152) + 1.4 * sin(s / 77),
  slope = (s) => (center(s + 1) - center(s - 1)) * 0.5
// Each fork takes two existing lanes per side. x remains a signed lane
// coordinate. Only world-space positions include the separation of the decks.
const interchanges = [
  [0, 1],
  [2, 0],
  [1, 2],
]
const names = ['Одайба', 'Порт', 'Синдзюку']
const districtColors = [0x3dfaff, 0xff983f, 0xff429f]
const forkAt = (n) => 2250 + 2500 * n
function junction(s) {
  if (isSprint() || s < 2250) return -1
  const n = floor((s - 2250) / 2500)
  return s - forkAt(n) < 1100 ? n : -1
}
function branchOffset(s, side) {
  const n = junction(s)
  if (n < 0) return 0
  const t = s - forkAt(n)
  const u = clamp(min(t, 1100 - t) / 300)
  const f = u * u * (3 - 2 * u)
  const bend = sin(((t - 250) * PI) / 600)
  return side * f * ((side < 0 ? 35 : 30) + ((n % 3) - 1) * 3 + 6 * bend * bend)
}
const routeSide = (x) => (x < 0 ? -1 : 1)
const axis = (s, x) => center(s) + branchOffset(s, routeSide(x))
const gradeX = (s, x) => (x === undefined ? slope(s) : (axis(s + 1, x) - axis(s - 1, x)) * 0.5)
const pt = (x, y, s) => [axis(s, x) + x, elev(s) + y, -s]
const heading = (s, x) => Math.atan(gradeX(s, x))

export {
  axis,
  branchOffset,
  center,
  districtColors,
  elev,
  forkAt,
  gradeX,
  heading,
  interchanges,
  junction,
  names,
  pt,
  routeSide,
}
