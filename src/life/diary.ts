/** What has happened so far, in one small record in the browser: where you were, what you had on, what you did and what you found. If it can't be kept, the game still plays; it just forgets. */
const KEY = 'perigee-saturday'
export type Wear = 'day' | 'pj' | 'gran'
interface Record_ { v: 1; day: number; mins: number; did: Record<string, [number, number]>; kv: Record<string, unknown> }
const blank = (): Record_ => ({ v: 1, day: 1, mins: 0, did: {}, kv: {} })

export class Diary {
  private d = blank(); private dirty = false; private t = 0; /** is there anything to go back to? */ fresh = true
  /** fired the first time something is written down, and every time after */ onNote = (_what: string, _n: number) => {}
  /** write it down, but don't make a fuss about it */ quietly(what: string) { const e = this.d.did[what] ?? [0, 0]; this.d.did[what] = [e[0] + 1, Math.round(this.d.mins * 10) / 10]; this.dirty = true }
  constructor() {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record_ | null; if (s && s.v === 1 && s.did && s.kv) { this.d = { ...blank(), ...s }; this.fresh = !this.d.did['got up'] } } catch { /* blocked, or scribbled on */ }
    addEventListener('pagehide', () => this.save()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.save() })
  }
  /** write something down. Returns how many times that makes it */
  did(what: string) { const e = this.d.did[what] ?? [0, 0]; this.d.did[what] = [e[0] + 1, Math.round(this.d.mins * 10) / 10]; this.dirty = true; this.onNote(what, e[0] + 1); return e[0] + 1 }
  times(what: string) { return this.d.did[what]?.[0] ?? 0 }
  /** minutes of play since; a very long time if never */
  since(what: string) { const e = this.d.did[what]; return e ? this.d.mins - e[1] : 1e9 }
  /** everything so far, in the order it last happened */
  get list() { return Object.entries(this.d.did).sort((a, b) => a[1][1] - b[1][1]).map(([k, [n]]) => [k, n] as [string, number]) }
  get<T>(k: string, or: T): T { return (this.d.kv[k] as T | undefined) ?? or }
  put(k: string, v: unknown) { this.d.kv[k] = v; this.dirty = true }
  get day() { return this.d.day } get mins() { return this.d.mins }
  /** once in a lifetime */
  first(what: string) { return this.did(what) === 1 }
  update(dt: number) { this.d.mins += dt / 60; if ((this.t += dt) > 4) { this.t = 0; if (this.dirty) this.save() } }
  save() { this.before(); try { localStorage.setItem(KEY, JSON.stringify(this.d)); this.dirty = false } catch { /* fine */ } }
  /** a last look round for anything worth writing down */ before = () => {}
  /** start Saturday over */
  wipe() { this.before = () => {}; try { localStorage.removeItem(KEY); localStorage.removeItem('perigee-lane') } catch { /* fine */ } this.d = blank(); this.dirty = false; this.save = () => {} }
}
