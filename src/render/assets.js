import { $ } from '../core/dom.js'

const art = {}
async function loadArt() {
  await Promise.all(
    ['facades', 'r32Tex', 'trafficTex'].map(async (name) => {
      const img = $(name)
      await img.decode()
      art[name] = img
    }),
  )
}

export { art, loadArt }
