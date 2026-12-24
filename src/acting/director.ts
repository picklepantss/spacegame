/** Runs written scenes. A scene is a generator: it yields seconds to hold, a gesture to wait for, or a question to keep asking until it's true. */
import { Playing } from './body'

/** a question is asked every frame, and told how long the frame was, so it can do things as well as ask */
export type Beat = number | Playing | ((dt: number) => boolean) | Script | void
export type Script = Generator<Beat, void, unknown>
interface Run { stack: Script[]; wait: number; until: ((dt: number) => boolean) | null; end: (finished: boolean) => void; key: string }

export class Director {
  private runs: Run[] = []; speed = 1
  get busy() { return this.runs.length > 0 }
  running(key: string) { return this.runs.some(r => r.key === key) }
  /** resolves true if it got to the end, false if somebody interrupted */
  run(key: string, s: Script) { this.cancel(key); return new Promise<boolean>(ok => this.runs.push({ stack: [s], wait: 0, until: null, end: ok, key })) }
  /** stop early. Scenes tidy up after themselves in their finally blocks */
  cancel(key?: string) { const out = this.runs.filter(r => key === undefined || r.key === key); this.runs = this.runs.filter(r => !out.includes(r)); for (const r of out) { for (const s of r.stack.reverse()) s.return(); r.end(false) } }
  update(dt: number) {
    dt *= this.speed; for (const r of [...this.runs]) {
      r.wait = Math.max(r.wait - dt, -dt); if (r.wait > 0) continue; if (r.until) { if (!r.until(dt)) continue; r.until = null }
      for (let guard = 0; guard < 40; guard++) {
        const s = r.stack[r.stack.length - 1]; if (!s) { this.runs = this.runs.filter(q => q !== r); r.end(true); break } let n: IteratorResult<Beat, void>; try { n = s.next() } catch (e) { console.error(e); this.cancel(r.key); break }
        if (n.done) { r.stack.pop(); continue } const v = n.value; if (typeof v === 'number') { r.wait = v + Math.min(0, r.wait); if (r.wait > 0) break; continue } if (v instanceof Playing) { r.until = () => v.done || v.ending; break } if (typeof v === 'function') { r.until = v; break } if (v && typeof v === 'object') { r.stack.push(v as Script); continue } break
      }
    }
  }
}
