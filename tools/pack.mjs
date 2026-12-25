// After a build: squash and gzip each model and store it as text in a .json file.
// Smaller to download, and served by any host, including ones that don't know the .glb type.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { check, squashGLB } from './squash.mjs'
const dir = new URL('../dist/assets/', import.meta.url); let a = 0, b = 0
const later = /^(_|aurora|bernard|bix|duncan|lento|quill)/ // previews, and a district that isn't open yet
for (const f of readdirSync(dir)) {
  if (later.test(f)) { rmSync(new URL(f, dir)); continue }
  if (/\.light\.gz$/.test(f)) { const z = readFileSync(new URL(f, dir)), out = JSON.stringify([z.toString('base64')]); writeFileSync(new URL(f.replace(/gz$/, 'bin.json'), dir), out); rmSync(new URL(f, dir)); b += out.length; continue } // already small
  if (/\.light\.bin$/.test(f)) { rmSync(new URL(f, dir)); continue }
  if (!/\.glb$/.test(f)) continue
  const raw = new Uint8Array(readFileSync(new URL(f, dir))), small = squashGLB(raw); check(raw, small, f); const out = JSON.stringify([gzipSync(small, { level: 9 }).toString('base64')])
  writeFileSync(new URL(f + '.json', dir), out); rmSync(new URL(f, dir)); a += raw.length; b += out.length
}
console.log(`packed models: ${(a / 1e6).toFixed(1)} MB -> ${(b / 1e6).toFixed(1)} MB`)
