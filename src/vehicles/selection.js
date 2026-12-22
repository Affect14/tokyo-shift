import { read } from '../core/storage.js'
import { session } from '../game/session.js'

const palette = [
  ['Графит', '#626677'],
  ['Жемчуг', '#f4f1e7'],
  ['Обсидиан', '#171b24'],
  ['Алая заря', '#ed1528'],
  ['Солнечный жёлтый', '#ffbc0a'],
  ['Кобальт', '#1459ec'],
  ['Изумруд', '#058b7c'],
  ['Аметист', '#8631b9'],
]
const savedGarage = read('garage', {})
const selection = {
  rx: savedGarage.model === 1,
  viewMode: 0,
  orbit: -0.68,
  lift: 0.176,
}
const paints = [0, 4].map((v, i) => {
  let k = savedGarage.paints?.[i]
  return Number.isInteger(k) && palette[k] ? k : v
})
const viewing = () => session.sub === 'garage',
  exterior = () => viewing() && selection.viewMode !== 2

export { exterior, paints, palette, selection, viewing }
