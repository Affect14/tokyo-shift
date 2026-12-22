import { JP, canvas, colors, grad, halo, label, rect, tex } from '../core/canvas.js'
import { PI, floor, min, rng } from '../core/math.js'
import { art } from './assets.js'
import { gfx } from './context.js'
import * as T from 'three'

function makeAtlas() {
  let a = canvas(2048, 2048),
    c = a.getContext('2d'),
    r = rng(8704)
  c.fillStyle = '#fff'
  c.fillRect(0, 0, 2048, 2048)
  for (let i = 0; i < 32; i++) {
    c.save()
    c.translate((i % 8) * 256, floor(i / 8) * 512)
    c.beginPath()
    c.rect(0, 0, 256, 512)
    c.clip()
    if (i === 9) {
      c.fillStyle = grad(
        c,
        0,
        0,
        0,
        512,
        '#30303d',
        '#b8b9b8',
        '#dfdfd9',
        '#b8b6b7',
        '#757584',
        '#1f2636',
      )
      c.fillRect(0, 0, 256, 512)
      for (let y = 0; y < 512; y += 32) {
        c.fillStyle = '#1217256e'
        c.fillRect(0, y, 256, 1)
        for (let x = 0; x < 256; x += 28) {
          c.fillStyle = 'rgba(10,12,24,' + r() * 0.1 + ')'
          c.fillRect(x, y, 28, 32)
          c.fillStyle = '#17182267'
          c.fillRect(x, y, 1, 32)
        }
      }
      for (let k = 0; k < 9500; k++) {
        c.fillStyle = '#040c191f'
        c.fillRect(r() * 256, r() * 512, 1, r() * 6)
      }
    } else if (i < 10) {
      let sx = art.facades.width / 4,
        idx = i % 4
      c.drawImage(art.facades, idx * sx + 3, 0, sx - 6, art.facades.height, 0, 0, 256, 512)
      if (i >= 4) {
        c.fillStyle = i % 2 ? '#37174236' : '#151f393c'
        c.fillRect(0, 0, 256, 512)
      }
    } else if (i < 22) {
      let j = i - 10,
        col = colors[j % 8],
        s = [
          '東京湾岸',
          '深夜営業',
          '高速道路',
          '未来都市',
          '東京電力',
          'レインボー',
          '新宿',
          'カラオケ',
          '首都高速',
          '銀座',
          'ラーメン',
          '横浜',
        ][j]
      c.fillStyle = '#090d21'
      c.fillRect(0, 0, 256, 512)
      rect(c, 8, 6, 240, 500, 12, col)
      rect(c, 13, 11, 230, 490, 9, j % 3 ? '#0c1028' : col)
      c.shadowColor = col
      c.shadowBlur = 22
      let step = min(154, 440 / s.length)
      ;[...s].forEach((ch, n) =>
        label(
          c,
          ch,
          128,
          255 + step * (n - (s.length - 1) / 2),
          '900 ' + step * 0.91 + 'px ' + JP,
          j % 3 ? (j % 2 ? col : '#fff') : '#fff',
        ),
      )
      c.shadowBlur = 0
      c.fillStyle = '#0002'
      for (let y = 0; y < 512; y += 5) c.fillRect(0, y, 256, 1)
    } else if (i < 28) {
      c.translate(0, 512)
      c.rotate(-PI / 2)
      let j = i - 22
      c.fillStyle = j === 5 ? '#131a30' : '#007764'
      c.fillRect(0, 0, 512, 256)
      rect(c, 6, 6, 500, 244, 10, '#edffff')
      rect(c, 11, 11, 490, 234, 7, j === 5 ? '#11223e' : '#016e60')
      label(
        c,
        ['台場　有明', '横浜　羽田', '芝浦　銀座', '湾岸線', '辰巳　新木場', 'フィニッシュ'][j],
        256,
        68,
        '900 59px ' + JP,
      )
      label(
        c,
        [
          'Daiba   Ariake',
          'Yokohama   Haneda',
          'Shibaura   Ginza',
          'Bayshore Route',
          'Tatsumi   Shinkiba',
          'FINISH',
        ][j],
        256,
        132,
        '700 34px Exo',
      )
      label(
        c,
        j === 5 ? '▦      2500 m      ▦' : j % 2 ? '↑     B     ↑' : '↖     ' + (11 + j) + '    出口',
        256,
        198,
        '900 47px Exo,Arial,JP',
      )
    } else if (i == 28) {
      c.fillStyle = '#f0f3ff'
      c.fillRect(0, 0, 256, 512)
      c.fillStyle = '#e51942'
      for (let y = -128; y < 600; y += 128) {
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(256, y + 90)
        c.lineTo(256, y + 160)
        c.lineTo(0, y + 70)
        c.fill()
      }
    } else if (i == 29) {
      c.fillStyle = '#eaf3ff'
      c.fillRect(0, 0, 256, 512)
      for (let j = 0; j < 12; j++) {
        let x = (j % 2) * 128 + 64,
          y = floor(j / 2) * 85
        label(
          c,
          ['品川', '横浜', '練馬'][j % 3] + '  ' + (303 + j),
          x,
          y + 20,
          '900 13px ' + JP,
          '#163730',
        )
        label(
          c,
          [
            '41-28',
            '18-86',
            '92-16',
            '70-55',
            '47-39',
            '32-13',
            '10-37',
            '80-16',
            '25-79',
            '90-07',
            '•  32',
            '20-55',
          ][j],
          x,
          y + 50,
          '900 31px Arial',
          '#163730',
        )
      }
    } else if (i == 30) {
      c.fillStyle = '#000'
      c.fillRect(0, 0, 256, 512)
      c.scale(1, 2)
      halo(c, 128, 128, 128, '#ffffff95')
      halo(c, 128, 128, 54, '#ffffffad')
      halo(c, 128, 128, 22, '#ffffff')
    }
    c.restore()
  }
  gfx.atlas = tex(a)
  gfx.mat = new T.MeshBasicMaterial({
    map: gfx.atlas,
    side: T.DoubleSide,
    vertexColors: true,
  })
  let flare = canvas(128, 128)
  flare.getContext('2d').drawImage(a, 1536, 1536, 256, 512, 0, 0, 128, 128)
  gfx.lightMat = new T.MeshBasicMaterial({
    map: tex(flare),
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })
}

export { makeAtlas }
