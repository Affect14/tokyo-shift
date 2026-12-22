import * as T from 'three'
import assert from 'node:assert/strict'
import { fdShell } from '../src/vehicles/rx7/body.js'

// Test the seams of the lower body and the four wheel wells separately.
const shell = fdShell(new T.MeshBasicMaterial())
const walls = shell.children[0]
const triangles = walls.geometry.attributes.position
const key = (p, i) => [0, 1, 2].map((j) => p.array[i * 3 + j].toFixed(6)).join(',')
const counts = new Map()
function pairs(a, b) {
  const k = [a, b].sort().join(':')
  counts.set(k, (counts.get(k) || 0) + 1)
}
function add(p, i, j, k) {
  let a = key(p, i),
    b = key(p, j),
    c = key(p, k)
  pairs(a, b)
  pairs(b, c)
  pairs(c, a)
}
const skin = shell.geometry.attributes.position,
  index = shell.geometry.index.array
for (let i = 0; i < index.length; i += 3) add(skin, ...index.slice(i, i + 3))
for (let i = 0; i < triangles.count; i += 3) add(triangles, i, i + 1, i + 2)
const gaps = [...counts].filter(
  ([e, n]) =>
    n === 1 &&
    e.split(':').some((a) => +a.split(',')[1] > 0.14001) &&
    e.split(':').every((a) => +a.split(',')[1] < 0.703),
)
console.log('unsealed above floor below belt', gaps.length, gaps.slice(0, 4))
assert.equal(gaps.length, 0)
const ray = new T.Raycaster()
let total = 0,
  miss = 0
for (let sign of [1, -1])
  for (let z of [-1.3175, 1.1075])
    for (let deg = 0; deg < 181; deg += 3)
      for (let slope of [-1.5, -0.4, 0, 0.4, 1.5]) {
        let ang = (deg * Math.PI) / 180
        ray.set(
          new T.Vector3(sign * 0.8, 0.316 + 0.332 * Math.sin(ang), z + 0.332 * Math.cos(ang)),
          new T.Vector3(-sign, 0.03, slope).normalize(),
        )
        let hit = ray.intersectObject(walls, false)[0]
        if (!hit || hit.point.x * sign < 0.42) miss++
        total++
      }
console.log({ total, miss })
assert.equal(miss, 0)
