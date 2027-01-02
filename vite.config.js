import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readdirSync, readFileSync } from 'node:fs'
import { viteSingleFile } from 'vite-plugin-singlefile'

// La página de las teles va tal cual, sin compilar: así la entiende un navegador de 2015.
const tele = () => ({ name: 'tele', generateBundle() { for (const f of ['index.html', 'pinta.js', 'musica.js', 'tele.js', 'tele.css']) this.emitFile({ type: 'asset', fileName: 'tv/' + f, source: readFileSync('src/tele/' + f) })
  for (const f of readdirSync('src/figuras')) if (f.endsWith('.svg')) this.emitFile({ type: 'asset', fileName: 'tv/fig/' + f, source: readFileSync('src/figuras/' + f) })
  for (const f of readdirSync('src/figuras/mas')) this.emitFile({ type: 'asset', fileName: 'tv/fig/mas/' + f, source: readFileSync('src/figuras/mas/' + f) }) } })

// `npm run demo` saca la versión de ejemplo en un solo HTML.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'demo' ? [viteSingleFile()] : [tele()])],
  ...(mode === 'demo' ? { define: { 'import.meta.env.VITE_DEMO': '"1"' }, build: { outDir: 'dist-demo' }, publicDir: false } : { build: { rollupOptions: { input: ['index.html', 'favorito.html', 'extension.html'] } } }),
}))
