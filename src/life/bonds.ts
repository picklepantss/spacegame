/** Who is fond of whom, and the handful of things people remember about you. Kept in the browser, a few hundred bytes, and nobody minds if it's lost. */
const KEY = 'perigee-lane'
/** before anything has happened: 0 strangers, 1 would lend a kidney */
const START: Record<string, number> = { 'ham+plunk': 0.9, 'ham+iris': 0.85, 'early+ham': 0.9, 'iris+plunk': 0.95, 'early+plunk': 0.75, 'early+iris': 0.5, 'gerald+vander': 1, 'dad+mum': 0.95, 'dad+nib': 0.95, 'mum+nib': 0.95, 'ham+mum': 0.95, 'ham+nib': 0.8, 'dad+ham': 0.95, 'tam+vesper': 0.95, 'nino+presto': 0.7, 'dreel+vander': 0.35, 'oort+vander': 0.7, 'dreel+oort': 0.4, 'fenn+pip': 0.45, 'pip+plunk': 0.5, 'ham+pip': 0.6 }
const pair = (a: string, b: string) => (a < b ? a + '+' + b : b + '+' + a)
interface Save { n: Record<string, number>; b: Record<string, number>; at: Record<string, number> }

export class Bonds {
  private d: Save = { n: {}, b: {}, at: {} }; private dirty = 0
  constructor() { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null; if (s?.n && s.b && s.at) this.d = s } catch { /* a stranger to everybody, then */ } }
  /** how close two people are */
  between(a: string, b: string) { const k = pair(a, b); return Math.min(1, Math.max(0, (START[k] ?? 0.2) + (this.d.b[k] ?? 0))) }
  friends(a: string, b: string) { return this.between(a, b) >= 0.65 }
  /** something nice (or not) passed between them */
  warm(a: string, b: string, by = 0.05) { const k = pair(a, b); this.d.b[k] = Math.min(0.5, Math.max(-0.5, (this.d.b[k] ?? 0) + by)); this.dirty = 1 }
  /** remember that something happened, and how often that makes it */
  onNote = (_what: string) => {}
  note(what: string) { this.onNote(what); this.d.n[what] = (this.d.n[what] ?? 0) + 1; this.d.at[what] = Date.now(); this.dirty = 1; return this.d.n[what] }
  times(what: string) { return this.d.n[what] ?? 0 }
  /** minutes since; a very long time if never */
  since(what: string) { const t = this.d.at[what]; return t ? (Date.now() - t) / 6e4 : 1e9 }
  forget(what: string) { delete this.d.n[what]; delete this.d.at[what]; this.dirty = 1 }
  update(dt: number) { if (this.dirty && (this.dirty += dt) > 3) { this.dirty = 0; try { localStorage.setItem(KEY, JSON.stringify(this.d)) } catch { /* fine */ } } }
}
