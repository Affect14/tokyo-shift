import { powertrain } from '../vehicles/powertrain.js'
import { createSamplePlayer } from './sample-player.js'

const samples = new Map()

function urls(profile) {
  return [
    ...profile.layers.map(([url]) => url),
    ...(profile.cabin ? [profile.cabin[0]] : []),
    ...profile.coast.map(([url]) => url),
    ...Object.values(profile.effects),
  ]
}
// Decode once before entering the garage. Use the same sample rate for every engine layer.
export async function loadEngines() {
  const Decoder = window.OfflineAudioContext || window.webkitOfflineAudioContext
  const decoder = new Decoder(1, 1, 24000)
  const files = [...urls(powertrain(false)), ...urls(powertrain(true))]
  await Promise.all(
    files.map(async (url) => {
      const response = await fetch(url)
      if (!response.ok) throw Error('Engine sample failed, HTTP ' + response.status)
      samples.set(url, await decoder.decodeAudioData(await response.arrayBuffer()))
    }),
  )
}

export function createEngine(a, output, rx, preview = false) {
  const profile = powertrain(rx)
  if (urls(profile).some((url) => !samples.has(url))) return null
  return createSamplePlayer(a, output, profile, samples, rx, preview)
}
