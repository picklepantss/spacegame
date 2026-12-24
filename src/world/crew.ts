import * as THREE from 'three'
import { clamp, damp, rnd, sat, smooth, wrap } from '../core/math'
import { Actor } from '../characters/actor'
import type { Ctx } from '../characters/npc'
import { Bubbles, Voice, voice } from './robots'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** seat side: -1 is the bus's right. yaw is where they'd rather be looking; nosy is how fast they notice you */
interface Kid { k: string; yaw: number; nosy: number; hz: number; wave: OscillatorType; say: string[]; talk: number; look: number; lx: number; ly: number; hi: number; v: Voice }
/** The Saturday Club: nine passengers, ten heads, one driver at the end of a long week. */
export class Crew extends Actor {
  kids: Kid[] = []; onChat: (hz: number, w: OscillatorType, p: THREE.Vector3) => void = () => {}; private base: Record<string, THREE.Vector3> = {}; private turn = 0; private turnT = 0; private who = 0; private babble = 0; private barkT = 3; private throwT = 6; private blowT = 0; private wink: Record<string, number> = {}; planes: { o: THREE.Object3D; v: THREE.Vector3; t: number }[] = []; private pi = 0; muffle = 1
  constructor(private bubbles: Bubbles) { super() }
  async load(n = 'crew') {
    await super.load(n); this.warm = 0.55; for (const k in this.bones) this.base[k] = this.bones[k].position.clone()
    const add = (k: string, yaw: number, nosy: number, hz: number, wave: OscillatorType, say: string[]) => { const kid = { k, yaw, nosy, hz, wave, say, talk: 0, look: 0, lx: 0, ly: 0, hi: rnd(6), v: voice(k, k, hz, () => this.bonePos(k + '_head').add(V(0, 0.55, 0)), wave) }; this.kids.push(kid); this.wink[k] = rnd(1, 5) }
    add('bun', 0.95, 0.5, 380, 'square', ['And THEN she took the gravity off!', 'I\u2019m not finished.', 'It was HUGE.']); add('neck', -0.95, 0.5, 250, 'triangle', ['She did NOT.', 'Go on.', 'My brother\u2019s got two of those.']); add('horn', -0.5, 0.7, 520, 'sawtooth', ['AGAIN! AGAIN!', 'Faster!', 'I\u2019m ALLOWED!', 'BUMP! Do the BUMP!']); add('ears', 1.3, 1, 300, 'triangle', ['HELLO, PAVEMENT!', 'Hi Ham! HAM! It\u2019s HAM!', 'I can see your house!', 'Nice head!'])
    add('twin', -0.9, 0.35, 330, 'square', ['Are we there yet?', 'We\u2019ve been there twice.', 'Tell him to stop copying me.']); add('nap', 0.25, 0, 180, 'triangle', []); add('plane', -1.25, 0.8, 410, 'square', ['Incoming!', 'It\u2019s aerodynamic.', 'Can I have it back?']); add('cap', 1.25, 0.8, 470, 'sine', ['Blub.', 'That one\u2019s yours.', 'I made that.']); add('imp', Math.PI, 0.6, 600, 'sawtooth', ['BLEEEEH!', 'NYEH NYEH!', 'Your bus isn\u2019t here!']); add('dri', 0, 0, 105, 'sawtooth', ['Sit down. All of you. All heads.', 'Eyes on the road. Six of them.', 'No, we can\u2019t go round again.', 'Whose is this sandwich?']); return this
  }
  private set(k: string, x: number, y: number, z: number, up = 0) { const b = this.bones[k]; if (!b) return; b.rotation.set(x, y, z, 'YXZ'); b.position.copy(this.base[k]); b.position.y += up }
  live(c: Ctx, speed: number, sway: number) {
    const dt = c.dt, t = c.t, host = this.root.parent!, eye = host.worldToLocal(c.eye.clone()), dist = c.player.distanceTo(host.getWorldPosition(V())), K = (k: string) => this.kids.find(q => q.k === k)!; this.time += dt
    // who has the floor
    this.turnT -= dt; if (this.turnT < 0) { this.turnT = rnd(0.7, 2.3); this.turn = 1 - this.turn; K(this.turn ? 'bun' : 'neck').talk = this.turnT * 0.85; this.who = 1 - this.who; K('twin').talk = rnd(0.6, 1.6); if (Math.random() < 0.6) K('horn').talk = rnd(0.5, 1.4) }
    this.babble -= dt; const loud = this.kids.filter(q => q.talk > 0); if (loud.length && this.babble < 0 && dist < 17) { this.babble = rnd(0.09, 0.26); const q = loud[Math.floor(rnd(loud.length))]; this.onChat(q.hz * 1.35, q.wave, this.bonePos(q.k)) }
    this.barkT -= dt; if (this.barkT < 0 && dist < 9.5) { this.barkT = rnd(2.6, 5); const q = this.kids.filter(q => q.say.length)[Math.floor(rnd(9))]; q.talk = 1.3; c.bark(q.v.npc, q.say[Math.floor(rnd(q.say.length))], 2.2) }
    for (const q of this.kids) {
      const { k } = q, b = this.base[k], dx = eye.x - b.x, dz = eye.z - b.z, want = wrap(Math.atan2(dx, dz) - q.yaw), see = dist < 10 && q.nosy > 0 && Math.abs(want) < 2.2 && (q.nosy > 0.6 || Math.sin(t * 0.5 + q.hi) > 0.1) ? 1 : 0; q.look = damp(q.look, see, 4, dt); q.lx = damp(q.lx, clamp(want, -1.25, 1.25), 7, dt); q.ly = damp(q.ly, clamp(-Math.atan2(eye.y - b.y - 0.5, Math.max(0.8, Math.hypot(dx, dz))), -0.5, 0.5), 7, dt); q.talk = Math.max(0, q.talk - dt)
      const m = q.talk > 0 ? 0.35 + 0.75 * Math.abs(Math.sin(t * 13 + q.hz)) : 0.28, w = (this.wink[k] -= dt); if (w < -0.12) this.wink[k] = rnd(1.5, 5); const e = this.bones[k + '_eyes']; if (e) e.scale.y = w < 0 ? 0.1 : 1; const mo = this.bones[k + '_mouth']; if (mo) mo.scale.y = damp(mo.scale.y, m, 24, dt)
      const n = q.talk > 0 ? Math.sin(t * 9 + q.hz) * 0.07 : 0, L = q.look, idle = Math.sin(t * 0.7 + q.hi) * 0.18, bump = Math.sin(t * 9 + b.z * 3) * 0.005 * Math.min(1, speed); this.set(k, 0, q.yaw, -sway * 0.5 + Math.sin(t * 1.3 + q.hi) * 0.025, bump); this.set(k + '_head', n + q.ly * L * 0.8, idle * (1 - L) + q.lx * L * 0.8, Math.sin(t * 1.1 + q.hi) * 0.06)
      const hi = L * sat(Math.sin(t * 0.9 + q.hi) * 3); this.set(k + '_aL', 0, 0, 2.5 * hi + Math.sin(t * 11) * 0.4 * hi + 0.05); this.set(k + '_aR', q.talk > 0 ? -0.5 - Math.sin(t * 8) * 0.35 : 0, 0, -0.05)
    }
    const h = K('horn'), hop = Math.abs(Math.sin(t * 5.2)); this.set('horn', 0, h.yaw + Math.sin(t * 2.6) * 0.5, Math.sin(t * 2.6) * 0.12, hop * 0.15); this.set('horn_aL', 0, 0, 2.2 + hop * 0.5); this.set('horn_aR', 0, 0, -2.2 - hop * 0.5)
    const f = K('ears'); this.set('ears', 0.42, f.yaw, 0, 0.05); this.bones.ears.position.x += 0.16; this.set('ears_aL', -0.7, 0, dist < 14 ? 2.0 + Math.sin(t * 12) * 0.5 : 1.2); this.set('ears_aR', -0.9, 0, -0.5)
    const T = K('twin'), aa = this.who; this.set('twin_head', T.talk > 0 && aa ? Math.sin(t * 10) * 0.10 : 0, 0.75, -0.10); this.set('twin_head2', T.talk > 0 && !aa ? Math.sin(t * 10) * 0.10 : 0, -0.75, 0.10); const tm = 0.35 + 0.8 * Math.abs(Math.sin(t * 13)); this.bones.twin_mouth.scale.y = T.talk > 0 && aa ? tm : 0.25; this.bones.twin_mouth2.scale.y = T.talk > 0 && !aa ? tm : 0.25; this.bones.twin_eyes2.scale.y = this.wink.twin < 0 ? 0.1 : 1
    const z = Math.sin(t * 1.5); this.set('nap', 0.10, K('nap').yaw, 0); this.set('nap_head', 0.32 + z * 0.04, 0, -0.30); this.bones.nap_snooze.scale.setScalar(0.35 + 0.65 * smooth(-1, 1, z)); this.bones.nap_mouth.scale.y = 0.6 + z * 0.3
    const imp = Math.sin(t * 9); this.set('imp_aL', -0.5, 0, 2.55 + imp * 0.25); this.set('imp_aR', -0.5, 0, -2.55 + imp * 0.25); this.set('imp_head', Math.sin(t * 4) * 0.12, 0, Math.sin(t * 2.2) * 0.3); this.bones.imp_mouth.scale.y = 1.1
    this.set('dri_mug', smooth(0.6, 1, Math.sin(t * 0.45)) * -0.5, 0, smooth(0.6, 1, Math.sin(t * 0.45)) * 0.5); this.set('dri_bell', 0, 0, Math.sin(t * 3) * 0.06); this.bones.dri_eyes.scale.y *= 0.8
    // the paper plane programme
    this.throwT -= dt; const wind = this.throwT < 0.6 ? 1 - this.throwT / 0.6 : 0; this.set('plane_aR', -1.2 - wind * 1.3, 0, -0.5); if (this.throwT < 0) { this.throwT = rnd(5, 9); if (dist < 24 && this.planes.length) { const p = this.planes[(this.pi = (this.pi + 1) % this.planes.length)], w = host.localToWorld(V(-1.35, 1.9, this.base.plane.z)), o = host.getWorldPosition(V()), out = w.clone().sub(o).setY(0).normalize(); p.o.visible = true; p.o.position.copy(w); p.v.copy(out).multiplyScalar(rnd(2.4, 3.4)).add(V(0, rnd(0.8, 1.4), 0)); p.t = 9; K('plane').talk = 0.8 } }
    for (const p of this.planes) { if (p.t <= 0) continue; p.t -= dt; const g = c.col.ground(p.o.position.x, p.o.position.z) + 0.05; if (p.o.position.y > g) { p.v.y -= 1.5 * dt; p.v.y = Math.max(p.v.y, -0.55); const s = Math.sin(p.t * 2.2) * 0.9 * dt, x = p.v.x; p.v.x = x * Math.cos(s) - p.v.z * Math.sin(s); p.v.z = x * Math.sin(s) + p.v.z * Math.cos(s); p.o.position.addScaledVector(p.v, dt); p.o.rotation.set(-p.v.y * 0.35, Math.atan2(p.v.x, p.v.z), Math.sin(p.t * 2.2) * 0.5, 'YXZ') } else { p.o.position.y = g; p.o.rotation.x = 0; p.o.rotation.z = 0 } if (p.t < 0) p.o.visible = false }
    this.blowT -= dt; if (this.blowT < 0) { this.blowT = Math.sin(t * 0.8) > -0.2 ? rnd(0.06, 0.2) : 0.5; if (dist < 30) { const w = host.localToWorld(V(1.22, 1.72, this.base.cap.z)), o = host.localToWorld(V(0, 1.72, this.base.cap.z)); this.bubbles.emit(w.clone().add(V(0, rnd(-0.1, 0.1), rnd(-0.1, 0.1))), w.clone().sub(o).normalize().multiplyScalar(rnd(0.5, 1.2)).add(V(0, rnd(0, 0.3), 0)), rnd(0.03, 0.09), rnd(2, 4.5)) } } this.set('cap_aR', -1.7, 0, 0.25); this.bones.cap_head.rotation.x -= 0.16
  }
}
