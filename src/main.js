import { loadEngines } from './audio/engine.js'
import { $ } from './core/dom.js'
import { startLoop } from './game/loop.js'
import { reset } from './game/simulation.js'
import { boot } from './input/events.js'
import { loadArt } from './render/assets.js'
import { makeAtlas } from './render/atlas.js'
import { gfx } from './render/context.js'
import { initFilm } from './render/film.js'
import { render, resize } from './render/renderer.js'
import { makeRoad } from './render/road.js'
import { makeSpray } from './render/spray.js'
import * as T from 'three'
import { applyFinish, setupGarage } from './ui/garage.js'
import { buildCar } from './vehicles/factory.js'
import { selectCar } from './vehicles/garage.js'
import { initCars } from './vehicles/lighting.js'
import { makeDistrictMaterial } from './world/district.js'
import { makeSky } from './world/sky.js'

async function init() {
  await Promise.all(
    ['900 20px JP', '800 20px Exo', 'italic 900 20px Exo'].map((s) => document.fonts.load(s)),
  )
  gfx.gl = new T.WebGLRenderer({
    canvas: $('world'),
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  gfx.scene = new T.Scene()
  gfx.scene.background = new T.Color(0x151d3d)
  gfx.scene.fog = new T.FogExp2(0x182338, 0.0067)
  gfx.cam = new T.PerspectiveCamera(55, 1, 0.085, 990)
  gfx.rear = new T.PerspectiveCamera(35, 4.92, 0.22, 410)
  await Promise.all([
    loadArt(),
    loadEngines().catch((error) => {
      console.warn('Не удалось загрузить звук двигателя', error)
    }),
  ])
  makeAtlas()
  makeSky()
  makeDistrictMaterial()
  makeRoad()
  initCars()
  initFilm()
  gfx.models = Array.from(
    {
      length: 9,
    },
    (_, i) => buildCar(i),
  )
  setupGarage()
  selectCar()
  applyFinish()
  gfx.spray = makeSpray()
  resize()
  reset()
  render()
  $('load').hidden = true
}
init()
  .then(() => {
    boot()
    startLoop()
  })
  .catch((e) => {
    console.error(e)
    $('load').innerHTML = 'Не удалось запустить 3D.<br>Включите аппаратное ускорение и WebGL 2.'
  })
