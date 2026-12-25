// Baked light is 40 MB of numbers, too much to keep. This makes the small copy that is kept with the game (run it after art/light.py).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { check, squashLight } from './squash.mjs'
const dir = new URL('../public/assets/', import.meta.url)
for (const f of readdirSync(dir)) if (/^[a-z].*\.light\.bin$/.test(f)) { const raw = new Uint8Array(readFileSync(new URL(f, dir))), small = squashLight(raw); check(raw, small, f); const z = gzipSync(small, { level: 9 }); writeFileSync(new URL(f.replace(/bin$/, 'gz'), dir), z); console.log(f, (raw.length / 1e6).toFixed(1), 'MB ->', (z.length / 1e6).toFixed(2), 'MB') }
