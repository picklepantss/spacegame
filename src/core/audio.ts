import * as THREE from 'three'
import type { Mix } from '../places/place'
import { clamp, rnd } from './math'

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
  mute(m: boolean) { this.on = !m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05) }
  suspend(s: boolean) { if (this.ctx) (s ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}) }
  private at(p?: THREE.Vector3, reach = 9): [number, number] { if (!p) return [1, 0]; const d = p.clone().sub(this.listener), l = d.length(); return [1 / (1 + Math.pow(l / reach, 2) * 3), clamp(d.dot(this.right) / Math.max(l, 1.5), -0.8, 0.8)] }
  private out(vol: number, p?: THREE.Vector3, reach?: number) { const c = this.ctx!, [v, pan] = this.at(p, reach), g = c.createGain(), s = c.createStereoPanner(); g.gain.value = vol * v; s.pan.value = pan; g.connect(s); s.connect(this.sfx); return g }
  private tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, p?: THREE.Vector3, delay = 0, atk = 0.006, dest?: AudioNode) { const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + delay, o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(1, t + atk); e.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(e); e.connect(dest ?? this.out(vol, p)); o.start(t); o.stop(t + dur + 0.02) }
  private puff(f: number, q: number, dur: number, vol: number, p?: THREE.Vector3, type: BiquadFilterType = 'bandpass', delay = 0) { const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + delay, s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(b); b.connect(e); e.connect(this.out(vol, p)); s.start(t, Math.random()); s.stop(t + dur + 0.02) }
  step(hard: number, wood = false) { this.puff(wood ? 420 : 950 + rnd(-120, 120), 1.4, 0.07, 0.5 + hard * 0.5); this.tone(wood ? 150 : 105, 58, 0.07, 'sine', 0.10 + hard * 0.10) }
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
  bell(p?: THREE.Vector3) { this.tone(784, 780, 0.6, 'sine', 0.16, p); this.tone(622, 618, 0.8, 'sine', 0.16, p, 0.3) }
  // --- the Yoohoo. Its noises go through their own small speaker, so they can be cut off
  private tin: GainNode | null = null; private speaker() { const c = this.ctx!; if (!this.tin) { const g = c.createGain(), b = c.createBiquadFilter(); b.type = 'highpass'; b.frequency.value = 260; g.connect(b); b.connect(this.sfx); this.tin = g } return this.tin }
  hush() { if (this.tin && this.ctx) { const g = this.tin; g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03); this.tin = null; setTimeout(() => g.disconnect(), 400) } }
  /** somebody small, singing \u201Coo\u201D */
  private sing(f0: number, f1: number, dur: number, vol: number, at = 0, size = 1) { const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + at, o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), e = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.94, t); o.frequency.linearRampToValueAtTime(f0, t + 0.05); o.frequency.setValueAtTime(f0, t + dur * 0.55); o.frequency.linearRampToValueAtTime(f1, t + dur); v.frequency.value = 6.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f0 * 0.018, t + dur * 0.7); v.connect(vg); vg.connect(o.frequency)
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + 0.045); e.gain.setValueAtTime(vol, t + dur * 0.7); e.gain.linearRampToValueAtTime(0, t + dur); for (const [f, q, g] of [[420, 3.5, 1], [950, 5, 0.42], [2600, 6, 0.06]]) { const b = c.createBiquadFilter(), h = c.createGain(); b.type = 'bandpass'; b.frequency.value = f * size; b.Q.value = q; h.gain.value = g; o.connect(b); b.connect(h); h.connect(e) } e.connect(this.speaker()); for (const x of [o, v]) { x.start(t); x.stop(t + dur + 0.05) } }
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
    if (what === 'scrape') { this.puff(1300, 1.2, 0.5, 0.5, p); this.puff(700, 2, 0.4, 0.35, p) } else if (what === 'drip') this.tone(1500, 900, 0.09, 'sine', 0.09, p); else if (what === 'whistle') { [[1180, 0], [1320, 0.17], [1050, 0.36]].forEach(([f, d]) => this.tone(f, f * 1.03, 0.15, 'sine', 0.05, p, d)) }
    else if (what === 'gasp') { this.puff(2400, 0.8, 0.22, 0.7, p); this.tone(500, 900, 0.16, 'triangle', 0.08, p) } else if (what === 'wind') this.tone(180, 420, 0.4, 'triangle', 0.07, p); else if (what === 'zip') { this.puff(1800, 0.6, 0.3, 1, p); this.tone(300, 1300, 0.18, 'sawtooth', 0.05, p) } else if (what === 'burst') { this.puff(900, 0.9, 0.16, 1.2, p); this.tone(240, 130, 0.14, 'square', 0.07, p) }
    else if (what === 'crunch') { for (const d of [0, 0.11, 0.22]) setTimeout(() => this.puff(2100, 2.5, 0.05, 0.7, p), d * 1000) } else if (what === 'stomp') { this.tone(110, 50, 0.12, 'sine', 0.22, p); this.puff(500, 1, 0.09, 0.8, p) } else if (what === 'clap') this.puff(1700, 1.4, 0.06, 1, p);
    else if (what === 'creak') { this.tone(rnd(210, 260), rnd(130, 160), 0.22, 'sawtooth', 0.022, p); this.puff(1500, 3, 0.2, 0.28, p) } else if (what === 'thud') { this.tone(88, 40, 0.18, 'sine', 0.34, p); this.puff(240, 1, 0.14, 1.1, p) } else if (what === 'box') { this.puff(820, 1.6, 0.07, 1.1, p); this.tone(190, 120, 0.06, 'square', 0.05, p) } else if (what === 'fwip') this.puff(2600, 0.9, 0.14, 0.5, p)
    else if (what === 'uhoh') { this.tone(700, 520, 0.11, 'square', 0.05, p); this.tone(520, 340, 0.2, 'square', 0.05, p, 0.14) } else if (what === 'hooray') [[660, 0], [880, 0.08], [1100, 0.16]].forEach(([f, d]) => this.tone(f, f * 1.01, 0.1, 'square', 0.045, p, d)); else if (what === 'land') this.tone(130, 60, 0.09, 'sine', 0.12, p); else this.tone(900, 760, 0.035, 'triangle', 0.06, p)
  }
  boing(p?: THREE.Vector3) { this.tone(150, 420, 0.22, 'sine', 0.2, p); this.tone(420, 240, 0.15, 'sine', 0.12, p, 0.2) }
  squelch(p?: THREE.Vector3) { this.puff(700, 4, 0.16, 1.2, p); this.tone(260, 90, 0.16, 'triangle', 0.13, p) }
  bounce(p: THREE.Vector3) { this.tone(190, 80, 0.12, 'triangle', 0.22, p) }
  /** a busload of nobody's language, through a window */
  chat(pitch: number, wave: OscillatorType, p: THREE.Vector3) { const f = pitch * rnd(0.85, 1.35); this.tone(f, f * rnd(0.8, 1.25), rnd(0.05, 0.11), wave === 'sine' ? 'triangle' : wave, wave === 'sawtooth' || wave === 'square' ? 0.035 : 0.08, p) }
  beep(p: THREE.Vector3) { [880, 1175, 1568].forEach((f, i) => this.tone(f, f, 0.07, 'square', 0.045, p, i * 0.08)) }
  /** a parcel arriving by tube */
  thoomp(p: THREE.Vector3) { this.puff(340, 1.6, 0.26, 1.3, p); this.tone(210, 74, 0.20, 'sine', 0.20, p); this.tone(1180, 1170, 0.18, 'sine', 0.035, p, 0.16) }
  arcade(p: THREE.Vector3) { [880, 660, 990, 440, 1320, 220].forEach((f, i) => this.tone(f, f * 1.2, 0.07, 'square', 0.05, p, i * 0.07)) }
  /** listener, jukebox distance, engine, water and hatch loops */
  update(pos: THREE.Vector3, right: THREE.Vector3, x: Mix, dt: number) {
    const { inside, open, engine } = x
    this.listener.copy(pos); this.right.copy(right); const c = this.ctx; if (!c) return; const t = c.currentTime, d = x.music ? pos.distanceTo(x.music) : 1e3; this.music.gain.setTargetAtTime(inside ? 0.40 : 0.44 / (1 + Math.pow(d / 9, 2)), t, 0.25); this.musicLP.frequency.setTargetAtTime(inside ? 5200 : 420 + open * 1900 * clamp(1 - d / 26, 0, 1), t, 0.2); this.hum.gain.setTargetAtTime(inside ? 0.05 : 0.16, t, 0.4)
    this.bus.gain.setTargetAtTime(engine.v * 0.16 * this.at(engine.p, 10)[0], t, 0.1); this.busOsc.frequency.setTargetAtTime(46 + engine.v * 34, t, 0.15); this.water.gain.setTargetAtTime(x.water ? 0.34 * clamp(1 - pos.distanceTo(x.water) / 26, 0, 1) * (0.75 + 0.25 * Math.sin(t * 0.9)) : 0, t, 0.3); const hd = x.hum ? pos.distanceTo(x.hum) : 99; this.hatch.gain.setTargetAtTime((x.awake ? 0.13 : 0.05) * clamp(1 - hd / 9, 0, 1) ** 2 * (0.7 + 0.3 * Math.sin(t * 1.4)), t, 0.2)
    if (this.on) { while (this.next < t + 0.25) this.play(this.next - t); this.padT -= dt; if (this.padT < 0) { this.padT = rnd(9, 17); const r = [196, 220, 246.9, 293.7, 329.6, 392][Math.floor(rnd(6))]; for (const [m, dl] of [[1, 0], [1.5, 0.5], [2.25, 1.1]]) this.tone(r * m, r * m * 0.998, 4.2, 'sine', 0.020, undefined, dl, 1.2) } } else this.next = t + 0.1
  }
  // --- a small lounge band: bass, vibes, brushes. Three moods on the jukebox.
  private play(at: number) {
    const bpm = [104, 128, 78][this.tune], b8 = 30 / bpm, i = this.beat % 8, sw = i % 2 ? b8 * 0.28 : 0, songs = [[[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]], [[0, 3, 7, 10], [0, 3, 7, 10], [5, 8, 12, 15], [7, 10, 14, 17]], [[0, 4, 7, 14], [5, 9, 12, 16], [4, 7, 11, 14], [2, 5, 9, 12]]][this.tune], ch = songs[this.bar % 4], hz = (n: number) => 130.8 * Math.pow(2, n / 12), v = (f: number, d: number, vol: number, type: OscillatorType, dl = 0, atk = 0.005) => { const g = this.ctx!.createGain(); g.gain.value = vol; g.connect(this.music); this.tone(f, f, d, type, 1, undefined, Math.max(0, at) + sw + dl, atk, g) }
    if (i % 2 === 0) { const w = [ch[0], ch[2], ch[0] + 12, ch[2]][i / 2]; v(hz(w) / 2, 0.34, 0.42, 'triangle') } if (this.tune === 1 ? i === 3 || i === 6 : i === 2 || i === 5) ch.slice(1).forEach(n => v(hz(n) * 2, 0.45, 0.07, 'sine', 0, 0.01))
    const mel = [[0, -1, 2, -1, 3, 2, -1, 1], [0, 0, -1, 3, -1, 2, 3, -1], [3, -1, -1, 2, -1, -1, 1, -1]][this.tune][(i + this.bar * 3) % 8]; if (mel >= 0 && (this.bar % 8 > 1)) { const f = hz(ch[mel]) * 4; v(f, 0.7, 0.13, 'sine'); v(f * 3.98, 0.12, 0.03, 'sine') }
    if (i % 2 || i === 4) { const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = this.next + sw; s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 5000; g.gain.setValueAtTime(i === 4 ? 1.6 : 0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); s.connect(f); f.connect(g); g.connect(this.music); s.start(t, Math.random()); s.stop(t + 0.09) }
    this.next += b8; this.beat++; if (this.beat % 8 === 0) this.bar++
  }
}
