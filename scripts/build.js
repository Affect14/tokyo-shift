import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const read = (path) => readFileSync(path, 'utf8')
const embed = (path, type) => 'data:' + type + ';base64,' + readFileSync(path).toString('base64')

// Use the same local Three.js files as the browser's import map.
const bundle = await build({
  entryPoints: ['src/main.js'],
  alias: {
    'three/addons': resolve('vendor'),
    three: resolve('vendor/three.module.min.js'),
  },
  bundle: true,
  format: 'iife',
  write: false,
  metafile: true,
  minify: true,
  target: 'es2020',
  legalComments: 'inline',
})

// Fail on cycles even if a particular initialization order happens to work.
const visited = new Set()
function visit(file, stack = []) {
  if (stack.includes(file)) throw Error('Circular import: ' + [...stack, file].join(' -> '))
  if (visited.has(file)) return
  visited.add(file)
  for (const dep of bundle.metafile.inputs[file].imports) {
    if (!dep.external) visit(dep.path, [...stack, file])
  }
}
visit('src/main.js')

function inlineCss(_, file) {
  const css = read(file).replace(
    /url\(["']?\.\.\/(assets\/fonts\/[\w-]+\.woff2)["']?\)/g,
    (_, font) => 'url(' + embed(font, 'font/woff2') + ')',
  )
  return '<style>\n' + css + '\n</style>'
}

const js = bundle.outputFiles[0].text
  .replace(/\.\/(assets\/engines\/[\w-]+\.wav)/g, (_, file) => embed(file, 'audio/wav'))
  .replaceAll('</script', '<\\/script')
const html = read('index.html')
  .replace(/<link\s+rel="stylesheet"\s+href="\.\/(styles\/[\w-]+\.css)"\s*\/?>/g, inlineCss)
  .replace(/src="\.\/(assets\/\w+\.png)"/g, (_, file) => 'src="' + embed(file, 'image/png') + '"')
  .replace('src="track.mp3"', () => 'src="' + embed('track.mp3', 'audio/mpeg') + '"')
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace(
    /<script type="module" src="\.\/src\/main\.js"><\/script>/,
    () => '<script>' + js + '</script>',
  )

if (
  /<link\s+rel="stylesheet"|<script type="module"|src="(?!data:)|url\(["']?\.\.\//.test(
    html.split('<script>')[0],
  ) ||
  !html.includes('<script>')
) {
  throw Error('Check offline resource paths in index.html')
}
const notices = ['vendor/LICENSE.txt', 'assets/fonts/LICENSE-Noto.txt', 'assets/fonts/LICENSE-Exo.txt']
mkdirSync('dist', { recursive: true })
writeFileSync('dist/Tokyo-Shift.html', html + '\n<!--\n' + notices.map(read).join('\n') + '\n-->')
console.log('Built dist/Tokyo-Shift.html')
