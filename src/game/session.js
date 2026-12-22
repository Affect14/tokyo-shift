import { read } from '../core/storage.js'

const records = read('board', {
  free: [],
  sprint: [],
})
const session = {
  training: false,
  mode: read('mode', 'free'),
  state: 'home',
  hidden: false,
  sub: '',
  chillTraffic: read('chillTraffic', true),
  player: null,
  traffic: [],
  worldSeed: 4,
  clock: 0,
  high: 0,
  latest: '',
  lightCars: [],
}
const modes = ['free', 'sprint', 'chill']
const isChill = () => !session.training && session.mode === 'chill'
function isSprint() {
  return !session.training && session.mode === 'sprint'
}

export { isChill, isSprint, modes, records, session }
