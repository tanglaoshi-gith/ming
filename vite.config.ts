import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export default defineConfig({
  base: './',
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'course', test: /generated\.json/ }] },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    {
      name: 'offline-manifest',
      apply: 'build',
      closeBundle() {
        const assets = readdirSync('dist', { recursive: true, withFileTypes: true })
          .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.startsWith('.'))
          .map((f) => (f.parentPath + '/' + f.name).replaceAll('\\', '/').split('dist/').at(-1)!)
          .sort()
        const hash = createHash('sha256')
        for (const path of [...assets, 'sw.js']) hash.update(path).update(readFileSync('dist/' + path))
        // Embed the loaded release ID in the page itself. An updated worker
        // may already control the tab while it still displays the old build.
        const version = hash.digest('hex').slice(0, 14)
        const html = readFileSync('dist/index.html', 'utf8')
        writeFileSync(
          'dist/index.html',
          html.replace('</head>', `<meta name="ming-build" content="${version}"></head>`),
        )
        const worker = readFileSync('dist/sw.js', 'utf8')
          .replace('__VERSION__', version)
          .replace('/*ASSETS*/', JSON.stringify(assets))
        writeFileSync('dist/sw.js', worker)
      },
    },
  ],
})
