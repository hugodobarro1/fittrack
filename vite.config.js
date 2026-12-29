import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run demo` saca la versión de ejemplo en un solo HTML.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'demo' ? [viteSingleFile()] : [])],
  ...(mode === 'demo' ? { define: { 'import.meta.env.VITE_DEMO': '"1"' }, build: { outDir: 'dist-demo' }, publicDir: false } : {}),
}))
