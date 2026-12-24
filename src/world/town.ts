import * as THREE from 'three'
import { BASE, bytes, dress, loadGLB, track } from '../core/assets'
import { choose, damp, rnd } from '../core/math'
import { toon } from '../render/materials'
import { paintTexture, U } from '../render/shared'
import { Collide } from './collide'

export interface Anchor { p: number[]; yaw: number; w?: number; d?: number }
/** The scenery of one district: baked geometry, windows, glass, halos, and where everything is. */
export class Town {
  g = new THREE.Group(); data!: any; col!: Collide; nodes!: Map<string, THREE.Object3D>; clear!: THREE.ShaderMaterial; private win = new Float32Array(96).fill(1); private winGoal = new Float32Array(96).fill(1); private winT = 4; private halos!: THREE.InstancedMesh; private light!: THREE.Texture
  at(n: string): THREE.Vector3 { const a = this.data.anchors[n]; if (!a) throw new Error('no anchor ' + n); return new THREE.Vector3(...(a.p as [number, number, number])) }
  yaw(n: string): number { return this.data.anchors[n].yaw }
  /** the direction an anchor's front points (its local -y in Blender is +z here) */
  facing(n: string) { const y = this.yaw(n); return new THREE.Vector3(Math.sin(y), 0, Math.cos(y)) }
  /** files: <id>.json, <id>.glb, and the light and height maps */
  async load(id: string, ground = id + '_ground.png', height = id + '_height.png') {
    this.data = JSON.parse(new TextDecoder().decode(await track(bytes(id + '.json')))); const tex = track(new THREE.TextureLoader().loadAsync(BASE + ground)); this.col = new Collide(this.data.cols, this.data.rect, this.data.dome); await track(this.col.heights(BASE + height))
    const s = await track(loadGLB(id + '.glb')); this.g.add(s); this.nodes = dress(s, 'world', { ground: n => n.startsWith('ground'), hull: n => !n.startsWith('ground') && !/glass|windows|bubbles/.test(n) })
    const t = (this.light = await tex); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uPaint.value = paintTexture()
    for (const [k, o] of this.nodes) { if (o.userData.yaw !== undefined) o.rotation.y = o.userData.yaw; if (/^(town|ground|dome|bubbles)/.test(k)) { o.updateMatrixWorld(); o.matrixAutoUpdate = false; o.traverse(c => { c.matrixAutoUpdate = false }) } }
    this.windows(); this.glass(); this.makeHalos(); this.fit()
    for (let i = 0; i < this.data.windows; i++) this.win[i] = this.winGoal[i] = i % 7 === 3 ? 0 : 1
    this.activate(); return this
  }
  /** this district's light map is the one on the ground */
  activate() { U.uGround.value = this.light; U.uGroundRect.value.fromArray(this.data.rect) }
  /** hang whatever moves */
  protected fit() {}
  private windows() {
    const m = this.nodes.get('windows') as THREE.Mesh
    m.material = new THREE.ShaderMaterial({ uniforms: { uWin: { value: this.win }, uTime: U.uTime }, vertexShader: `attribute vec4 color; attribute vec4 _fx; uniform float uWin[96]; varying vec3 vC; varying float vL; varying vec3 vW; void main() { vC = color.rgb; vL = uWin[int(_fx.x * 255.0 + 0.5)]; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vC; varying float vL; varying vec3 vW; void main() { float q = fract((vW.x + vW.z) * 0.33 + vW.y * 0.42), f = fwidth(q); float s = smoothstep(0.55 - f, 0.55 + f, q); vec3 on = vC * mix(vec3(0.97, 0.90, 0.86), vec3(1.0, 1.02, 1.12), s), off = mix(vec3(0.20, 0.20, 0.31), vec3(0.25, 0.25, 0.38), s) * mix(1.0, 0.7, step(vC.g, 0.6)); gl_FragColor = vec4(mix(off, on, vL), 1.0); }` })
  }
  private glass() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vW; void main() { float q = fract((vW.x + vW.z) * 0.42 + vW.y * 0.5), f = fwidth(q); float s = smoothstep(0.62 - f, 0.62 + f, q) * (1.0 - smoothstep(0.80 - f, 0.80 + f, q)); float d = distance(cameraPosition, vW); gl_FragColor = vec4(1.0, 0.80, 0.30, 0.10 + 0.24 * smoothstep(3.0, 13.0, d) + 0.10 * s); }` })
    for (const [k, o] of this.nodes) if (/glass$/.test(k)) { (o as THREE.Mesh).material = m; o.renderOrder = 3 }
    // domes and parcel tubes: a clear rim, a window-shaped glint, and otherwise good manners
    const bub = this.nodes.get('bubbles') as THREE.Mesh | undefined; const clear = (this.clear = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, vertexShader: `varying vec3 vN; varying vec3 vV; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; void main() { vec3 n = normalize(vN), v = normalize(vV); float f = 1.0 - abs(dot(n, v)), w = fwidth(f) * 1.5; float rim = smoothstep(0.62 - w, 0.62 + w, f) * 0.16 + smoothstep(0.84 - w, 0.84 + w, f) * 0.34; float g = dot(n, normalize(vec3(-0.35, 0.72, 0.60))), gw = fwidth(g) * 1.5; float gl = smoothstep(0.80 - gw, 0.80 + gw, g) * (1.0 - smoothstep(0.93 - gw, 0.93 + gw, g)); gl_FragColor = vec4(mix(vec3(0.62, 0.84, 0.96), vec3(1.0), gl), 0.10 + rim + gl * 0.42); }` })); if (bub) { bub.renderOrder = 2; bub.material = clear }
  }
  private makeHalos() {
    const L = this.data.glow as { p: number[]; s: number; k: string; c: string }[], g = new THREE.PlaneGeometry(1, 1); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPower: U.uPower }, vertexShader: `varying vec2 vU; varying vec3 vC; void main() { vU = uv * 2.0 - 1.0; vC = instanceColor; vec4 c = viewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(instanceMatrix[0].xyz); c.xyz *= 1.0 - s * 0.35 / length(c.xyz); c.xy += position.xy * s * 2.0; gl_Position = projectionMatrix * c; }`, fragmentShader: `varying vec2 vU; varying vec3 vC; uniform float uPower; void main() { float r = length(vU); float a = 0.20 * smoothstep(1.0, 0.0, r) + 0.10 * smoothstep(0.62, 0.55, r); gl_FragColor = vec4(vC * a * uPower, 1.0); }` })
    const h = (this.halos = new THREE.InstancedMesh(g, m, L.length)); L.forEach((l, i) => { h.setMatrixAt(i, new THREE.Matrix4().makeScale(l.s, l.s, l.s).setPosition(l.p[0], l.p[1], l.p[2])); h.setColorAt(i, new THREE.Color().setStyle(l.c, THREE.NoColorSpace as any)) }); h.frustumCulled = false; h.renderOrder = 4; this.g.add(h)
  }
  setWindow(i: number, on: boolean) { this.winGoal[i] = on ? 1 : 0 }
  update(dt: number, _near: THREE.Vector3[] = []) {
    this.winT -= dt; if (this.winT < 0) { this.winT = rnd(3.5, 9); const i = Math.floor(rnd(this.data.windows)); this.winGoal[i] = this.winGoal[i] > 0.5 && this.winGoal.slice(0, this.data.windows).reduce((a, b) => a + b, 0) > this.data.windows * 0.72 ? 0 : 1 }
    for (let i = 0; i < this.win.length; i++) this.win[i] = damp(this.win[i], this.winGoal[i], 14, dt)
  }
}
/** Perigee Lane's own moving parts: the pizza, the shop doors, the dome gate, the vending machines and the swing. */
export class Lane extends Town {
  door = { open: 0, want: 0 }; gate = { open: 0, want: 0 }; sign = new THREE.Group(); swing = { a: 0.1, v: 0 }
  protected fit() {
    for (const s of ['L', 'R']) { const d = this.nodes.get('shopdoor' + s)!, gl = this.nodes.get('shopdoor' + s + '_glass'); d.userData.home = d.position.clone(); if (gl) { gl.position.set(0, 0, 0); gl.rotation.set(0, 0, 0); d.add(gl) } const g = this.nodes.get('gate' + s)!; g.userData.home = g.position.clone() }
    const pz = this.nodes.get('pizza')!, rg = this.nodes.get('pizzaring')!; this.sign.position.copy(this.at('sign')); this.sign.rotation.set(0, this.yaw('sign'), 0); const tilt = new THREE.Group(); tilt.rotation.set(0.12, 0, 0.36); tilt.add(pz, rg); rg.rotation.x = 0.30; this.sign.add(tilt); this.g.add(this.sign)
    this.marquees()
  }
  /** little chasing bulbs along the top of each vending machine; they flash when a can drops */
  private bulbs!: THREE.InstancedMesh; vendT = [0, 0]
  private marquees() {
    const n = 9, b = (this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 7, 5), new THREE.MeshBasicMaterial(), n * 2)), m = new THREE.Matrix4(), c = new THREE.Color(1, 1, 1)
    for (const [k, v] of ['vend1', 'vend2'].entries()) { const y = this.yaw(v), p = this.at(v).addScaledVector(this.facing(v), 0.03); for (let i = 0; i < n; i++) { const s = -0.42 + i * 0.105; b.setMatrixAt(k * n + i, m.makeTranslation(p.x + Math.cos(y) * s, p.y + 1.91 + Math.sin(i / (n - 1) * Math.PI) * 0.03, p.z - Math.sin(y) * s)); b.setColorAt(k * n + i, c) } }
    b.computeBoundingSphere(); this.g.add(b)
  }
  private chase(dt: number) { const t = U.uTime.value, c = new THREE.Color(), b = this.bulbs; for (let k = 0; k < 2; k++) { this.vendT[k] = Math.max(0, this.vendT[k] - dt); for (let i = 0; i < 9; i++) { const on = this.vendT[k] > 0 ? Math.sin(t * 26 + i * Math.PI) > 0 : (i - Math.floor(t * 4.5) * (k ? -1 : 1) + 9000) % 3 === 0; on ? c.setRGB(1, k ? 0.62 : 0.93, k ? 0.82 : 0.55) : c.setRGB(0.36, 0.26, 0.40); b.setColorAt(k * 9 + i, c) } } b.instanceColor!.needsUpdate = true }
  update(dt: number, near: THREE.Vector3[]) {
    super.update(dt); this.chase(dt)
    const t = U.uTime.value; const tilt = this.sign.children[0]; tilt.children[0].rotation.y = t * 0.45; tilt.children[1].rotation.z = Math.sin(t * 0.3) * 0.02; this.sign.position.y = this.at('sign').y + Math.sin(t * 0.8) * 0.03
    const dp = this.at('shopdoor'); this.door.want = near.some(p => Math.hypot(p.x - dp.x, p.z - dp.z) < 2.3 && p.y < 2) ? 1 : 0; this.door.open = damp(this.door.open, this.door.want, 6, dt); this.gate.open = damp(this.gate.open, this.gate.want, 1.6, dt)
    for (const [s, k] of [['L', -1], ['R', 1]] as const) { const d = this.nodes.get('shopdoor' + s)!; d.position.copy(d.userData.home).add(new THREE.Vector3(k * this.door.open * 0.93, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), d.rotation.y)); const g = this.nodes.get('gate' + s)!; g.position.copy(g.userData.home).add(new THREE.Vector3(k * this.gate.open * 2.9, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y)) }
    this.swing.v += (-this.swing.a * 4.6 - this.swing.v * 0.06) * dt; if (Math.abs(this.swing.a) < 0.09 && Math.abs(this.swing.v) < 0.16) this.swing.v += rnd(-0.03, 0.03); this.swing.a += this.swing.v * dt; this.nodes.get('swingseat')!.rotation.order = 'YXZ'; this.nodes.get('swingseat')!.rotation.x = this.swing.a
  }
}
export { choose, toon }
