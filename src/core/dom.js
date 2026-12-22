const $ = (id) => document.getElementById(id)
const inside = $('inside'),
  ctx = inside.getContext('2d')

export { $, ctx, inside }
