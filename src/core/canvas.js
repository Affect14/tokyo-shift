import { PI } from './math.js'
import * as T from 'three'

const canvas = (w, h) => {
    let c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  },
  JP = 'JP,Exo,sans-serif'
function grad(c, x, y, u, v, ...colors) {
  let g = c.createLinearGradient(x, y, u, v)
  colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
  return g
}
function halo(c, x, y, r, color) {
  let g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function label(c, s, x, y, font, color = '#fff', align = 'center') {
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = font
  c.fillText(s, x, y)
}
function rect(c, x, y, w, h, r, col) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = col
  c.fill()
}
function tex(c) {
  let t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const colors = ['#ff2863', '#35eaff', '#ffd25c', '#ac72ff', '#ff6534', '#3c88ff', '#32ffcc', '#ff3ab8']
function path(c, d, fill, stroke, width = 1) {
  let p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke(p)
  }
}
function line(c, x, y, u, v, col, w = 1) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.strokeStyle = col
  c.lineWidth = w
  c.stroke()
}
function circle(c, x, y, r, col, stroke, width = 1, start = 0, end = 2 * PI) {
  c.beginPath()
  c.arc(x, y, r, start, end)
  if (col) {
    c.fillStyle = col
    c.fill()
  }
  if (stroke) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke()
  }
}

export { JP, canvas, circle, colors, grad, halo, label, line, rect, tex }
