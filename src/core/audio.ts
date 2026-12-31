import * as THREE from 'three'
import type { Mix } from '../places/place'
import { choose, clamp, rnd } from './math'

/** what you're walking on */ export type Underfoot = 'path' | 'wood' | 'deck' | 'stair' | 'grate' | 'rug' | 'tile' | 'grass' | 'bark'
/** what you're breathing */ export type Aboard = 'hall' | 'bridge' | 'galley' | 'cabin' | 'bath' | 'landing' | 'passage' | 'lane'
/** the air in the pipe: how high, how narrow, how much. What's turning over underneath: how high, how much. And the long note: which one, how much */
const AIR: Record<Aboard | 'out', number[]> = {
  out: [420, 0.6, 0, 120, 0, 82.4, 0], lane: [480, 0.5, 0.016, 95, 0.02, 82.4, 0.004], passage: [230, 1.5, 0.085, 90, 0.15, 65.4, 0.016], hall: [640, 0.8, 0.066, 150, 0.09, 110, 0.009], bridge: [400, 0.6, 0.044, 120, 0.11, 82.4, 0.010], galley: [780, 0.9, 0.054, 170, 0.08, 123.5, 0.013], cabin: [310, 0.6, 0.042, 105, 0.12, 73.4, 0.012], bath: [1080, 1.2, 0.062, 160, 0.05, 98, 0.005], landing: [540, 0.8, 0.054, 130, 0.09, 92.5, 0.008],
}
/** Every sound is synthesised here; there are no audio files. */
export class Sound {
  ctx: AudioContext | null = null; on = true; private master!: GainNode; private sfx!: GainNode; private hum!: GainNode; private music!: GainNode; private musicLP!: BiquadFilterNode; private bus!: GainNode; private busOsc!: OscillatorNode; private noise!: AudioBuffer; private beat = 0; private next = 0; private listener = new THREE.Vector3(); private right = new THREE.Vector3(1, 0, 0); tune = 0; private bar = 0; private pad!: GainNode; private padT = 6; private hatch!: GainNode; private water!: GainNode
  start() {
    if (this.ctx) { this.ctx.resume().catch(() => {}); return } const AC = window.AudioContext ?? (window as any).webkitAudioContext; if (!AC) return
    try { const c = (this.ctx = new AC()); c.resume().catch(() => {}); const g = (v: number, to: AudioNode) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n }
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(c.destination); this.master = g(this.on ? 0.8 : 0, comp); this.sfx = g(0.9, this.master); this.musicLP = c.createBiquadFilter(); this.musicLP.type = 'lowpass'; this.musicLP.frequency.value = 500; this.musicLP.connect(this.master); this.music = g(0, this.musicLP); this.pad = g(0.5, this.master)
      const b = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.2 }
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 170; this.hum = g(0.16, this.master); s.connect(lp); lp.connect(this.hum); s.start(); for (const [f, v] of [[54, 0.05], [81.2, 0.022]]) { const o = c.createOscillator(); o.frequency.value = f; const q = g(v, this.master); o.connect(q); o.start() }
      this.bus = g(0, this.master); this.busOsc = c.createOscillator(); this.busOsc.type = 'sawtooth'; this.busOsc.frequency.value = 60; const bl = c.createBiquadFilter(); bl.type = 'lowpass'; bl.frequency.value = 260; this.busOsc.connect(bl); bl.connect(this.bus); this.busOsc.start()
      { const w = c.createBufferSource(), f = c.createBiquadFilter(); w.buffer = b; w.loop = true; w.playbackRate.value = 0.6; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.8; this.water = g(0, this.master); w.connect(f); f.connect(this.water); w.start() }
      this.hatch = g(0, this.master); const h1 = c.createOscillator(), h2 = c.createOscillator(); h1.type = 'triangle'; h1.frequency.value = 98; h2.type = 'sine'; h2.frequency.value = 147.6; const hg = g(0.5, this.hatch); h1.connect(hg); h2.connect(hg); h1.start(); h2.start(); this.next = c.currentTime + 0.1
    } catch { this.ctx = null }
  }
  /** a wooden box meeting something that wasn't going anywhere */
  bonk(k: number, p?: THREE.Vector3) { this.tone(170 + 60 * k, 62, 0.13, 'square', 0.05 + k * 0.10, p); this.tone(320, 120, 0.10, 'triangle', 0.06 + k * 0.10, p); this.puff(520, 1.2, 0.12, 0.35 + k * 0.7, p); if (k > 0.55) this.tone(720, 690, 0.25, 'sine', 0.05, p, 0.03) }
  beepAt(f: number, dur = 0.2) { this.tone(f, f, dur, 'square', 0.07); this.tone(f * 2, f * 2, dur, 'triangle', 0.05) }
  whoosh(k: number, p?: THREE.Vector3) { this.puff(700, 0.8, 0.5, 0.5 + k * 0.4, p); this.puff(1900, 0.7, 0.35, 0.35, p, 'bandpass', 0.05); this.tone(180, 620 + 200 * k, 0.32, 'sawtooth', 0.045, p) }
  /** what it's got for an engine. v: how fast, body: a fan (0) or a hundred and forty years of yeast (1), skid: is it going sideways? */
  motor(v: number, body: number, skid: number) {
    const c = this.ctx; if (!c) return; let m = this.mo; if (!m) { if (v <= 0) return; const g = (x: number, to: AudioNode) => { const n = c.createGain(); n.gain.value = x; n.connect(to); return n }, out = g(0, this.master), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(out); const o = c.createOscillator(), o2 = c.createOscillator(), t = c.createOscillator(), tg = g(0.5, lp), dp = c.createGain(); dp.gain.value = 0.35; dp.connect(tg.gain); o.type = 'sawtooth'; o2.type = 'triangle'; t.type = 'sine'; o.connect(tg); o2.connect(tg); t.connect(dp); o.start(); o2.start(); t.start(); const s = c.createBufferSource(), f = c.createBiquadFilter(), sk = g(0, this.master); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 2.2; s.connect(f); f.connect(sk); s.start(); const r = c.createBufferSource(), rf = c.createBiquadFilter(), rg = g(0, this.master); r.buffer = this.noise; r.loop = true; r.playbackRate.value = 0.8; rf.type = 'bandpass'; rf.frequency.value = 240; rf.Q.value = 0.7; r.connect(rf); rf.connect(rg); r.start(); m = this.mo = { out, lp, o, o2, t, sk, f, rg } }
    const T = c.currentTime, set = (p: AudioParam, x: number, k = 0.06) => p.setTargetAtTime(x, T, k), hz = 38 + v * 62 + body * 6; set(m.o.frequency, hz); set(m.o2.frequency, hz * 2.01); set(m.t.frequency, 7 + v * 16); set(m.lp.frequency, 260 + v * 700); set(m.out.gain, v <= 0 ? 0 : 0.02 + body * (0.05 + v * 0.05)); set(m.sk.gain, skid * 0.10 * Math.min(1, v * 1.4), 0.05); set(m.f.frequency, 1100 + v * 500); set(m.rg.gain, v <= 0 ? 0 : Math.min(1, v) * 0.55)
  } private mo: { out: GainNode; lp: BiquadFilterNode; o: OscillatorNode; o2: OscillatorNode; t: OscillatorNode; sk: GainNode; f: BiquadFilterNode; rg: GainNode } | null = null
  mute(m: boolean) { this.on = !m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05) }
  suspend(s: boolean) { if (this.ctx) (s ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}) }
  private at(p?: THREE.Vector3, reach = 9): [number, number] { if (!p) return [1, 0]; const d = p.clone().sub(this.listener), l = d.length(); return [1 / (1 + Math.pow(l / reach, 2) * 3), clamp(d.dot(this.right) / Math.max(l, 1.5), -0.8, 0.8)] }
  /** how shut the door is between here and there. 0: it isn't. 1: you'd have to shout */ shut: ((p: THREE.Vector3) => number) | null = null
  private out(vol: number, p?: THREE.Vector3, reach?: number) { const c = this.ctx!, [v, pan] = this.at(p, reach), m = p && this.shut ? this.shut(p) : 0, g = c.createGain(), s = c.createStereoPanner(); g.gain.value = vol * v * (1 - 0.35 * m); s.pan.value = pan; if (m > 0.04) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 5200 * Math.pow(0.075, m); f.Q.value = 0.4; g.connect(f); f.connect(s) } else g.connect(s); s.connect(this.sfx); return g }
  private tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, p?: THREE.Vector3, delay = 0, atk = 0.006, dest?: AudioNode) { const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + delay, o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(1, t + atk); e.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(e); e.connect(dest ?? this.out(vol, p)); o.start(t); o.stop(t + dur + 0.02) }
  private puff(f: number, q: number, dur: number, vol: number, p?: THREE.Vector3, type: BiquadFilterType = 'bandpass', delay = 0) { const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + delay, s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(b); b.connect(e); e.connect(this.out(vol, p)); s.start(t, Math.random()); s.stop(t + dur + 0.02) }
  step(hard: number, on: boolean | Underfoot = false) {
    if (typeof on !== 'boolean' && on !== 'path' && on !== 'wood') { this.tread(hard, on); return } const wood = on === true || on === 'wood'; this.puff(wood ? 420 : 950 + rnd(-120, 120), 1.4, 0.07, 0.5 + hard * 0.5); this.tone(wood ? 150 : 105, 58, 0.07, 'sine', 0.10 + hard * 0.10) }
  /** what's underfoot. A home that used to be a ship is mostly rubber over metal: soft on top, and then the rest of it answers. p, k: somebody else's feet, and how much of them you can hear. up: how far up the stairs */
  tread(hard: number, on: Underfoot, p?: THREE.Vector3, k = 1, up = 0) {
    const h = (0.55 + hard * 0.45) * k, r = rnd(0.94, 1.07)
    if (on === 'deck') { this.puff(560 * r, 1.1, 0.06, 0.50 * h, p); this.tone(96 * r, 58, 0.09, 'sine', 0.15 * h, p); this.tone(268 * r, 262 * r, 0.16, 'sine', 0.012 * h, p, 0.008) }
    else if (on === 'stair') { const f = (190 + up * 110) * r; this.puff(900 * r, 1.4, 0.045, 0.42 * h, p); this.tone(f, f * 0.985, 0.24, 'triangle', 0.036 * h, p); this.tone(f * 2.71, f * 2.69, 0.10, 'sine', 0.010 * h, p); this.tone(110, 64, 0.07, 'sine', 0.10 * h, p) }
    else if (on === 'grate') { this.puff(1500 * r, 1.8, 0.05, 0.36 * h, p); this.tone(330 * r, 322 * r, 0.20, 'triangle', 0.022 * h, p); this.tone(120, 70, 0.07, 'sine', 0.09 * h, p) }
    else if (on === 'rug') { this.puff(300 * r, 0.8, 0.07, 0.62 * h, p); this.tone(84, 52, 0.07, 'sine', 0.09 * h, p) } else if (on === 'tile') { this.puff(1750 * r, 1.8, 0.035, 0.46 * h, p); this.tone(150 * r, 92, 0.05, 'sine', 0.10 * h, p) }
    else if (on === 'grass') { this.puff(2700 * r, 0.7, 0.09, 0.15 * h, p); this.puff(520 * r, 0.8, 0.06, 0.38 * h, p); this.tone(88, 52, 0.06, 'sine', 0.06 * h, p) } else if (on === 'bark') { this.puff(1250 * r, 0.9, 0.05, 0.42 * h, p); this.puff(2500 * r, 0.8, 0.06, 0.15 * h, p, 'bandpass', 0.03) }
    if (this.air === 'passage' && !p) for (const [d, v] of [[0.13, 0.22], [0.27, 0.09]]) this.puff(620 * r, 1.4, 0.07, v * h, undefined, 'bandpass', d)
  }
  jump() { this.tone(230, 460, 0.16, 'triangle', 0.13); this.puff(1500, 0.8, 0.08, 0.25) }
  land(v: number) { this.tone(130, 46, 0.13, 'sine', clamp(v * 0.045, 0.08, 0.35)); this.puff(620, 1, 0.1, clamp(v * 0.14, 0.2, 1)) }
  /** one syllable of nobody's language */
  blip(pitch: number, wave: OscillatorType = 'square', p?: THREE.Vector3) { const c = this.ctx; if (!c || !this.on) return; const f = pitch * rnd(0.88, 1.18), t = c.currentTime, o = c.createOscillator(), b = c.createBiquadFilter(), e = c.createGain(), d = rnd(0.05, 0.085); o.type = wave; o.frequency.setValueAtTime(f * 1.05, t); o.frequency.linearRampToValueAtTime(f * rnd(0.85, 1.1), t + d); b.type = 'bandpass'; b.frequency.setValueAtTime(rnd(500, 1500), t); b.frequency.linearRampToValueAtTime(rnd(600, 1900), t + d); b.Q.value = 1.6; e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(1, t + 0.012); e.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(b); b.connect(e); e.connect(this.out(0.16, p)); o.start(t); o.stop(t + d + 0.02) }
  pop() { this.tone(420, 700, 0.07, 'triangle', 0.12) }
  tick() { this.tone(900, 760, 0.035, 'triangle', 0.06) }
  no() { this.tone(200, 150, 0.14, 'square', 0.05) }
  star() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, 0.32, 'triangle', 0.13, undefined, i * 0.075)) }
  fanfare() { [[392, 0], [523, 0.13], [659, 0.26], [784, 0.39], [659, 0.55], [784, 0.66], [1047, 0.8]].forEach(([f, d]) => { this.tone(f, f, 0.42, 'triangle', 0.13, undefined, d); this.tone(f / 2, f / 2, 0.3, 'square', 0.03, undefined, d) }) }
  door(p: THREE.Vector3) { this.puff(1800, 0.7, 0.34, 0.5, p); this.tone(620, 930, 0.10, 'sine', 0.10, p, 0.02) ; this.tone(930, 1240, 0.12, 'sine', 0.08, p, 0.12) }
  /** a door with some weight to it: the seal lets go, it breathes, and something soft catches it. Nothing beeps. k: how much door there is */
  hatchway(what: 'unlatch' | 'go' | 'stop' | 'back' | 'shut' | 'stick' | 'free' | 'hello' | 'no' | 'thanks', p: THREE.Vector3, k = 1) {
    if (what === 'unlatch') { this.tone(96, 56, 0.09, 'sine', 0.15 * k, p); this.puff(420, 1.6, 0.06, 0.5 * k, p) } else if (what === 'go') { this.puff(2500, 0.7, 0.20, 0.36, p); this.puff(1250, 0.8, 0.46, 0.26, p, 'bandpass', 0.04); this.tone(66, 98, 0.5, 'triangle', 0.030 * k, p, 0, 0.12) }
    else if (what === 'stop') { this.puff(480, 1.2, 0.08, 0.45 * k, p); this.tone(104, 66, 0.09, 'sine', 0.085 * k, p) } else if (what === 'back') { this.puff(1500, 0.6, 0.55, 0.17, p); this.tone(92, 64, 0.8, 'triangle', 0.024 * k, p, 0, 0.16) }
    else if (what === 'shut') { this.tone(82, 45, 0.15, 'sine', 0.19 * k, p); this.puff(300, 1.2, 0.11, 0.6 * k, p); this.puff(1900, 0.9, 0.14, 0.13, p, 'bandpass', 0.05) } else if (what === 'stick') { this.tone(170, 118, 0.16, 'sawtooth', 0.026, p); this.puff(900, 3, 0.10, 0.5, p); for (const d of [0.14, 0.23, 0.31]) this.puff(640, 3, 0.04, 0.3, p, 'bandpass', d) }
    else if (what === 'free') { this.tone(150, 70, 0.12, 'triangle', 0.13, p); this.puff(700, 1.4, 0.10, 0.7, p) } else if (what === 'no') { this.tone(196, 185, 0.28, 'sine', 0.07, p, 0, 0.03) }
    else for (const [f, d] of what === 'hello' ? [[587, 0], [880, 0.16]] : [[587, 0], [740, 0.12], [880, 0.24], [1175, 0.40]]) { this.tone(f, f * 0.999, 0.75, 'sine', 0.055, p, d, 0.02); this.tone(f * 2, f * 2, 0.30, 'sine', 0.012, p, d, 0.02) }
  }
  bell(p?: THREE.Vector3) { this.tone(784, 780, 0.6, 'sine', 0.16, p); this.tone(622, 618, 0.8, 'sine', 0.16, p, 0.3) }
  // --- the Yoohoo. Its noises go through their own small speaker, so they can be cut off
  private tin: GainNode | null = null; private speaker() { const c = this.ctx!; if (!this.tin) { const g = c.createGain(), b = c.createBiquadFilter(); b.type = 'highpass'; b.frequency.value = 260; g.connect(b); b.connect(this.sfx); this.tin = g } return this.tin }
  hush() { if (this.tin && this.ctx) { const g = this.tin; g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03); this.tin = null; setTimeout(() => g.disconnect(), 400) } }
  /** somebody small, singing \u201Coo\u201D */
  private sing(f0: number, f1: number, dur: number, vol: number, at = 0, size = 1) { const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + at, o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), e = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.94, t); o.frequency.linearRampToValueAtTime(f0, t + 0.05); o.frequency.setValueAtTime(f0, t + dur * 0.55); o.frequency.linearRampToValueAtTime(f1, t + dur); v.frequency.value = 6.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f0 * 0.018, t + dur * 0.7); v.connect(vg); vg.connect(o.frequency)
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + 0.045); e.gain.setValueAtTime(vol, t + dur * 0.7); e.gain.linearRampToValueAtTime(0, t + dur); for (const [f, q, g] of [[420, 3.5, 1], [950, 5, 0.42], [2600, 6, 0.06]]) { const b = c.createBiquadFilter(), h = c.createGain(); b.type = 'bandpass'; b.frequency.value = f * size; b.Q.value = q; h.gain.value = g; o.connect(b); b.connect(h); h.connect(e) } e.connect(this.speaker()); for (const x of [o, v]) { x.start(t); x.stop(t + dur + 0.05) } }
  /** and somebody singing, over there. size: the smaller they are, the bigger this is. rough: how far off the note they start. vib: how much they've been told about breathing */
  note(p: THREE.Vector3, f: number, dur: number, o: { vol?: number; at?: number; size?: number; vib?: number; rough?: number; reach?: number } = {}) {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + (o.at ?? 0), v = o.vol ?? 0.12, z = o.size ?? 1, s = c.createOscillator(), w = c.createOscillator(), wg = c.createGain(), e = c.createGain(), end = Math.max(0.09, dur); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * (1 + (o.rough ?? -0.04)), t); s.frequency.linearRampToValueAtTime(f, t + 0.07); w.frequency.value = rnd(5.1, 6.3); wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(f * (o.vib ?? 0.010), t + end * 0.6); w.connect(wg); wg.connect(s.frequency)
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + 0.045); e.gain.setValueAtTime(v, t + end * 0.78); e.gain.linearRampToValueAtTime(0, t + end); for (const [q, k, g] of [[540, 3.2, 1], [1080, 5, 0.5], [2750, 6, 0.10]]) { const b = c.createBiquadFilter(), h = c.createGain(); b.type = 'bandpass'; b.frequency.value = q * z; b.Q.value = k; h.gain.value = g; s.connect(b); b.connect(h); h.connect(e) } e.connect(this.out(1, p, o.reach ?? 14)); for (const x of [s, w]) { x.start(t); x.stop(t + end + 0.05) }
  }
  private pip(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, at = 0) { if (this.ctx) this.tone(f0, f1, dur, type, vol, undefined, at, 0.006, this.speaker()) }
  yoo(what: string, k = 1) {
    if (!this.ctx) return; if (what === 'click') { this.pip(rnd(1500, 1700), 900, 0.025, 'square', 0.05); this.puff(3200, 2, 0.02, 0.35) } else if (what === 'yes') { this.pip(330, 500, 0.09, 'triangle', 0.16); this.puff(700, 1.5, 0.04, 0.5) } else if (what === 'back') { this.pip(300, 190, 0.1, 'triangle', 0.16); this.puff(500, 1.5, 0.04, 0.5) }
    else if (what === 'send') { [660, 880, 1175].forEach((f, i) => this.pip(f, f * 1.1, 0.07, 'square', 0.05, 0.04 + i * 0.06)) } else if (what === 'point') { [880, 880, 1320].forEach((f, i) => this.pip(f, f, 0.08, 'square', 0.05, i * 0.11)) } else if (what === 'no') this.pip(260, 200, 0.16, 'square', 0.05); else if (what === 'there') [1320, 1100, 1320, 1760].forEach((f, i) => this.pip(f, f, 0.09, 'square', 0.05, i * 0.1))
    else if (what === 'hang') { for (const d of [0.02, 0.14]) this.pip(392, 330, 0.09, 'square', 0.05, d) } else if (what === 'up') { this.puff(2000, 1, 0.05, 0.5); this.pip(500, 760, 0.08, 'triangle', 0.12, 0.03) } else if (what === 'out') { for (const d of [0, 0.42]) this.pip(440, 440, 0.32, 'sine', 0.06 * k, d) } else if (what === 'letter') { this.sing(720, 760, 0.15, 0.30 * k); this.sing(590, 560, 0.2, 0.30 * k, 0.17) }
  }
  /** who it sounds like when it rings. Returns how long it goes on for */
  jingle(id: string, k = 1): number {
    if (!this.ctx) return 1; if (id === 'yoohoo') { this.sing(784, 800, 0.36, 0.5 * k); this.sing(622, 600, 0.55, 0.5 * k, 0.40); return 1.0 } if (id === 'nib') { for (let i = 0; i < 3; i++) { this.sing(1180, 1240, 0.16, 0.34 * k, i * 0.36, 1.7); this.sing(930, 880, 0.16, 0.34 * k, i * 0.36 + 0.17, 1.7) } this.sing(1320, 700, 0.4, 0.3 * k, 1.1, 1.7); return 1.55 }
    if (id === 'bus') { for (let i = 0; i < 4; i++) this.pip(988, 988, 0.17, 'square', 0.055 * k, i * 0.33); return 1.35 } if (id === 'hum') { [[392, 0], [440, 0.26], [523, 0.52], [440, 0.86]].forEach(([f, d]) => this.sing(f, f * 0.99, d === 0.86 ? 0.5 : 0.24, 0.5 * k, d, 0.8)); return 1.45 }
    if (id === 'robots') { const q = [1200, 2200, 1200, 2200, 1650, 1850, 980, 1180]; q.forEach((f, i) => this.pip(f, f * (i % 3 ? 1 : 1.3), 0.09, i % 2 ? 'square' : 'sawtooth', 0.035 * k, i * 0.085)); if (this.on) for (let i = 0; i < 3; i++) setTimeout(() => this.puff([1700, 2600, 2100][i], 1.2, 0.2, 0.55 * k), 700 + i * 190); return 1.35 } return 1
  }
  /** number six's front door. The last note has been flat since they moved in */
  /** ding, and then dong. Or only the one, if somebody hasn't let go yet */
  chime(p?: THREE.Vector3, k = 1, part?: 'ding' | 'dong') { for (const [f, d, v] of part === 'ding' ? [[988, 0, 0.15]] : part === 'dong' ? [[784, 0, 0.13], [612, 0.13, 0.16]] : [[988, 0, 0.13], [784, 0.13, 0.13], [612, 0.27, 0.15]]) { this.tone(f, f * 0.997, 0.5, 'triangle', v * k, p, d); this.tone(f * 2.76, f * 2.75, 0.12, 'sine', v * 0.25 * k, p, d) } }
  ding(p: THREE.Vector3) { for (const d of [0, 0.13]) { this.tone(2100, 2090, 0.25, 'sine', 0.13, p, d); this.tone(3140, 3130, 0.14, 'sine', 0.05, p, d) } }
  honk(p: THREE.Vector3) { for (const d of [0, 0.22]) { this.tone(311, 308, 0.17, 'sawtooth', 0.12, p, d); this.tone(392, 389, 0.17, 'square', 0.05, p, d) } }
  clunk(p: THREE.Vector3) { this.tone(120, 60, 0.12, 'square', 0.12, p); this.puff(500, 2, 0.12, 0.9, p); this.tone(170, 90, 0.1, 'square', 0.08, p, 0.2); this.puff(900, 2, 0.1, 0.7, p, 'bandpass', 0.2) }
  /** small noises that belong to somebody's body language */
  act(what: string, p?: THREE.Vector3) {
    if (what === 'burp') { this.tone(120, 74, 0.34, 'sawtooth', 0.12, p); this.tone(96, 60, 0.30, 'square', 0.07, p, 0.02); this.puff(300, 1.5, 0.3, 0.8, p); return }
    if (what === 'scrape') { this.puff(1300, 1.2, 0.5, 0.5, p); this.puff(700, 2, 0.4, 0.35, p) } else if (what === 'drip') this.tone(1500, 900, 0.09, 'sine', 0.09, p); else if (what === 'whistle') { [[1180, 0], [1320, 0.17], [1050, 0.36]].forEach(([f, d]) => this.tone(f, f * 1.03, 0.15, 'sine', 0.05, p, d)) }
    else if (what === 'steam') this.puff(3000, 0.7, 0.55, 0.075, p); else if (what === 'gasp') { this.puff(2400, 0.8, 0.22, 0.7, p); this.tone(500, 900, 0.16, 'triangle', 0.08, p) } else if (what === 'wind') this.tone(180, 420, 0.4, 'triangle', 0.07, p); else if (what === 'zip') { this.puff(1800, 0.6, 0.3, 1, p); this.tone(300, 1300, 0.18, 'sawtooth', 0.05, p) } else if (what === 'burst') { this.puff(900, 0.9, 0.16, 1.2, p); this.tone(240, 130, 0.14, 'square', 0.07, p) }
    else if (what === 'crunch') { for (const d of [0, 0.11, 0.22]) setTimeout(() => this.puff(2100, 2.5, 0.05, 0.7, p), d * 1000) } else if (what === 'stomp') { this.tone(110, 50, 0.12, 'sine', 0.22, p); this.puff(500, 1, 0.09, 0.8, p) } else if (what === 'clap') this.puff(1700, 1.4, 0.06, 1, p);
    else if (what === 'swanee') { this.tone(1560, 420, 1.55, 'sine', 0.055, p, 0.30, 0.05); this.tone(3120, 840, 1.55, 'sine', 0.010, p, 0.30, 0.05); this.puff(1500, 0.8, 1.7, 0.30, p, 'bandpass', 0.35) } else if (what === 'squeal') { this.tone(620, 1180, 0.55, 'sawtooth', 0.016, p, 0, 0.04); this.tone(1180, 540, 1.0, 'triangle', 0.045, p, 0.5, 0.03); this.puff(2100, 2.2, 1.4, 0.35, p) } else if (what === 'scrabble') { for (let i = 0; i < 11; i++) { this.tone(rnd(760, 1050), rnd(1200, 1500), 0.055, 'triangle', 0.045, p, i * 0.098); this.puff(2600, 1.6, 0.05, 0.30, p, 'bandpass', i * 0.098) } } else if (what === 'creak') { this.tone(rnd(210, 260), rnd(130, 160), 0.22, 'sawtooth', 0.022, p); this.puff(1500, 3, 0.2, 0.28, p) } else if (what === 'thud') { this.tone(88, 40, 0.18, 'sine', 0.34, p); this.puff(240, 1, 0.14, 1.1, p) } else if (what === 'box') { this.puff(820, 1.6, 0.07, 1.1, p); this.tone(190, 120, 0.06, 'square', 0.05, p) } else if (what === 'fwip') this.puff(2600, 0.9, 0.14, 0.5, p)
    else if (what === 'uhoh') { this.tone(700, 520, 0.11, 'square', 0.05, p); this.tone(520, 340, 0.2, 'square', 0.05, p, 0.14) } else if (what === 'hooray') [[660, 0], [880, 0.08], [1100, 0.16]].forEach(([f, d]) => this.tone(f, f * 1.01, 0.1, 'square', 0.045, p, d)); else if (what === 'land') this.tone(130, 60, 0.09, 'sine', 0.12, p); else if (what === 'clink') { const f = rnd(2300, 3300); this.tone(f, f * 0.995, 0.16, 'sine', 0.045, p); this.tone(f * 1.52, f * 1.51, 0.08, 'sine', 0.020, p) } else if (what === 'tap') { this.puff(1500, 2.4, 0.04, 0.5, p); this.tone(330, 210, 0.05, 'triangle', 0.07, p) } else if (what === 'paper') { this.puff(3600, 0.7, 0.16, 0.30, p); this.puff(2100, 0.9, 0.10, 0.22, p, 'bandpass', 0.07) } else if (what === 'rustle') { for (const d of [0, 0.09, 0.2]) this.puff(4200, 0.8, 0.07, 0.28, p, 'bandpass', d) } else if (what === 'shriek') { this.tone(620, 1500, 0.34, 'sawtooth', 0.045, p, 0, 0.03); this.tone(1240, 1900, 0.22, 'triangle', 0.05, p, 0.10) } else if (what === 'ooh') [[300, 0], [380, 0.02], [470, 0.05], [230, 0.03]].forEach(([f, d]) => this.tone(f, f * 1.35, 0.5, 'triangle', 0.045, p, d, 0.10)); else this.tone(900, 760, 0.035, 'triangle', 0.06, p)
  }
  /** a string with nothing wrong with it */
  pluck(p?: THREE.Vector3, f = 392) { this.tone(f, f * 0.995, 0.9, 'triangle', 0.16, p); this.tone(f * 2.01, f * 2, 0.4, 'sine', 0.05, p); this.tone(f * 3.02, f * 3, 0.16, 'square', 0.012, p); this.puff(2600, 3, 0.03, 0.5, p) }
  /** one note of a squeezebox, and maybe the oompah under it */
  reed(f: number, bass: number, p: THREE.Vector3, v = 1) { if (v <= 0.01) return; this.tone(f, f, 0.30, 'sawtooth', 0.016 * v, p, 0, 0.03); this.tone(f * 1.006, f * 1.006, 0.30, 'square', 0.008 * v, p, 0, 0.03); if (bass) this.tone(bass, bass, 0.22, 'sawtooth', 0.020 * v, p, 0, 0.02) }
  /** a small glass bell, or a flower that thinks it's one */
  tinkle(f: number, p: THREE.Vector3, v = 0.1) { this.tone(f, f * 0.999, 1.1, 'sine', v, p); this.tone(f * 2.76, f * 2.74, 0.34, 'sine', v * 0.32, p); this.tone(f * 5.4, f * 5.3, 0.10, 'sine', v * 0.12, p) }
  boing(p?: THREE.Vector3) { this.tone(150, 420, 0.22, 'sine', 0.2, p); this.tone(420, 240, 0.15, 'sine', 0.12, p, 0.2) }
  squelch(p?: THREE.Vector3) { this.puff(700, 4, 0.16, 1.2, p); this.tone(260, 90, 0.16, 'triangle', 0.13, p) }
  bounce(p: THREE.Vector3) { this.tone(190, 80, 0.12, 'triangle', 0.22, p) }
  /** a busload of nobody's language, through a window */
  chat(pitch: number, wave: OscillatorType, p: THREE.Vector3) { const f = pitch * rnd(0.85, 1.35); this.tone(f, f * rnd(0.8, 1.25), rnd(0.05, 0.11), wave === 'sine' ? 'triangle' : wave, wave === 'sawtooth' || wave === 'square' ? 0.035 : 0.08, p) }
  beep(p: THREE.Vector3) { [880, 1175, 1568].forEach((f, i) => this.tone(f, f, 0.07, 'square', 0.045, p, i * 0.08)) }
  /** a parcel arriving by tube */
  thoomp(p: THREE.Vector3) { this.puff(340, 1.6, 0.26, 1.3, p); this.tone(210, 74, 0.20, 'sine', 0.20, p); this.tone(1180, 1170, 0.18, 'sine', 0.035, p, 0.16) }
  arcade(p: THREE.Vector3) { [880, 660, 990, 440, 1320, 220].forEach((f, i) => this.tone(f, f * 1.2, 0.07, 'square', 0.05, p, i * 0.07)) }
  // --- what a place sounds like when nobody's doing anything: air in a pipe, something turning over underneath, and one long note you'd only notice if it stopped
  private duct: { d: BiquadFilterNode; dg: GainNode; r: BiquadFilterNode; rg: GainNode; h: OscillatorNode[]; hg: GainNode } | null = null; private air: Aboard | '' = ''; private airT = 5
  private pipes() {
    const c = this.ctx!, s = c.createBufferSource(), d = c.createBiquadFilter(), r = c.createBiquadFilter(), g = () => { const n = c.createGain(); n.gain.value = 0; n.connect(this.master); return n }, dg = g(), rg = g(), hg = g(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.91; d.type = 'bandpass'; r.type = 'lowpass'; s.connect(d); d.connect(dg); s.connect(r); r.connect(rg); s.start(0, 0.7); const h = [1, 1.498].map((m, i) => { const o = c.createOscillator(), v = c.createGain(); o.type = 'sine'; o.frequency.value = 90 * m; v.gain.value = i ? 0.4 : 1; o.connect(v); v.connect(hg); o.start(); return o }); return { d, dg, r, rg, h, hg }
  }
  private breathe(kind: Aboard | '', t: number, dt: number) {
    if (!kind && !this.duct) return; const D = (this.duct ??= this.pipes()), A = AIR[kind || 'out'], sigh = 0.86 + 0.14 * Math.sin(t * 0.21) * Math.sin(t * 0.083 + 1), T = 0.45
    if (kind !== this.air) { this.air = kind; this.airT = Math.min(this.airT, rnd(3, 9)) } D.d.frequency.setTargetAtTime(A[0], t, T); D.d.Q.setTargetAtTime(A[1], t, T); D.dg.gain.setTargetAtTime(A[2] * sigh, t, T); D.r.frequency.setTargetAtTime(A[3], t, T); D.rg.gain.setTargetAtTime(A[4], t, T); D.h.forEach((o, i) => o.frequency.setTargetAtTime(A[5] * (i ? 1.498 : 1), t, T)); D.hg.gain.setTargetAtTime(A[6] * sigh, t, T)
    if (!kind || !this.on || (this.airT -= dt) > 0) return; const at = this.listener.clone().add(new THREE.Vector3(rnd(-4, 4), rnd(0, 2), rnd(-4, 4)))
    // now and then, something. Never twice at the same distance, and never loud enough to turn round for
    if (kind === 'lane') { this.airT = rnd(26, 60); this.passing() } else if (kind === 'bath') { this.airT = rnd(5, 13); const f = rnd(1150, 1500); this.tone(f, f * 0.62, 0.07, 'sine', 0.045, at); this.tone(f * 0.98, f * 0.6, 0.06, 'sine', 0.016, at, 0.11) }
    else if (kind === 'cabin' && Math.random() < 0.6) { this.airT = rnd(20, 45); this.passing(0.6) } else { this.airT = rnd(13, 34); const f = rnd(210, 390); this.tone(f, f * 0.985, 0.7, 'sine', 0.018, at); this.tone(f * 2.4, f * 2.36, 0.22, 'sine', 0.007, at); this.puff(1400, 5, 0.02, 0.10, at) } // the hull, cooling
  }
  /** something large going past outside, a long way off, on its way to somebody else's Saturday */
  passing(k = 1) {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime, d = rnd(5, 8), way = Math.random() < 0.5 ? 1 : -1, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(), o = c.createOscillator(), og = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(130, t); f.frequency.linearRampToValueAtTime(330, t + d * 0.45); f.frequency.linearRampToValueAtTime(110, t + d)
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.20 * k, t + d * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + d); p.pan.setValueAtTime(-0.7 * way, t); p.pan.linearRampToValueAtTime(0.7 * way, t + d); o.type = 'triangle'; o.frequency.setValueAtTime(76, t); o.frequency.setValueAtTime(76, t + d * 0.3); o.frequency.linearRampToValueAtTime(68, t + d * 0.65); og.gain.value = 0.10; o.connect(og); og.connect(g); s.connect(f); f.connect(g); g.connect(p); p.connect(this.master); s.start(t, Math.random()); o.start(t); s.stop(t + d); o.stop(t + d)
  }
  /** a tree full of lamps, when the air moves */
  /** it starts to sing, and then somebody inside turns it down */
  kettle(p: THREE.Vector3) { this.puff(3200, 0.8, 2.3, 0.10, p); this.tone(560, 1010, 1.5, 'sine', 0.020, p, 0.2, 0.35); this.tone(1010, 700, 0.8, 'sine', 0.018, p, 1.65, 0.05); this.tone(1128, 2022, 1.5, 'sine', 0.005, p, 0.2, 0.35) }
  bulbs(p: THREE.Vector3) { const n = 1 + Math.floor(rnd(3)); let d = 0; for (let i = 0; i < n; i++) { const f = 1174.7 * [1, 1.125, 1.25, 1.5, 1.6875][Math.floor(rnd(5))]; this.tone(f, f * 0.998, 1.9, 'sine', 0.022, p, d, 0.012); this.tone(f * 2.76, f * 2.75, 0.35, 'sine', 0.004, p, d); d += rnd(0.16, 0.5) } }
  // --- a roomful of people, none of whom you can quite make out
  private crowd: GainNode | null = null; private crowdLP!: BiquadFilterNode
  /** three loops of different lengths, so it never comes round the same way twice. Made one voice at a time, so nobody notices it being made */
  private babble() {
    const c = this.ctx!, out = (this.crowd = c.createGain()), lp = (this.crowdLP = c.createBiquadFilter()), R = 22050, jobs: (() => void)[] = []; out.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 400; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260; out.connect(hp); hp.connect(lp); lp.connect(this.master)
    const VOWEL = [[730, 1090], [570, 840], [300, 870], [270, 2290], [530, 1840], [660, 1720], [440, 1020], [490, 1350]]
    for (const [k, secs] of [7.3, 9.1, 11.9].entries()) {
      const N = Math.floor(secs * R), b = c.createBuffer(1, N, R), d = b.getChannelData(0)
      /** one syllable: a buzz, through a mouth */
      const say = (t: number, dur: number, f0: number, f1: number, F: number[], vol: number, size: number) => {
        const n = Math.floor(dur * R), at = Math.floor(t * R), co = F.map((f, i) => { const r = Math.exp((-Math.PI * (i ? 130 : 90)) / R); return [2 * r * Math.cos((2 * Math.PI * f * size) / R), -r * r, 1 - r] }); let p = Math.random(), a1 = 0, a2 = 0, b1 = 0, b2 = 0
        for (let i = 0; i < n; i++) { const q = i / n; p += (f0 + (f1 - f0) * q) / R; const s = (2 * (p % 1) - 1) * vol * Math.pow(Math.sin(Math.PI * q), 0.7), x = co[0][0] * a1 + co[0][1] * a2 + s * co[0][2] * 6, y = co[1][0] * b1 + co[1][1] * b2 + s * co[1][2] * 4; a2 = a1; a1 = x; b2 = b1; b1 = y; d[(at + i) % N] += x * 0.7 + y * 1.5 }
      }
      for (let v = 0; v < 8; v++) jobs.push(() => {
        const f = [96, 118, 140, 172, 205, 240, 290, 350][v] * rnd(0.92, 1.08), size = 0.8 + f / 520, vol = rnd(0.10, 0.22) * (v < 2 ? 1.2 : 0.9); let t = rnd(0, 1.2)
        while (t < secs - 0.4) {
          if (Math.random() < 0.13) { const h = 3 + Math.floor(rnd(4)); for (let i = 0; i < h && t < secs; i++, t += 0.17) say(t, 0.11, f * (1.75 - i * 0.12), f * (1.4 - i * 0.12), VOWEL[0], vol * (1.4 - i * 0.16), size) } // somebody's laughed
          else { const n = 3 + Math.floor(rnd(9)), up = Math.random() < 0.25; for (let i = 0; i < n && t < secs; i++) { const q = i / n, w = f * (1.16 - q * 0.26 + (up && i === n - 1 ? 0.35 : 0)) * rnd(0.94, 1.08), l = rnd(0.09, 0.20); say(t, l, w, w * rnd(0.88, 1.06), choose(VOWEL), vol * rnd(0.6, 1.1), size); t += l * rnd(0.85, 1.15) } }
          t += rnd(0.3, 2.0)
        }
      })
      jobs.push(() => { const s = c.createBufferSource(), p = c.createStereoPanner(); s.buffer = b; s.loop = true; p.pan.value = [-0.65, 0.6, 0][k]; s.connect(p); p.connect(out); s.start() })
    }
    const go = () => { jobs.shift()?.(); if (jobs.length) setTimeout(go, 24) }; setTimeout(go, 200)
  }
  /** listener, jukebox distance, engine, water and hatch loops */
  update(pos: THREE.Vector3, right: THREE.Vector3, x: Mix, dt: number) {
    const { inside, open, engine } = x
    this.listener.copy(pos); this.right.copy(right); const c = this.ctx; if (!c) return; const t = c.currentTime; this.breathe(x.air ?? '', t, dt); const d = x.music ? pos.distanceTo(x.music) : 1e3; const r = x.room; this.band = r?.band ?? ''; this.music.gain.setTargetAtTime((inside ? 0.40 : 0.44 / (1 + Math.pow(d / 9, 2))) * (r?.duck ?? 1), t, 0.25); if (r && !this.crowd) this.babble(); if (this.crowd) { this.crowd.gain.setTargetAtTime((r?.v ?? 0) * 0.07, t, r && r.v < 0.1 ? 0.14 : 0.6); this.crowdLP.frequency.setTargetAtTime(r?.lp ?? 400, t, 0.3) } this.musicLP.frequency.setTargetAtTime(inside ? 5200 : 420 + open * 1900 * clamp(1 - d / 26, 0, 1), t, 0.2); this.hum.gain.setTargetAtTime(inside ? 0.05 : x.air && x.air !== 'lane' ? 0.06 : 0.16, t, 0.4)
    this.bus.gain.setTargetAtTime(engine.v * 0.16 * this.at(engine.p, 10)[0], t, 0.1); this.busOsc.frequency.setTargetAtTime(46 + engine.v * 34, t, 0.15); this.water.gain.setTargetAtTime(x.water ? 0.34 * clamp(1 - pos.distanceTo(x.water) / 26, 0, 1) * (0.75 + 0.25 * Math.sin(t * 0.9)) : 0, t, 0.3); const hd = x.hum ? pos.distanceTo(x.hum) : 99; this.hatch.gain.setTargetAtTime((x.awake ? 0.13 : 0.05) * clamp(1 - hd / 9, 0, 1) ** 2 * (0.7 + 0.3 * Math.sin(t * 1.4)), t, 0.2)
    if (this.on) { while (this.next < t + 0.25) this.play(this.next - t); this.padT -= dt; if (this.padT < 0) { this.padT = rnd(9, 17); const r = [196, 220, 246.9, 293.7, 329.6, 392][Math.floor(rnd(6))]; for (const [m, dl] of [[1, 0], [1.5, 0.5], [2.25, 1.1]]) this.tone(r * m, r * m * 0.998, 4.2, 'sine', 0.020, undefined, dl, 1.2) } } else this.next = t + 0.1
  }
  // --- the tune at the front of every episode: vibes, a walking bass, brushes, and a theremin that would rather be somewhere else
  /** beats: how much of it. 8 is all of it. The last chord lands on beats * 0.6 seconds, and hangs about */
  theme(beats = 8) {
    const c = this.ctx; if (!c || !this.on) return; const B = 0.6, T0 = c.currentTime + 0.06, from = 8 - beats, out = c.createGain(), hz = (n: number) => 130.8 * Math.pow(2, n / 12), t = (b: number) => (b - from) * B; out.gain.value = 0.9; out.connect(this.master)
    const to = (vol: number) => { const g = c.createGain(); g.gain.value = vol; g.connect(out); return g }, v = (b: number, n: number, d: number, vol: number, type: OscillatorType = 'sine', atk = 0.005, k = 1) => { if (t(b) > -0.01) this.tone(hz(n) * k, hz(n) * k, d, type, 1, undefined, 0.06 + t(b), atk, to(vol)) }, vibe = (b: number, n: number, d: number, vol: number) => { v(b, n, d, vol); v(b, n, 0.13, vol * 0.20, 'sine', 0.002, 3.98) }
    // the bass takes the stairs
    for (const [b, n] of [[0, 0], [1, 4], [2, 9], [3, 7], [4, 5], [5, 9], [6, 7], [7, 11]]) { v(b, n - 12, 0.46, 0.34, 'triangle', 0.008); v(b, n, 0.16, 0.05, 'triangle', 0.004) } v(8, -12, 2.6, 0.36, 'triangle', 0.008)
    // chords in between the beats, the way you'd put plates down
    for (const [b, ch] of [[0.64, [4, 7, 11]], [1.64, [4, 7, 11]], [2.64, [4, 7, 12]], [4.64, [4, 9, 12]], [5.64, [4, 9, 12]], [6.64, [5, 9, 14]], [7.32, [5, 9, 11]]] as [number, number[]][]) ch.forEach((n, i) => v(b, n + 12, 0.42, 0.055, 'sine', 0.006 + i * 0.004))
    for (const [b, n, d] of [[0, 28, 1.1], [1.64, 26, 0.5], [2, 19, 0.7], [3, 21, 0.9], [4, 21, 1.1], [5.64, 23, 0.5], [6, 28, 0.7], [7, 26, 0.8]]) vibe(b, n, d, 0.16)
    ;[0, 7, 14, 16, 21, 26, 31].forEach((n, i) => vibe(8 + i * 0.085, n + 12, 2.6 - i * 0.08, 0.085)); vibe(9.5, 40, 1.6, 0.035)
    for (let b = from; b < 8; b += 0.5) { const on = b % 1 === 0, at = T0 + t(on ? b : b + 0.14), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), k = on && b % 2 === 1 ? 0.85 : 0.40; s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 5400; g.gain.setValueAtTime(k, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.08); s.connect(f); f.connect(g); g.connect(out); s.start(at, Math.random()); s.stop(at + 0.1) }
    { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), e = c.createGain(), line: [number, number][] = [[0, 16], [2, 12], [3, 16], [4, 17], [6, 14], [7, 17], [8, 19]]; o.type = 'sine'; l.frequency.value = 5.4; l.connect(lg); lg.connect(o.frequency); const first = line.filter(([b]) => b >= from)[0]; o.frequency.setValueAtTime(hz(first[1]) * 1.5, T0); e.gain.setValueAtTime(0.0001, T0)
      for (const [b, n] of line) if (b >= from) { const at = T0 + t(b), f = hz(n) * 2; o.frequency.setTargetAtTime(f, at, 0.055); lg.gain.setTargetAtTime(f * (b === 8 ? 0.018 : 0.009), at, 0.3) }
      e.gain.linearRampToValueAtTime(0.055, T0 + 0.35); e.gain.setValueAtTime(0.055, T0 + t(8) + 0.5); e.gain.linearRampToValueAtTime(0.0001, T0 + t(8) + 2.6); o.connect(e); e.connect(out); for (const x of [o, l]) { x.start(T0); x.stop(T0 + t(8) + 2.7) } }
    setTimeout(() => out.disconnect(), (t(8) + 5) * 1000)
  }
  // --- a small lounge band: bass, vibes, brushes. Three moods on the jukebox.
  private band: '' | 'full' | 'late' = ''; private slid = 0
  /** upstairs they've got vibes, a double bass, and somebody who plays the theremin and doesn't like to be asked about it. Late on he's gone home */
  private lounge(at: number, late: boolean) {
    const c = this.ctx!, b8 = 30 / (late ? 74 : 96), i = this.beat % 8, bar = this.bar % 16, ch = [[0, 4, 7, 11], [0, 4, 7, 11], [2, 5, 9, 12], [7, 11, 14, 17], [4, 7, 11, 14], [9, 13, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]][bar % 8], hz = (n: number) => 130.8 * Math.pow(2, n / 12), t = Math.max(0, at), to = (vol: number) => { const g = c.createGain(); g.gain.value = vol; g.connect(this.music); return g }, v = (f: number, d: number, vol: number, type: OscillatorType, dl = 0, atk = 0.005) => this.tone(f, f, d, type, 1, undefined, t + dl, atk, to(vol))
    const w = i === 0 ? ch[0] : i === 3 || i === 4 ? ch[2] : i === 7 ? ch[0] : -1; if (w >= 0) v(hz(w) / 2, i === 3 || i === 7 ? 0.2 : 0.5, late ? 0.30 : 0.38, 'triangle')
    if ((bar % 2 ? [0, 3, 6] : [2, 5]).includes(i)) ch.slice(1).forEach((n, k) => { v(hz(n) * 2, late ? 1.6 : 0.9, 0.10, 'sine', k * (late ? 0.05 : 0.012), 0.008); v(hz(n) * 7.96, 0.10, 0.008, 'sine', k * 0.012) })
    if (bar % 8 === 7 && i === 4) [0, 1, 2, 3, 2, 1, 2, 3].forEach((q, k) => v(hz(ch[q]) * (k > 3 ? 4 : 2), 0.8, 0.06, 'sine', (k * b8) / 2))
    if (late) { if (bar % 4 === 1 && i % 2 === 0) v(hz(ch[[3, 1, 2, 0][i / 2]]) * 4, 1.8, 0.11, 'sine') } else {
      if (i % 2 || i === 4) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), T = this.next; s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 5600; g.gain.setValueAtTime(i === 4 ? 1.1 : 0.55, T); g.gain.exponentialRampToValueAtTime(0.001, T + 0.09); s.connect(f); f.connect(g); g.connect(this.music); s.start(T, Math.random()); s.stop(T + 0.11) } if ((bar % 2 ? [2, 4] : [0, 3, 6]).includes(i)) v(1760, 0.03, 0.05, 'triangle')
      const L = bar < 8 ? [] : [[[0, 16, 5], [5, 19, 3]], [[0, 23, 7]], [[0, 21, 5], [5, 17, 3]], [[0, 14, 7]], [[0, 19, 5], [5, 23, 3]], [[0, 25, 4], [4, 21, 4]], [[0, 17, 4], [4, 21, 4]], [[0, 19, 3], [3, 17, 2], [5, 14, 3]]][bar - 8]
      for (const [q, n, len] of L) if (q === i) { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), e = c.createGain(), T = c.currentTime + t, f = hz(n) * 2, d = len * b8; o.type = 'sine'; o.frequency.setValueAtTime(this.slid || f * 0.7, T); o.frequency.exponentialRampToValueAtTime(f, T + 0.13); this.slid = f; l.frequency.value = 5.6; lg.gain.setValueAtTime(0, T); lg.gain.linearRampToValueAtTime(f * 0.016, T + d * 0.6); l.connect(lg); lg.connect(o.frequency); e.gain.setValueAtTime(0.0001, T); e.gain.linearRampToValueAtTime(0.10, T + 0.09); e.gain.setValueAtTime(0.10, T + d * 0.86); e.gain.linearRampToValueAtTime(0.0001, T + d + 0.05); o.connect(e); e.connect(this.music); for (const x of [o, l]) { x.start(T); x.stop(T + d + 0.1) } }
    }
    this.next += b8; this.beat++; if (this.beat % 8 === 0) this.bar++
  }
  private play(at: number) {
    if (this.band) return this.lounge(at, this.band === 'late')
    const bpm = [104, 128, 78][this.tune], b8 = 30 / bpm, i = this.beat % 8, sw = i % 2 ? b8 * 0.28 : 0, songs = [[[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]], [[0, 3, 7, 10], [0, 3, 7, 10], [5, 8, 12, 15], [7, 10, 14, 17]], [[0, 4, 7, 14], [5, 9, 12, 16], [4, 7, 11, 14], [2, 5, 9, 12]]][this.tune], ch = songs[this.bar % 4], hz = (n: number) => 130.8 * Math.pow(2, n / 12), v = (f: number, d: number, vol: number, type: OscillatorType, dl = 0, atk = 0.005) => { const g = this.ctx!.createGain(); g.gain.value = vol; g.connect(this.music); this.tone(f, f, d, type, 1, undefined, Math.max(0, at) + sw + dl, atk, g) }
    if (i % 2 === 0) { const w = [ch[0], ch[2], ch[0] + 12, ch[2]][i / 2]; v(hz(w) / 2, 0.34, 0.42, 'triangle') } if (this.tune === 1 ? i === 3 || i === 6 : i === 2 || i === 5) ch.slice(1).forEach(n => v(hz(n) * 2, 0.45, 0.07, 'sine', 0, 0.01))
    const mel = [[0, -1, 2, -1, 3, 2, -1, 1], [0, 0, -1, 3, -1, 2, 3, -1], [3, -1, -1, 2, -1, -1, 1, -1]][this.tune][(i + this.bar * 3) % 8]; if (mel >= 0 && (this.bar % 8 > 1)) { const f = hz(ch[mel]) * 4; v(f, 0.7, 0.13, 'sine'); v(f * 3.98, 0.12, 0.03, 'sine') }
    if (i % 2 || i === 4) { const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = this.next + sw; s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 5000; g.gain.setValueAtTime(i === 4 ? 1.6 : 0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); s.connect(f); f.connect(g); g.connect(this.music); s.start(t, Math.random()); s.stop(t + 0.09) }
    this.next += b8; this.beat++; if (this.beat % 8 === 0) this.bar++
  }
}
