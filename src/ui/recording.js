import { snd } from '../audio/mixer.js'
import { canvas, label } from '../core/canvas.js'
import { $, inside } from '../core/dom.js'
import { round } from '../core/math.js'
import { timing } from '../core/timing.js'
import { session } from '../game/session.js'
import { gfx } from '../render/context.js'
import { announce } from './notices.js'

const recording = {
  replayURL: '',
  rec: null,
  recCanvas: null,
  recCtx: null,
  recType: null,
}
function video(onSaved) {
  if (recording.rec) {
    stopVideo()
    return
  }
  if (!window.MediaRecorder || !inside.captureStream) {
    announce('Запись недоступна')
    return
  }
  try {
    let mimeType = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ].find((m) => MediaRecorder.isTypeSupported(m))
    let parts = [],
      w = gfx.W % 2 ? gfx.W - 1 : gfx.W,
      h = gfx.H % 2 ? gfx.H - 1 : gfx.H
    recording.recCanvas = canvas(w, h)
    recording.recCtx = recording.recCanvas.getContext('2d')
    let stream = recording.recCanvas.captureStream(30)
    if (snd) stream.addTrack(snd.dest.stream.getAudioTracks()[0].clone())
    let m = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 7000000,
    })
    m.ondataavailable = (e) => {
      if (e.data.size) parts.push(e.data)
    }
    m.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      if (!parts.length) return
      if (recording.replayURL) URL.revokeObjectURL(recording.replayURL)
      recording.recType = m.mimeType.includes('mp4') ? 'mp4' : 'webm'
      recording.replayURL = URL.createObjectURL(
        new Blob(parts, {
          type: m.mimeType,
        }),
      )
      if (['finish', 'pause'].includes(session.state) && !session.sub) onSaved()
    }
    m.start(1000)
    m.startTime = timing.uiTime
    recording.rec = m
    $('recording').hidden = false
    announce('ЗАПИСЬ  ●')
  } catch {
    announce('Запись недоступна')
  }
}
function stopVideo() {
  if (recording.rec) {
    recording.rec.stop()
    recording.rec = null
    $('recording').hidden = true
    announce('Видео в меню паузы', 1.8)
  }
}
function capture() {
  if (!recording.rec || recording.rec.state !== 'recording') return
  let c = recording.recCtx,
    w = recording.recCanvas.width,
    h = recording.recCanvas.height
  c.drawImage(gfx.gl.domElement, 0, 0, w, h)
  c.drawImage(inside, 0, 0, w, h)
  if (!session.hidden) {
    label(
      c,
      $('score').textContent,
      w * 0.046,
      h * 0.085,
      'italic 900 ' + round(h * 0.046) + 'px Exo',
      '#fff',
      'left',
    )
    label(
      c,
      $('km').textContent + ' km/h',
      w * 0.96,
      h * 0.9,
      'italic 900 ' + round(h * 0.05) + 'px Exo',
      '#fff',
      'right',
    )
  }
  if (timing.uiTime - recording.rec.startTime > 600) stopVideo()
}

export { capture, recording, stopVideo, video }
