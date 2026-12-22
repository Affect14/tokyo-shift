const controls = {
  keys: {},
  look: 0,
  lookY: 0,
  drag: null,
  aimX: 0,
  aimY: 0,
  touch: matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0,
}

export { controls }
