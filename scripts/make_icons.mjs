// Makes the app icons from the Tara face. Run: node scripts/make_icons.mjs
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
const face = readFileSync('src/art/tara-face.svg', 'utf8'), b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
for (const [name, size, part] of [['icon-192', 192, .84], ['icon-512', 512, .84], ['icon-maskable', 512, .62]]) {
  const p = await b.newPage({ viewport: { width: size, height: size } })
  await p.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#ffdc5e}svg{width:${size * part}px;height:${size * part}px}</style>${face.slice(face.indexOf('<svg'))}`)
  await p.screenshot({ path: `public/${name}.png` })
}
await b.close()
