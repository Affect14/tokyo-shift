const { abs, sin, cos, PI, max, min, floor, sqrt, round } = Math,
  clamp = (n, a = 0, b = 1) => max(a, min(n, b)),
  mix = (a, b, t) => a + (b - a) * t,
  approach = (a, b, s) => mix(a, b, 1 - Math.exp(-s)),
  rng = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  pick = (a, r) => a[floor(r() * a.length)],
  pad = (n) => String(floor(n)).padStart(2, '0'),
  format = (t) => floor(t / 60) + ':' + pad(t % 60) + '.' + pad(((t * 100) % 100) + 1e-6)
const wrap = (a) => Math.atan2(sin(a), cos(a))

export { PI, abs, approach, clamp, cos, floor, format, max, min, mix, pick, rng, round, sin, sqrt, wrap }
