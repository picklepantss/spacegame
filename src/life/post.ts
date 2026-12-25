/** Everything anybody's written to him, kept in the diary. Who wrote it, what they said, whether he's looked. */
import type { Diary } from './diary'

export interface Letter { who: string; text: string; /** minutes into it all */ at: number; mine?: boolean; seen?: boolean; /** things he could say back */ ask?: string[]; /** which letter this was, for whoever's waiting to hear */ key?: string }
export interface Missed { who: string; at: number }
const MOST = 70

export class Post {
  all: Letter[]; missed: Missed[]; /** something's come */ onNew = (_l: Letter) => {}; /** he's written back */ onReply = (_l: Letter, _k: number) => {}
  constructor(private D: Diary) { this.all = D.get<Letter[]>('post', []).slice(-MOST); this.missed = D.get<Missed[]>('missed', []) }
  private keep() { if (this.all.length > MOST) this.all.splice(0, this.all.length - MOST); this.D.put('post', this.all); this.D.put('missed', this.missed) }
  add(who: string, text: string, o: { ask?: string[]; key?: string; mine?: boolean } = {}) { const l: Letter = { who, text, at: Math.round(this.D.mins * 10) / 10, ...o, seen: o.mine }; if (!o.mine) for (const q of this.all) if (q.who === who && q.ask) delete q.ask; this.all.push(l); this.keep(); if (!o.mine) this.onNew(l); return l }
  miss(who: string) { this.missed.push({ who, at: this.D.mins }); this.missed = this.missed.slice(-9); this.keep() }
  unread(who?: string) { let n = 0; for (const l of this.all) if (!l.seen && (!who || l.who === who)) n++; return n }
  read(who: string) { let any = false; for (const l of this.all) if (l.who === who && !l.seen) { l.seen = true; any = true } const m = this.missed.length; this.missed = this.missed.filter(q => q.who !== who); if (any || m !== this.missed.length) this.keep() }
  /** everybody who's written, the latest first */
  get who() { const o: string[] = []; for (let i = this.all.length - 1; i >= 0; i--) if (!o.includes(this.all[i].who)) o.push(this.all[i].who); return o }
  from(who: string) { return this.all.filter(l => l.who === who) }
  last(who: string) { for (let i = this.all.length - 1; i >= 0; i--) if (this.all[i].who === who) return this.all[i]; return null }
  answer(l: Letter, k: number) { const s = l.ask?.[k]; if (!s) return; delete l.ask; this.add(l.who, s, { mine: true }); this.onReply(l, k) }
}
