// The page script and the stylesheet, with its fonts, and the admin's own
// of each, built into dist/assets under names that change when they do.
// The server reads Vite's manifest for them (server/assets.js). Pages are
// drawn on the server and are whole without the script.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'
import { defineConfig } from 'vite'

const DIST = fileURLToPath(new URL('./dist', import.meta.url))

// Beside each script, stylesheet and model, the same squeezed as small as
// it goes, in the two ways browsers read. The server sends one of those.
const squeeze = () => ({
  name: 'psa-squeeze',
  apply: 'build',
  closeBundle() {
    const folder = path.join(DIST, 'assets')
    for (const name of readdirSync(folder).filter(f => /\.(js|css|glb)$/.test(f))) {
      const bytes = readFileSync(path.join(folder, name))
      writeFileSync(path.join(folder, `${name}.br`), zlib.brotliCompressSync(bytes, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: bytes.length } }))
      writeFileSync(path.join(folder, `${name}.gz`), zlib.gzipSync(bytes, { level: 9 }))
    }
  },
})

export default defineConfig({
  publicDir: false,
  logLevel: 'warn',
  plugins: [squeeze()],
  build: {
    outDir: DIST,
    emptyOutDir: true,
    assetsDir: 'assets',
    manifest: true,
    modulePreload: false,
    sourcemap: false,
    // Fonts stay files of their own: the site's rules allow no others.
    assetsInlineLimit: 0,
    // Styles are written for phones a few years older than Vite would have
    // them. iOS 15 is as far as some iPhones and iPads in use can go, and
    // without this they are sent no width, and no screen height, that they
    // can read.
    cssTarget: ['chrome107', 'firefox104', 'safari15', 'ios15'],
    // The walk round the fields has three.js in it, and is fetched only as
    // a visitor nears it.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        site: fileURLToPath(new URL('./client/main.js', import.meta.url)),
        admin: fileURLToPath(new URL('./client/admin.js', import.meta.url)),
      },
    },
  },
  test: {
    include: ['client/**/*.test.js'],
    environment: 'node',
  },
})
