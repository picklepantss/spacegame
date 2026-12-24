// After a build: gzip each model and store it as text in a .json file.
// Smaller to download, and served by any host, including ones that don't know the .glb type.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const dir = new URL('../dist/assets/', import.meta.url); let a = 0, b = 0
const later = /^(_|aurora|meridian|bernard|bix|duncan|lento|operator|quill)/ // previews, and a district that isn't open yet
for (const f of readdirSync(dir)) {
  if (later.test(f)) { rmSync(new URL(f, dir)); continue }
  if (!f.endsWith('.glb')) continue
  const raw = readFileSync(new URL(f, dir)), out = JSON.stringify([gzipSync(raw, { level: 9 }).toString('base64')])
  writeFileSync(new URL(f + '.json', dir), out); rmSync(new URL(f, dir)); a += raw.length; b += out.length
}
console.log(`packed models: ${(a / 1e6).toFixed(1)} MB -> ${(b / 1e6).toFixed(1)} MB`)
