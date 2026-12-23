import { $ } from '../core/dom.js'
import { abs, clamp, max, sin } from '../core/math.js'
import { opts } from '../core/options.js'
import { write } from '../core/storage.js'
import { session } from '../game/session.js'
import { controls } from '../input/state.js'
import { announce } from '../ui/notices.js'
import { selection, viewing } from '../vehicles/selection.js'
import { createEngine } from './engine.js'

let snd, audition
function stopPreview() {
  if (audition && snd?.voice) {
    snd.voice.stop()
    snd.voice = null
  }
  audition = null
  $('listen').setAttribute('aria-pressed', 'false')
}
function previewEngine() {
  if (audition) {
    stopPreview()
    return
  }
  if (!opts.sound || !opts.vol || !opts.engineVol) return
  initSound()
  if (!snd) return
  audition = { rx: selection.rx, start: snd.a.currentTime }
  $('listen').setAttribute('aria-pressed', 'true')
  soundUpdate()
}
function updateEngine(p, gas) {
  const { a, engine, buf } = snd
  const playing = session.state === 'play'
  const rx = selection.rx
  const elapsed = audition ? a.currentTime - audition.start : 0
  if (
    audition &&
    (!viewing() ||
      rx !== audition.rx ||
      document.hidden ||
      elapsed >= (snd?.voice?.previewDuration ?? 4.2))
  )
    stopPreview()
  const active = opts.sound && (playing || !!audition)
  if (snd.voice && (!active || snd.voice.rx !== rx)) {
    snd.voice.stop()
    snd.voice = null
  }
  engine.gain.setTargetAtTime(active ? 1 : 0, a.currentTime, 0.02)
  if (!active) return
  snd.voice ??= createEngine(a, engine, buf, rx, !!audition)
  if (!snd.voice) {
    if (audition) stopPreview()
    return
  }
  if (audition) {
    if (snd.voice.previewDuration) return
    // A stationary throttle blip. The preview never mutates the simulated car.
    const u = clamp((elapsed - 0.56) / 1.62)
    const rpm = 900 + 6450 * u * u * (3 - 2 * u) * Math.exp(-Math.max(0, elapsed - 2.27) * 2.65)
    snd.voice.update(rpm, elapsed > 0.56 && elapsed < 2.27, 1, false)
  } else snd.voice.update(p.rpm, gas, p.gear, opts.cockpit)
}

function initSound() {
  if (!opts.sound) return
  try {
    if (snd) {
      snd.a.resume()
      return
    }
    let a = new (window.AudioContext || window.webkitAudioContext)(),
      master = a.createGain(),
      dest = a.createMediaStreamDestination()
    master.connect(a.destination)
    master.connect(dest)
    master.gain.value = opts.vol
    let gain = (v, to = master) => {
      let g = a.createGain()
      g.gain.value = v
      g.connect(to)
      return g
    }
    const motor = gain(clamp(opts.engineVol)),
      ambient = gain(clamp(opts.ambientVol))
    const engine = gain(0, motor)
    let buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate),
      data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    function noise(freq, q) {
      let src = a.createBufferSource(),
        f = a.createBiquadFilter(),
        g = gain(0, ambient)
      f.type = 'bandpass'
      f.frequency.value = freq
      f.Q.value = q
      src.buffer = buf
      src.loop = true
      src.connect(f)
      f.connect(g)
      src.start()
      return {
        f,
        g,
      }
    }
    snd = {
      a,
      master,
      dest,
      motor,
      ambient,
      engine,
      voice: null,
      buf,
      wind: noise(670, 0.56),
      skid: noise(1190, 6),
      hit: noise(134, 0.47),
    }
  } catch {}
}
function soundUpdate() {
  if (!snd) return
  let { a, master, wind, skid } = snd,
    t = a.currentTime,
    p = session.player,
    gas = !!(controls.keys.KeyW || controls.keys.ArrowUp || opts.auto),
    v = abs(p.v)
  let set = (param, n, s = 0.051) => param.setTargetAtTime(n, t, s)
  set(master.gain, opts.sound ? opts.vol : 0)
  updateEngine(p, gas)
  set(wind.g.gain, session.state === 'play' ? (opts.rain ? 0.025 : 0) + v * 0.003 : 0)
  set(
    skid.g.gain,
    session.state === 'play' && v > 9
      ? abs(p.drift) * 0.57 + (controls.keys.Space ? 0.37 : 0) + max(0, abs(p.dx) - 9) * 0.026
      : 0,
  )
  set(skid.f.frequency, 850 + sin(t * 21) * 75 + v * 5)
}
function tone(hz, len = 0.08, level = 0.072, out = snd?.master) {
  if (!snd) return
  let { a } = snd,
    o = a.createOscillator(),
    g = a.createGain()
  o.connect(g)
  g.connect(out)
  o.frequency.value = hz
  g.gain.setValueAtTime(level, a.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + len)
  o.start()
  o.stop(a.currentTime + len)
}
function impact(strength = 1) {
  if (!snd) return
  let { a, hit } = snd
  hit.g.gain.cancelScheduledValues(a.currentTime)
  hit.g.gain.setValueAtTime(2.4 * strength, a.currentTime)
  hit.g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.38)
  tone(65, 0.49, 0.42 * strength, snd.ambient)
}
// Use one media element per page so playing a long race never duplicates
// decoders or downloads. Feed the track through the game's mixer for capture.
const track = $('soundtrack')
let musicGain,
  trackPending = false
function musicIcon() {
  const b = $('music')
  b.setAttribute('aria-pressed', String(opts.music))
  b.title = (opts.music ? 'Выключить' : 'Включить') + ' музыку · N'
  b.setAttribute('aria-label', b.title + ' · Kavinsky — Nightcall')
}
function mixLevels() {
  if (snd) {
    const t = snd.a.currentTime
    snd.motor.gain.setTargetAtTime(clamp(opts.engineVol), t, 0.025)
    snd.ambient.gain.setTargetAtTime(clamp(opts.ambientVol), t, 0.025)
    if (musicGain) musicGain.gain.setTargetAtTime(clamp(opts.musicVol), t, 0.025)
  }
  if (!musicGain) track.volume = clamp(opts.musicVol * opts.vol)
}
function syncMusic(restart = false) {
  musicIcon()
  // requestAnimationFrame may stop immediately when this tab loses visibility.
  if (session.state !== 'play' && !viewing() && snd?.voice) {
    snd.voice.stop()
    snd.voice = null
  }
  if (restart || session.state === 'home' || session.state === 'finish') {
    track.pause()
    if (track.readyState) track.currentTime = 0
  }
  const play = session.state === 'play' && opts.music && opts.sound && !document.hidden
  if (!play) {
    trackPending = false
    track.pause()
    return
  }
  if (snd && !musicGain) {
    try {
      const bus = snd.a.createGain()
      bus.gain.value = clamp(opts.musicVol)
      bus.connect(snd.master)
      snd.a.createMediaElementSource(track).connect(bus)
      musicGain = bus
      track.volume = 1
    } catch {}
  }
  mixLevels()
  if (!track.paused) return
  trackPending = false
  track.play().catch((err) => {
    if (err.name === 'AbortError' || session.state !== 'play' || !opts.music || !opts.sound) return
    trackPending = true
    announce('Музыка · нажмите на экран', 2)
  })
}
function toggleMusic() {
  opts.music = !opts.music
  write('options', opts)
  if (opts.music) initSound()
  syncMusic()
  if (session.state === 'play')
    announce(
      opts.music
        ? opts.sound
          ? 'KAVINSKY  /  NIGHTCALL'
          : 'Общий звук выключен · M'
        : 'Музыка выключена',
      1.25,
    )
}
function toggleSound() {
  opts.sound = !opts.sound
  initSound()
  soundIcon()
  soundUpdate()
  syncMusic()
  write('options', opts)
}
function soundIcon() {
  $('sound').innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d="' +
    (opts.sound ? 'M16 8Q20 12 16 16M19 5Q26 12 19 19' : 'M16 9L22 15M22 9L16 15') +
    '"/></svg>'
}
function whoosh(gap, speed) {
  if (!snd || speed < 8 || !opts.sound) return
  let { a, buf, ambient } = snd,
    t = a.currentTime,
    f = a.createBiquadFilter(),
    n = a.createBufferSource(),
    g = a.createGain(),
    v = (clamp(speed / 43) * 0.74) / gap
  n.buffer = buf
  n.connect(f)
  f.type = 'bandpass'
  f.Q.value = 1.55
  f.connect(g)
  g.connect(ambient)
  f.frequency.setValueAtTime(930, t)
  f.frequency.exponentialRampToValueAtTime(187, t + 0.31)
  g.gain.setValueAtTime(0.001, t)
  g.gain.linearRampToValueAtTime(v, t + 0.052)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.37)
  n.start(t)
  n.stop(t + 0.38)
}

export {
  previewEngine,
  stopPreview,
  impact,
  initSound,
  mixLevels,
  musicIcon,
  snd,
  soundIcon,
  soundUpdate,
  syncMusic,
  toggleMusic,
  toggleSound,
  tone,
  trackPending,
  whoosh,
}
