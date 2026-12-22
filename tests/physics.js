import assert from 'node:assert/strict'
import { session } from '../src/game/session.js'
import { contacts } from '../src/physics/collisions.js'
import { advance } from '../src/physics/driving.js'
import { driveTraffic } from '../src/physics/traffic.js'
import { r32Handling, rx7Handling } from '../src/vehicles/handling.js'
import { branchOffset, heading, junction } from '../src/world/routes.js'

const dt = 1 / 120
const options = { assist: true, steer: 1 }
const unexpected = () => assert.fail('Unexpected contact')
session.mode = 'chill'
assert.equal(junction(2249), -1)
assert.equal(junction(2250), 0)
assert.equal(junction(4750), 1)
assert.ok(branchOffset(2700, -1) < 0 && branchOffset(2700, 1) > 0)
session.mode = 'sprint'
assert.equal(junction(2250), -1)

function player(handling) {
  return {
    handling,
    s: 0,
    x: -2,
    yaw: heading(0),
    v: 12,
    lat: 0,
    yawRate: 0,
    turn: 0,
    longG: 0,
    latG: 0,
    wall: 0,
    shake: 0,
    safe: 0,
  }
}
function car() {
  return {
    s: 0,
    oldS: 0,
    x: -2,
    oldX: -2,
    angle: 0,
    oldAngle: 0,
    lane: 1,
    cruise: 22,
    v: 0,
    phase: 0,
    width: 0.85,
    length: 2,
    mass: 1.5,
    slide: 0,
    spin: 0,
    stun: 0,
    power: 3.2,
    wait: 0,
    throttle: 0,
  }
}

for (const handling of [r32Handling, rx7Handling]) {
  const p = player(handling)
  const initial = p.yaw
  for (let i = 0; i < 80; i++) advance(p, dt, true, false, 0, false, options, unexpected)
  assert.ok(Math.abs(initial - p.yaw) < 1e-10, 'The car follows the road without steering')
  assert.ok(p.v > 12)
  for (let i = 0; i < 30; i++) advance(p, dt, false, false, 1, false, options, unexpected)
  assert.ok(p.yaw > initial)
  const rear = car()
  Object.assign(rear, { s: -3, oldS: -3.15, v: 16 })
  const stopped = player(handling)
  stopped.v = 0
  let impacts = 0
  contacts(stopped, [rear], handling.halfLength, unexpected, () => impacts++)
  assert.equal(impacts, 1)
  assert.ok(stopped.v > 0 && stopped.v < 3 && rear.v < 16)
}

const ai = car()
for (let i = 0; i < 120; i++) {
  ai.oldS = ai.s
  driveTraffic(ai, [ai], { s: -50 }, dt)
  if (i === 0) assert.ok(ai.v > 0 && ai.v < 0.01)
}
assert.ok(ai.v > 1 && ai.v < 3.2)
console.log('Route branches, steering, rear collisions and traffic acceleration OK')
