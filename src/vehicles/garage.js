import { prepareDash } from '../cockpit/assemble.js'
import { cockpit } from '../cockpit/rig.js'
import { gfx } from '../render/context.js'
import * as T from 'three'
import { activeCar } from './active.js'
import { vehicleKind } from './catalog.js'
import { buildCar } from './factory.js'
import { selection } from './selection.js'

const carsInGarage = []
function selectCar() {
  const id = +selection.rx
  if (activeCar.hero) gfx.scene.remove(activeCar.hero)
  vehicleKind[10] = selection.rx ? 4 : 0
  if (!carsInGarage[id]) {
    activeCar.trim = new T.Group()
    activeCar.bonnet = new T.Group()
    activeCar.mirrorRig = new T.Group()
    activeCar.wheel3 = new T.Group()
    activeCar.needles = []
    activeCar.wipers = []
    activeCar.glassFaces = []
    activeCar.heroWheels = []
    prepareDash()
    activeCar.hero = buildCar(10)
    carsInGarage[id] = {
      ...activeCar,
    }
  } else Object.assign(activeCar, carsInGarage[id])
  cockpit.clear()
  cockpit.add(activeCar.trim, activeCar.bonnet)
  activeCar.hero.visible = false
  gfx.scene.add(activeCar.hero)
}
function paintCar(hex) {
  activeCar.hero.traverse((o) => o.material?.uniforms?.paint?.value.set(hex))
  cockpit.traverse((o) => {
    let u = o.material?.uniforms
    if (u?.params?.value.w === 1) u.tint.value.set(hex).multiplyScalar(0.62)
  })
}

export { paintCar, selectCar }
