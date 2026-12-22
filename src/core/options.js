import { read } from './storage.js'

const savedOptions = read('options', {})
// The previous release saved default volumes even when only the camera changed.
if (!savedOptions.mixVersion && savedOptions.engineVol === 0.8 && savedOptions.ambientVol === 0.75) {
  delete savedOptions.engineVol
  delete savedOptions.ambientVol
}
const opts = {
  quality: 'auto',
  sound: true,
  vol: 0.5,
  music: true,
  musicVol: 0.55,
  engineVol: 0.35,
  ambientVol: 0.35,
  rain: true,
  optics: true,
  assist: true,
  cockpit: true,
  mirror: true,
  shake: 0.6,
  reflections: true,
  fov: 84,
  seat: 0,
  steer: 1,
  auto: false,
  ...savedOptions,
  mixVersion: 2,
}

export { opts }
