import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { cpSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

// Dos marcas con el mismo código: VITE_BRAND=mimo compila MIMO; si no, TUTATU.
const mimo = process.env.VITE_BRAND === 'mimo'

/** Nombre en el <title> y, para MIMO, su ícono y manifest encima de los de public/. */
function marca(): Plugin {
  let outDir = 'dist'
  return {
    name: 'marca',
    configResolved(c) { outDir = c.build.outDir },
    transformIndexHtml: (html) => html.replace(/__APP_NAME__/g, mimo ? 'MIMO' : 'TUTATU'),
    closeBundle() {
      const src = resolve(__dirname, 'brand-mimo')
      if (mimo && existsSync(src)) cpSync(src, resolve(__dirname, outDir), { recursive: true })
    },
  }
}

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), marca()],
  test: { environment: 'node' },
} as any)
