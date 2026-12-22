import { $ } from '../core/dom.js'
import { abs, clamp, max, sin } from '../core/math.js'
import { opts } from '../core/options.js'
import { write } from '../core/storage.js'
import { session } from '../game/session.js'
import { controls } from '../input/state.js'
import { announce } from '../ui/notices.js'

let snd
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
    let engine = gain(0, motor),
      osc = [],
      filter = a.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 560
    filter.Q.value = 1.1
    filter.connect(engine)
    for (let i = 0; i < 5; i++) {
      let o = a.createOscillator()
      o.type = i === 0 ? 'sawtooth' : i === 1 ? 'triangle' : 'sine'
      o.connect(gain([0.18, 0.32, 0.115, 0.076, 0.045][i], filter))
      o.start()
      osc.push(o)
    }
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
      osc,
      filter,
      buf,
      wind: noise(670, 0.56),
      skid: noise(1190, 6),
      hit: noise(134, 0.47),
    }
  } catch {}
}
function soundUpdate() {
  if (!snd) return
  let { a, master, engine, osc, wind, skid, filter } = snd,
    t = a.currentTime,
    p = session.player,
    gas = !!(controls.keys.KeyW || controls.keys.ArrowUp || opts.auto),
    v = abs(p.v)
  let set = (param, n, s = 0.051) => param.setTargetAtTime(n, t, s)
  set(master.gain, opts.sound ? opts.vol : 0)
  set(engine.gain, session.state === 'play' ? (gas ? 0.68 : 0.34) : 0)
  set(filter.frequency, 210 + p.rpm * 0.104 + (gas ? 242 : 0))
  osc.forEach((o, i) =>
    set(o.frequency, (p.rpm / 60) * [1.5, 3.012, 4.52, 6, 9.02][i] + sin(t * 12) * 0.43, 0.032),
  )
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
function whoosh(gap, speed, shift = false) {
  if (!snd || speed < 8 || !opts.sound) return
  let { a, buf, motor, ambient } = snd,
    t = a.currentTime,
    f = a.createBiquadFilter(),
    n = a.createBufferSource(),
    g = a.createGain(),
    v = (clamp(speed / 43) * 0.74) / gap
  n.buffer = buf
  n.connect(f)
  f.type = 'bandpass'
  f.Q.value = shift ? 2.9 : 1.55
  f.connect(g)
  g.connect(shift ? motor : ambient)
  f.frequency.setValueAtTime(shift ? 2640 : 930, t)
  f.frequency.exponentialRampToValueAtTime(shift ? 850 : 187, t + 0.31)
  g.gain.setValueAtTime(0.001, t)
  g.gain.linearRampToValueAtTime(shift ? 0.087 : v, t + 0.052)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.37)
  n.start(t)
  n.stop(t + 0.38)
}

export {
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
