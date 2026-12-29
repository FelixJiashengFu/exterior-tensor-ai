import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

// The connected app is split by route. Re-bundle independently so a downloaded
// HTML file works from file://, without a service worker or a local HTTP server.
const { output } = await build({
  logLevel: 'error',
  build: {
    write: false,
    copyPublicDir: false,
    cssCodeSplit: false,
    assetsInlineLimit: 5_000_000,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const js = output.filter((file) => file.type === 'chunk')
const assets = output.filter((file) => file.type === 'asset')
const html = assets.find((file) => file.fileName === 'index.html')
const css = assets.find((file) => file.fileName.endsWith('.css'))
if (js.length !== 1 || !css || !html || assets.length !== 2)
  throw Error('Unexpected standalone output layout')
const logo = (await readFile('public/mark.svg')).toString('base64')
const notices = await Promise.all(
  ['react', 'react-dom', 'scheduler', 'katex', 'lucide-react'].map(
    async (pkg) => pkg + '\n' + (await readFile('node_modules/' + pkg + '/LICENSE', 'utf8')),
  ),
)
const notice = notices.join('\n\n')
const result = String(html.source)
  .replace(/<script [^>]*src=[^>]+><\/script>/, '')
  .replace(/<link [^>]*rel="stylesheet"[^>]*>/, '')
  .replace(/<link rel="icon"[^>]*>/, () => '<link rel="icon" href="data:image/svg+xml;base64,' + logo + '">')
  .replace('</head>', () => '<style>' + css.source + '</style>\n</head>')
  .replace(
    '</body>',
    () =>
      '<script type="module">' +
      js[0].code.replace(/<\/script/gi, '<\\/script') +
      '</script>\n<!--\n' +
      notice.replaceAll('--', '- -') +
      '\n-->\n</body>',
  )
if (/<script [^>]*src=|<link rel="stylesheet"|url\(["']?\.?\/assets\//.test(result))
  throw Error('Standalone page still needs other assets')
await mkdir('dist', { recursive: true })
await writeFile('dist/geometry-atlas.html', result)
await writeFile('dist/third-party-licenses.txt', notice)
console.log('Standalone geometry-atlas.html · ' + Math.round(Buffer.byteLength(result) / 1024) + ' KiB')
