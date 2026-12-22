import * as T from 'three'

// Car-local geometry in metres. +x points to the right door, -z down the bonnet.
const cockpit = new T.Scene(),
  eye = new T.PerspectiveCamera(60, 1, 0.024, 6)
const rearMap = new T.WebGLRenderTarget(856, 174, {
  depthBuffer: true,
})

export { cockpit, eye, rearMap }
