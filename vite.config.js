import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { viteSingleFile } from 'vite-plugin-singlefile'

// La página de las teles va tal cual, sin compilar: así la entiende un navegador de 2015.
const tele = () => ({ name: 'tele', generateBundle() { for (const f of ['index.html', 'pinta.js', 'musica.js', 'tele.js', 'tele.css']) this.emitFile({ type: 'asset', fileName: 'tv/' + f, source: readFileSync('src/tele/' + f) })
  for (const f of readdirSync('src/figuras')) if (f.endsWith('.svg')) this.emitFile({ type: 'asset', fileName: 'tv/fig/' + f, source: readFileSync('src/figuras/' + f) })
  for (const f of readdirSync('src/figuras/mas')) this.emitFile({ type: 'asset', fileName: 'tv/fig/mas/' + f, source: readFileSync('src/figuras/mas/' + f) }) } })

// La letra de siempre se pide a la vez que el código: llega antes de pintar y no parpadea. Y sw.js recibe la lista de ficheros de esta versión.
const arranque = () => ({ name: 'arranque',
  transformIndexHtml: { order: 'post', handler: (h, { filename, bundle }) => { const l = filename.endsWith('/index.html') && Object.keys(bundle || {}).find((f) => /host-grotesk-latin-wght.*\.woff2$/.test(f)); return l ? [{ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: '/' + l, crossorigin: true }, injectTo: 'head' }] : [] } },
  writeBundle({ dir }, bundle) {
    const todos = Object.keys(bundle).filter((f) => f.startsWith('assets/')).map((f) => '/' + f).sort(), a = readFileSync('public/sw.js', 'utf8')
    // Los dibujos del guerrero y de los ejercicios pesan megas: esos se guardan al verlos, como siempre.
    const piezas = todos.filter((f) => /\.(js|css)$|(grotesk|barlow).*-latin(-ext)?-.*\.woff2$|barlow.*-latin-.*\.woff2$/.test(f) && !/\/(hoja|rato|demo|favorito|extension)-/.test(f))
    const b = a.replace('const PIEZAS = [], TODOS = [];', `const DE = (l) => l.split(" ").map((f) => "/assets/" + f), PIEZAS = DE("${piezas.map((f) => f.slice(8)).join(' ')}"), TODOS = DE("${todos.map((f) => f.slice(8)).join(' ')}");`)
    if (a === b) throw new Error('sw.js ya no tiene el hueco para la lista de ficheros')
    writeFileSync(dir + '/sw.js', b)
  } })

// `npm run demo` saca la versión de ejemplo en un solo HTML.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'demo' ? [viteSingleFile()] : [tele(), arranque()])],
  ...(mode === 'demo' ? { define: { 'import.meta.env.VITE_DEMO': '"1"' }, build: { outDir: 'dist-demo' }, publicDir: false } : { build: { rollupOptions: { input: ['index.html', 'favorito.html', 'extension.html'], output: { manualChunks: (id) => (/node_modules\/(react|react-dom|scheduler)\//.test(id) ? 'react' : undefined) } } } }),
}))
