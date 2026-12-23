import { clamp } from '../core/math.js'

// Use the actual throttle blip in the garage. In races crank speed and load
// must be free to change independently of the driver in the recording.
export function createSamplePlayer(a, output, profile, samples, rx, preview) {
  const sources = new Set()
  const bus = a.createGain()
  const tone = a.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 10000
  tone.Q.value = -3
  tone.connect(bus).connect(output)
  const start = a.currentTime + 0.012

  function play(url, gain, loop, when) {
    const src = a.createBufferSource()
    const level = a.createGain()
    src.buffer = samples.get(url)
    src.loop = loop
    level.gain.value = gain
    src.connect(level).connect(tone)
    sources.add(src)
    src.onended = () => {
      sources.delete(src)
      level.disconnect()
    }
    src.start(when)
    return { src, level }
  }
  function stop() {
    const t = a.currentTime
    bus.gain.setTargetAtTime(0, t, 0.011)
    for (const source of sources) source.stop(t + 0.07)
  }
  const voice = { rx, code: profile.code, stop }
  if (preview) {
    const { src } = play(profile.effects.rev, 1, false, start)
    return { ...voice, previewDuration: src.buffer.duration + 0.012 }
  }

  // The loops share a pulse phase. Run them on the same clock, including
  // temporarily silent layers, so opening the throttle never restarts a loop.
  function bank(entries) {
    return entries.map(([url, base]) => {
      const { src, level } = play(url, 0, true, start)
      src.playbackRate.value = 900 / base
      return { base, src, level }
    })
  }
  const drive = bank(profile.layers)
  const coast = bank(profile.coast)
  // The R32 has a separate onboard recording with more intake and transmission noise.
  const cabin = profile.cabin ? bank([profile.cabin])[0] : null
  const { shiftGain, ventGain, popGain, crackleGain, spool, cut } = profile.response
  function mix(layers, rpm, volume, t) {
    let high = 1
    while (high < layers.length - 1 && rpm > layers[high].base) high++
    const low = high - 1
    const u = clamp((rpm - layers[low].base) / (layers[high].base - layers[low].base))
    const blend = u * u * (3 - 2 * u)
    layers.forEach(({ base, src, level }, i) => {
      const weight = i === low ? 1 - blend : i === high ? blend : 0
      src.playbackRate.setTargetAtTime(rpm / base, t, 0.023)
      level.gain.setTargetAtTime(volume * weight ** 0.72, t, 0.034)
    })
  }
  let gearBefore = 0,
    wasLoaded = false,
    cutUntil = 0,
    pressure = 0,
    last = start,
    lastEvent = -1
  function update(rpm, gas, gear, inside) {
    const t = a.currentTime
    const dt = clamp(t - last, 0, 0.12)
    last = t
    const upshift = gearBefore > 0 && gear > gearBefore
    const lift = wasLoaded && !gas
    if (upshift) cutUntil = t + cut
    if ((lift || upshift) && pressure > 0.18 && t - lastEvent > 0.28) {
      // The short air release and exhaust transients run at their recorded pitch.
      const effects = profile.effects
      play(upshift ? effects.shift : effects.vent, (upshift ? shiftGain : ventGain) * pressure, false, t)
      if (pressure > 0.72 && (upshift || rpm > 6800)) {
        play(
          upshift ? effects.pop : effects.crackle,
          (upshift ? popGain : crackleGain) * pressure,
          false,
          t + 0.049,
        )
      }
      pressure *= 0.25
      lastEvent = t
    }
    gearBefore = gear
    wasLoaded = gas
    const load = gas && t >= cutUntil
    pressure +=
      ((load ? clamp((rpm - 2200) / 3400) : 0) - pressure) * (1 - Math.exp(-dt / (load ? spool : 0.075)))
    const overrun = load ? 0 : clamp((rpm - 970) / 720)
    const power = clamp((rpm - 1000) / 4500)
    const volume = t < cutUntil ? 0.23 : load ? 0.69 + 0.2 * power : 0.36 + 0.12 * power
    const interior = cabin && inside && load ? 0.48 * clamp((rpm - 2500) / 2300) : 0
    if (cabin) {
      cabin.src.playbackRate.setTargetAtTime(rpm / cabin.base, t, 0.023)
      cabin.level.gain.setTargetAtTime(volume * interior, t, 0.042)
    }
    mix(drive, rpm, volume * (1 - overrun) * (1 - interior * 0.72), t)
    mix(coast, rpm, volume * overrun, t)
    tone.frequency.setTargetAtTime((inside ? 0.62 : 1) * (load ? 8200 : 5700), t, 0.045)
  }
  return { ...voice, update }
}
