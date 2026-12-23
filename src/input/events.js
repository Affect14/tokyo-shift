import {
  initSound,
  mixLevels,
  musicIcon,
  stopPreview,
  soundIcon,
  syncMusic,
  toggleMusic,
  toggleSound,
  tone,
  trackPending,
} from '../audio/mixer.js'
import { $, inside } from '../core/dom.js'
import { clamp, round } from '../core/math.js'
import { opts } from '../core/options.js'
import { write } from '../core/storage.js'
import { back, home, openPanel, pause, resume, start, toggleTraffic } from '../game/actions.js'
import { isChill, modes, session } from '../game/session.js'
import { updateCars } from '../game/traffic.js'
import { controls } from './state.js'
import { resize } from '../render/renderer.js'
import { weather } from '../render/weather.js'
import { cameraHint, cameraMode } from '../ui/camera.js'
import { applyFinish } from '../ui/garage.js'
import { panel, ui } from '../ui/menus.js'
import { announce } from '../ui/notices.js'
import { recording, video } from '../ui/recording.js'
import { selection } from '../vehicles/selection.js'

function boot() {
  $('stat').insertAdjacentHTML('beforeend', '<div id="direction" hidden></div>')
  let action = {
    music: toggleMusic,
    practice: () => {
      session.training = true
      start()
    },
    camera: () => {
      cameraMode()
      if (session.sub) panel()
    },
    garage: () => {
      selection.viewMode = 0
      selection.orbit = -0.68
      selection.lift = 0.176
      applyFinish()
      openPanel('garage')
    },
    ready: back,
    free: () => choose('free'),
    sprint: () => choose('sprint'),
    chill: () => choose('chill'),
    menuTraffic: () => {
      if (session.mode !== 'chill') choose('chill')
      toggleTraffic()
    },
    roadTraffic: toggleTraffic,
    go: start,
    restart: start,
    pause,
    resume,
    back,
    sound: toggleSound,
    full: () => {
      try {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen?.().catch(() => {})
      } catch {}
    },
    settings: () => openPanel('settings'),
    cup: () => openPanel('board'),
    board: () => openPanel('board'),
    controls: () => openPanel('controls'),
    menu: home,
    video: () => {
      resume()
      video(panel)
    },
    wiper: () => {
      resume()
      weather.sweep = 1
    },
    save: () => {
      let a = document.createElement('a')
      a.href = recording.replayURL
      a.download = 'Tokyo-Shift.' + recording.recType
      a.click()
    },
  }
  function choose(m) {
    session.mode = m
    write('mode', m)
    updateCars(0)
    ui()
    tone(620)
  }
  for (let id in action) if ($(id)) $(id).onclick = action[id]
  $('panel').onclick = (e) => {
    let b = e.target.closest('button')
    if (!b) return
    let id = b.dataset.id
    if (id.startsWith('opt-')) {
      let k = id.slice(4)
      opts[k] = !opts[k]
      write('options', opts)
      if (k === 'music') syncMusic()
      panel()
    } else action[id]?.()
  }
  $('panel').oninput = (e) => {
    const field = e.target,
      k = field.dataset.key
    if (!k) return
    opts[k] = +field.value
    write('options', opts)
    if (field.closest('.level')) {
      const percent = round(opts[k] * 100) + '%'
      field.nextElementSibling.value = percent
      field.setAttribute('aria-valuetext', percent)
      mixLevels()
    }
  }
  $('dialog').onclick = (e) => {
    if (e.target === $('dialog')) back()
  }
  window.addEventListener('keydown', (e) => {
    let k = e.code
    if (k === 'Escape') {
      if (!e.repeat) back()
      return
    }
    if (session.sub) return
    if (k === 'KeyF' && !e.repeat) action.full()
    if (k === 'KeyM' && !e.repeat) toggleSound()
    if (k === 'KeyR' && session.state !== 'home' && !e.repeat) {
      start()
      return
    }
    if (session.state === 'home') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) {
        e.preventDefault()
        const dir = k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 1
        choose(modes[(modes.indexOf(session.mode) + modes.length + dir) % modes.length])
      }
      if (k === 'Enter' && e.target === $('garage')) return
      if (k === 'KeyT') {
        action.practice()
        return
      }
      if (k === 'Enter' || k === 'KeyW') {
        e.preventDefault()
        start()
        if (k === 'KeyW') controls.keys[k] = true
      }
      return
    }
    if (k === 'Enter' && !e.repeat) {
      e.preventDefault()
      if (session.state === 'finish') start()
      else if (session.state === 'pause') resume()
      return
    }
    if (session.state !== 'play') return
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault()
    controls.keys[k] = true
    if (e.repeat) return
    if (k === 'KeyN') toggleMusic()
    if (k === 'KeyT' && isChill()) toggleTraffic()
    if (k === 'KeyE') weather.sweep = 1
    if (k === 'KeyH') {
      session.hidden = !session.hidden
      ui()
    }
    if (k === 'KeyC') cameraMode()
    if (k === 'KeyB') {
      opts.optics = !opts.optics
      write('options', opts)
      announce(opts.optics ? 'Оптика включена' : 'Оптика выключена')
    }
    if (k === 'KeyV') video(panel)
    if (k === 'KeyP') pause()
  })
  window.addEventListener('keyup', (e) => (controls.keys[e.code] = false))
  for (let b of $('touch').querySelectorAll('button')) {
    let k = b.dataset.key
    b.onpointerdown = (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      controls.keys[k] = true
      b.classList.add('down')
    }
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        () => {
          controls.keys[k] = false
          b.classList.remove('down')
        }
  }
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && !controls.touch) {
      controls.touch = true
      ui()
    }
  })
  inside.onpointerdown = (e) => {
    if (session.state === 'play') {
      controls.aimX = controls.look
      controls.aimY = controls.lookY
      controls.drag = [e.clientX, e.clientY, controls.look, controls.lookY]
      inside.setPointerCapture(e.pointerId)
    }
  }
  inside.onpointermove = (e) => {
    if (controls.drag) {
      const arc = opts.cockpit || opts.hood ? 0.54 : 1.26
      controls.aimX = clamp(
        controls.drag[2] + ((controls.drag[0] - e.clientX) / innerWidth) * (arc > 0.54 ? 1.65 : 1),
        -arc,
        arc,
      )
      controls.aimY = clamp(
        controls.drag[3] + (e.clientY - controls.drag[1]) / innerHeight,
        opts.cockpit ? -0.67 : -0.19,
        0.18,
      )
    }
  }
  inside.onpointercancel =
    inside.onlostpointercapture =
    inside.onpointerup =
      () => (controls.drag = null)
  window.addEventListener('resize', resize)
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopPreview()
      pause()
    }
  })
  const retryMusic = () => {
    if (trackPending && session.state === 'play') {
      initSound()
      syncMusic()
    }
  }
  window.addEventListener('keydown', retryMusic, true)
  window.addEventListener('pointerdown', retryMusic, true)
  soundIcon()
  musicIcon()
  cameraHint()
  ui()
}

export { boot }
