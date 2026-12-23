import { clamp } from '../core/math.js'
import { powertrain } from '../vehicles/powertrain.js'
import { createRotary } from './rotary.js'

const samples = new Map()

function urls(profile) {
  return [
    ...profile.layers.map(([url]) => url),
    ...(profile.coast ?? []).map(([url]) => url),
    ...Object.values(profile.effects ?? {}),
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

function ramp(value, low, high) {
  const x = clamp((value - low) / (high - low))
  return x * x * (3 - 2 * x)
}

export function createEngine(a, output, noiseBuffer, rx, preview = false) {
  const profile = powertrain(rx)
  if (urls(profile).some((url) => !samples.has(url))) return null
  if (rx) return createRotary(a, output, profile, samples, preview)
  const bus = a.createGain()
  const tone = a.createBiquadFilter()
  tone.type = 'lowpass'
  tone.Q.value = -3
  tone.connect(bus)
  bus.connect(output)
  bus.gain.value = 0

  const start = a.currentTime
  const layers = profile.layers.map(([url, base]) => {
    const src = a.createBufferSource(),
      level = a.createGain()
    src.buffer = samples.get(url)
    src.loop = true
    src.playbackRate.value = 900 / base
    level.gain.value = 0
    src.connect(level).connect(tone)
    src.start(start)
    return { src, level, base }
  })

  const air = a.createBufferSource(),
    whistle = a.createBiquadFilter(),
    boost = a.createGain()
  air.buffer = noiseBuffer
  air.loop = true
  whistle.type = 'bandpass'
  whistle.Q.value = 3.2
  boost.gain.value = 0
  air.connect(whistle).connect(boost).connect(bus)
  air.start(start)
  let lastGas = false,
    previousGear = 0,
    cutUntil = 0,
    lastRelease = -1
  let pressure = 0,
    lastTime = start

  function update(rpm, gas, gear, inside) {
    const t = a.currentTime
    const dt = Math.min(t - lastTime, 0.12)
    lastTime = t
    const target = (param, value, speed = 0.035) => param.setTargetAtTime(value, t, speed)
    const shifted = previousGear > 0 && gear > previousGear
    if (shifted) cutUntil = t + 0.115
    if (((lastGas && !gas) || shifted) && pressure > 0.18) lastRelease = t
    previousGear = gear
    lastGas = gas
    const load = gas && t >= cutUntil
    const top = ramp(rpm, 3950, 6300)
    const low = 1 - ramp(rpm, 1500, 3000)
    const middle = 1 - low - top
    const weights = [
      Math.sqrt(low),
      Math.sqrt(middle) * 0.86,
      Math.sqrt(top) * 0.88,
      0.53 * ramp(rpm, 1100, 2400) * (1 - 0.15 * top),
    ]
    const idle = (1 - ramp(rpm, 950, 1650)) * Math.sin(t * 9.7) * 7
    layers.forEach(({ src, base, level }, i) => {
      target(src.playbackRate, (rpm + idle) / base, 0.026)
      target(level.gain, weights[i], 0.036)
    })
    const demand = load ? ramp(rpm, 1700, 5200) : 0
    pressure += (demand - pressure) * (1 - Math.exp(-dt / (load ? 0.23 : 0.09)))
    const vent = Math.exp(-(t - lastRelease) / 0.16)
    target(whistle.frequency, 1090 + pressure * 1600 + vent * 720, 0.055)
    target(boost.gain, 0.09 * pressure + vent * 0.42, 0.018)
    target(tone.frequency, (inside ? 0.65 : 1) * ((load ? 1350 : 610) + rpm * 0.64), 0.045)
    target(bus.gain, t < cutUntil ? 0.26 : load ? 0.82 : 0.35 + 0.09 * top, load ? 0.04 : 0.018)
  }

  function stop() {
    const t = a.currentTime
    bus.gain.setTargetAtTime(0, t, 0.012)
    for (const { src } of layers) src.stop(t + 0.08)
    air.stop(t + 0.08)
    air.onended = () => bus.disconnect()
  }
  return { rx, code: profile.code, update, stop }
}
