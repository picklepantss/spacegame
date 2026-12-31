import * as THREE from 'three'
import { BASE, bytes, dress, loadGLB, track } from '../core/assets'
import { choose, damp, rnd } from '../core/math'
import { cuttable } from '../render/cutaway'
import { toon } from '../render/materials'
import { Air } from '../render/air'
import { look, owners, setLook } from '../render/look'
import { COATS, tinAt } from './paints'
import { paintTexture, strokeTexture, U } from '../render/shared'
import { Collide } from './collide'
import { Plants } from './plants'
import { SHADOWS } from './shadows'
import { ROOMS, uRoom } from './rooms'
import { pools, spill } from './spill'
import { Door, Lamp, type How, type Noise } from './doors'

export interface Anchor { p: number[]; yaw: number; w?: number; d?: number }
/** The scenery of one district: baked geometry, windows, glass, halos, and where everything is. */
export class Town {
  g = new THREE.Group(); data!: any; col!: Collide; nodes!: Map<string, THREE.Object3D>; clear!: THREE.ShaderMaterial; private win = new Float32Array(256).fill(1); private winGoal = new Float32Array(256).fill(1); private winT = 4; private halos!: THREE.InstancedMesh; private light!: THREE.Texture; air: Air | null = null; /** everything that grows */ plants: Plants | null = null
  /** smart glass: x fogs a pane over, y opens its shutter */
  private pane = Array.from({ length: 256 }, () => new THREE.Vector2(0, 1)); private paneGoal = Array.from({ length: 256 }, () => new THREE.Vector2(0, 1)); /** how many are in, behind each pane: 0 nobody, 1 somebody, 2 the lot */ private who = new Float32Array(256).fill(2); /** and whether they've left the light on */ private lamps = new Float32Array(256).fill(1); private lampGoal = new Float32Array(256).fill(1);
  /** every window in the district, for the shaders: panes (fog, open, who's in) on the first row, lit portholes on the second */
  private state = new THREE.DataTexture(new Float32Array(256 * 2 * 4), 256, 2, THREE.RGBAFormat, THREE.FloatType); private paneT = 3; private kinds: number[] = []
  /** how far away you can still see into a room; past that the glass is simply lit */
  reach = { value: 41 }
  protected soft = 0
  protected irises = [0.42, 0.42, 1, 0, 0.7]
  /** doors that open for you; a locked one waits to be asked */
  /** gaps that work like a doorway, only there's no door: the top of the stairs, and the bottom */ ways: { p: THREE.Vector3; yaw: number; w: number; how: 'way'; locked: false }[] = []
  autos = new Map<string, Door>(); /** n: only the ones with some weight to them say what they're doing */ onDoor: (p: THREE.Vector3, d?: Door, n?: Noise) => void = () => {}
  private rooms: { p: THREE.Vector3; o: THREE.Object3D[]; ink: THREE.Object3D[] }[] = []
  at(n: string): THREE.Vector3 { const a = this.data.anchors[n]; if (!a) throw new Error('no anchor ' + n); return new THREE.Vector3(...(a.p as [number, number, number])) }
  yaw(n: string): number { return this.data.anchors[n].yaw }
  /** the direction an anchor's front points (its local -y in Blender is +z here) */
  facing(n: string) { const y = this.yaw(n); return new THREE.Vector3(Math.sin(y), 0, Math.cos(y)) }
  /** files: <id>.json, <id>.glb, and the light and height maps */
  async load(id: string, ground = id + '_ground.png', height = id + '_height.png') {
    if (id === 'town') owners(COATS, tinAt); this.data = JSON.parse(new TextDecoder().decode(await track(bytes(id + '.json')))); const tex = track(new THREE.TextureLoader().loadAsync(BASE + ground)); this.col = new Collide(this.data.cols, this.data.rect, [this.data.dome, ...(this.data.domes ?? [])]); await track(this.col.heights(BASE + height))
    this.air = await track(Air.load(id)).catch(() => null); const s = await track(loadGLB(id + '.glb')); this.g.add(s); if (this.data.plants) { const seeds = s.children.filter(o => /^plant_\d/.test(o.name)); for (const o of seeds) s.remove(o); this.plants = new Plants(seeds, this.data.plants); this.g.add(this.plants.g) } this.nodes = dress(s, 'world', { owned: id === 'town', ground: n => n.startsWith('ground'), hull: n => !n.startsWith('ground') && !/glass|windows|bubbles|spill|pools/.test(n) })
    const t = (this.light = await tex); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uPaint.value ??= paintTexture(); U.uStroke.value ??= strokeTexture()
    for (const [k, o] of this.nodes) { if (o.userData.yaw !== undefined) o.rotation.y = o.userData.yaw; if (/^(town|ground|dome|bubbles|room)/.test(k)) { o.updateMatrixWorld(); o.matrixAutoUpdate = false; o.traverse(c => { c.matrixAutoUpdate = false }) } }
    this.windows(); this.glass(); this.panes(); { const m = this.nodes.get('spill') as THREE.Mesh | undefined; if (m) this.sheer.add(spill(m, this.state)); const p = this.nodes.get('pools') as THREE.Mesh | undefined; if (p) this.sheer.add(pools(p)) } this.makeHalos(); this.doors(); this.fit(); { const see = this.sheer; see.add(this.clear); for (const n of ['windows', 'waters', 'panes']) { const m = this.nodes.get(n) as THREE.Mesh | undefined; if (m) see.add(m.material as THREE.ShaderMaterial) } for (const [k, o] of this.nodes) if (/glass$/.test(k)) see.add((o as THREE.Mesh).material as THREE.ShaderMaterial); if (this.gel) see.add(this.gel.material as THREE.ShaderMaterial); see.add(this.halos.material as THREE.ShaderMaterial); for (const m of see) cuttable(m, false) }
    for (let i = 0; i < this.data.windows; i++) this.win[i] = this.winGoal[i] = i % 7 === 3 ? 0 : 1
    this.activate(); return this
  }
  /** this district's light map is the one on the ground */
  activate() { this.air?.use(); setLook(look.id, this.air); U.uGround.value = this.light; U.uGroundRect.value.fromArray(this.data.rect); U.uSoft.value = this.soft }
  /** give the graphics card all of it back. It can't be shown again */
  /** glass and light, which come with their own ways of being drawn */ private sheer = new Set<THREE.ShaderMaterial>()
  free() { this.g.removeFromParent(); this.g.traverse(o => (o as THREE.Mesh).geometry?.dispose()); this.light.dispose(); this.state.dispose(); this.air?.free(); for (const m of [...this.sheer, ...this.pockets]) m.dispose() }
  /** hang whatever moves */
  protected fit() {}
  private windows() {
    const m = this.nodes.get('windows') as THREE.Mesh
    m.material = new THREE.ShaderMaterial({ uniforms: { uState: { value: this.state }, uTime: U.uTime, uStyle: U.uStyle, uMatter: U.uMatter }, vertexShader: `attribute vec4 color; attribute vec4 _fx; uniform highp sampler2D uState; varying vec3 vC; varying float vL; varying float vI; varying vec3 vW; void main() { vC = color.rgb; vI = floor(_fx.x * 255.0 + 0.5); vL = texelFetch(uState, ivec2(int(_fx.x * 255.0 + 0.5), 1), 0).x; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vC; varying float vL; varying float vI; varying vec3 vW; uniform float uStyle, uMatter; void main() { float q = fract((vW.x + vW.z) * 0.33 + vW.y * 0.42), f = fwidth(q); float s = smoothstep(0.55 - f, 0.55 + f, q); vec3 on = vC * mix(vec3(0.97, 0.90, 0.86), vec3(1.0, 1.02, 1.12), s), off = mix(vec3(0.20, 0.20, 0.31), vec3(0.25, 0.25, 0.38), s) * mix(1.0, 0.7, step(vC.g, 0.6)); if (uStyle > 0.5) off = mix(vec3(0.13, 0.17, 0.20), vec3(0.17, 0.22, 0.25), s); if (uMatter > 0.5) { float h = fract(sin(floor(vI + 0.5) * 12.9898) * 43758.5453); vec3 w = h < 0.45 ? vec3(0.93, 0.80, 0.56) : h < 0.75 ? vec3(0.84, 0.82, 0.76) : h < 0.90 ? vec3(0.70, 0.82, 0.84) : vec3(0.90, 0.68, 0.58); on = mix(on, w * mix(0.86, 1.04, s), 0.72) * mix(0.62, 1.0, fract(h * 7.0)); off = mix(vec3(0.075, 0.098, 0.145), vec3(0.11, 0.14, 0.20), s); } gl_FragColor = vec4(mix(off, on, vL), 1.0); }` })
  }
  private glass() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uStyle: U.uStyle, uMatter: U.uMatter }, vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vW; uniform float uStyle, uMatter; void main() { float q = fract((vW.x + vW.z) * 0.42 + vW.y * 0.5), f = fwidth(q); float s = smoothstep(0.62 - f, 0.62 + f, q) * (1.0 - smoothstep(0.80 - f, 0.80 + f, q)); float d = distance(cameraPosition, vW); gl_FragColor = uStyle > 0.5 ? vec4(1.0, 0.86, 0.62, 0.015 + 0.10 * smoothstep(6.0, 26.0, d) + 0.07 * s) : vec4(1.0, 0.80, 0.30, 0.10 + 0.24 * smoothstep(3.0, 13.0, d) + 0.10 * s); if (uMatter > 0.5) gl_FragColor = vec4(mix(vec3(0.30, 0.38, 0.50), vec3(0.86, 0.94, 1.0), s), 0.03 + 0.05 * smoothstep(6.0, 26.0, d) + 0.09 * s); }` })
    for (const [k, o] of this.nodes) if (/glass$/.test(k)) { (o as THREE.Mesh).material = m; o.renderOrder = 3 }
    // domes and parcel tubes: a clear rim, a window-shaped glint, and otherwise good manners
    const bub = this.nodes.get('bubbles') as THREE.Mesh | undefined; const clear = (this.clear = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, vertexShader: `varying vec3 vN; varying vec3 vV; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; void main() { vec3 n = normalize(vN), v = normalize(vV); float f = 1.0 - abs(dot(n, v)), w = fwidth(f) * 1.5; float rim = smoothstep(0.62 - w, 0.62 + w, f) * 0.16 + smoothstep(0.84 - w, 0.84 + w, f) * 0.34; float g = dot(n, normalize(vec3(-0.35, 0.72, 0.60))), gw = fwidth(g) * 1.5; float gl = smoothstep(0.80 - gw, 0.80 + gw, g) * (1.0 - smoothstep(0.93 - gw, 0.93 + gw, g)); gl_FragColor = vec4(mix(vec3(0.62, 0.84, 0.96), vec3(1.0), gl), 0.10 + rim + gl * 0.42); }` })); if (bub) { bub.renderOrder = 2; bub.material = clear }
    const wat = this.nodes.get('waters') as THREE.Mesh | undefined; if (wat) { wat.renderOrder = 1; wat.material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime }, vertexShader: `varying vec3 vW; varying vec3 vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vW; varying vec3 vN; uniform float uTime; void main() { vec3 n = normalize(vN); float a = sin(dot(vW, vec3(2.3, 1.7, 2.0)) + uTime * 0.9) + 0.6 * sin(dot(vW, vec3(-1.1, 3.1, 2.7)) - uTime * 0.7), f = fwidth(a); float s = smoothstep(0.7 - f, 0.7 + f, a), top = smoothstep(0.7, 0.8, n.y); gl_FragColor = vec4(mix(vec3(0.20, 0.58, 0.62), vec3(0.42, 0.80, 0.78), max(s * 0.6, top)), 0.62 + 0.12 * s); }` }) }
  }
  private makeHalos() { this.halos = halos(this.data.glow); this.g.add(this.halos) }
  private panes() {
    const m = this.nodes.get('panes') as THREE.Mesh | undefined; if (!m) return
    const c = m.geometry.getAttribute('color'); for (let i = 0; i < c.count; i++) this.kinds[Math.round(c.getX(i) * 255)] = Math.round(c.getW(i) * 255 / 20)
    // one in nine has steamed up. Not his, though, nor Early's: there are people in there you know
    const q = m.geometry.getAttribute('position'), own = new Set<number>(), p = new THREE.Vector3(), mine = ['room6', 'room1'].filter(n => n in this.data.anchors).map(n => this.at(n)); for (let i = 0; i < q.count; i++) { p.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld); if (mine.some(a => Math.hypot(a.x - p.x, a.z - p.z) < 7.6)) own.add(Math.round(c.getX(i) * 255)) }
    this.kinds.forEach((k, i) => { const v = this.paneGoal[i]; v.set(k === 3 ? 1 : k === 0 && i % 9 === 4 && !own.has(i) ? 1 : 0, k === 1 ? 0.42 : k === 2 ? [0.55, 1, 0.75][i % 3] : k === 5 ? 0.45 : 1); this.pane[i].copy(v) })
    m.renderOrder = 3; m.material = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uState: { value: this.state }, uPower: U.uPower, uTime: U.uTime, uReach: this.reach, uStyle: U.uStyle, uMatter: U.uMatter, uRoom }, vertexShader: `attribute vec4 color; uniform highp sampler2D uState; varying float vT; varying vec2 vU; varying vec2 vH; varying float vK; varying vec4 vS; varying vec3 vW; varying float vI; void main() { vI = color.r * 255.0; vU = uv; vH = color.yz * 255.0 / vec2(30.0, 60.0); vK = floor(color.a * 255.0 / 20.0 + 0.5); vS = texelFetch(uState, ivec2(int(color.r * 255.0 + 0.5), 0), 0); vT = texelFetch(uState, ivec2(int(color.r * 255.0 + 0.5), 1), 0).y; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying float vT; varying vec2 vU; varying vec2 vH; varying float vK; varying vec4 vS; varying vec3 vW; varying float vI; uniform float uPower, uTime, uReach, uStyle, uMatter;
        ${SHADOWS}
        ${ROOMS}
        float ln(float d, float w) { float f = fwidth(d); return 1.0 - smoothstep(w, w + f * 1.2, abs(d)); }
        void main() {
          float d = distance(cameraPosition, vW), away = smoothstep(uReach * 0.72, uReach, d), side = gl_FrontFacing ? 1.0 : 0.0, wide = clamp(d * 0.0016, 0.007, 0.05);
          float q = vU.x * 0.82 + vU.y * 0.40 + vH.x * 0.34, f = fwidth(q); float gl = smoothstep(-0.20 - f, -0.20 + f, q) * (1.0 - smoothstep(0.02 - f, 0.02 + f, q)) + smoothstep(0.12 - f, 0.12 + f, q) * (1.0 - smoothstep(0.17 - f, 0.17 + f, q));
          vec4 c = vec4(vec3(1.0, 0.86, 0.52), (0.05 + 0.20 * gl) * mix(0.35, 1.0, side));
          float g = vU.y / vH.y; vec3 fog = mix(vec3(0.86, 0.56, 0.23), vec3(1.0, 0.79, 0.36), smoothstep(-0.9, 0.5, g)) * mix(1.0, 1.10, gl) * mix(0.55, 1.0, uPower);
          vec3 s0 = vec3(0.44, 0.41, 0.51), s1 = vec3(0.56, 0.52, 0.62);
          if (uStyle > 0.5) { // nobody has quite the same lampshade as next door
            float id = floor(vI + 0.5) + floor(vH.x * 4.0) * 3.7, h = hash1(floor(vI + 0.5)); vec3 lo = h < 0.80 ? vec3(0.95, 0.66, 0.25) : h < 0.90 ? vec3(0.93, 0.74, 0.46) : h < 0.96 ? vec3(0.90, 0.50, 0.38) : vec3(0.36, 0.64, 0.60), hi = h < 0.80 ? vec3(1.0, 0.84, 0.43) : h < 0.90 ? vec3(1.0, 0.92, 0.68) : h < 0.96 ? vec3(1.0, 0.74, 0.56) : vec3(0.66, 0.92, 0.82);
            fog = mix(lo, hi, smoothstep(-1.0, 0.7, g)); float seen = max(vS.x, away);
            if (seen > 0.02 && side > 0.5) { // the corner of the room, what's on the wall, and whoever is in
              float co = vU.x - (hash1(id + 2.2) - 0.5) * vH.x * 1.3, fc = fwidth(co); fog *= mix(1.0, 0.925, smoothstep(-fc, fc, co * (h > 0.4 ? 1.0 : -1.0)));
              float e = decor(vU, vH, id), fe = fwidth(e); fog = mix(fog, lo * vec3(0.74, 0.62, 0.52), 0.75 * (1.0 - smoothstep(-fe, fe, e)));
              e = shadows(vU, vH, id, vS.z, uTime); fe = fwidth(e); fog = mix(fog, vec3(0.235, 0.135, 0.105), 0.96 * (1.0 - smoothstep(-fe * 0.8, fe * 0.8, e)));
            }
            fog *= mix(1.0, 1.05, gl) * mix(0.55, 1.0, uPower); c = vec4(vec3(1.0, 0.93, 0.76), (0.02 + 0.15 * gl) * mix(0.35, 1.0, side));
          }
          fog = mix(vec3(0.115, 0.100, 0.175) * mix(1.0, 1.25, gl), fog, vS.w); // out like a light
          if (uMatter > 0.5) { // a room with a back to it, and a sheet of glass that knows it's glass
            vec3 px = dFdx(vW), py = dFdy(vW); vec2 ux = dFdx(vU), uy = dFdy(vU); float det = ux.x * uy.y - ux.y * uy.x; det = abs(det) < 1e-9 ? 1e-9 : det; vec3 T = normalize((px * uy.y - py * ux.y) / det), B = normalize((py * ux.x - px * uy.x) / det), V = normalize(vW - cameraPosition); vec3 v = vec3(dot(V, T), dot(V, B), abs(dot(V, normalize(cross(T, B)))));
            float ed = min(vH.x - abs(vU.x), vH.y - abs(vU.y)), lip = 1.0 - smoothstep(0.0, 0.20, ed), graze = pow(1.0 - clamp(v.z, 0.0, 1.0), 3.0), seen = max(vS.x, away);
            s0 = vec3(0.46, 0.52, 0.58); s1 = vec3(0.56, 0.62, 0.68); c = vec4(mix(vec3(0.16, 0.21, 0.30), vec3(0.82, 0.92, 1.0), gl * 0.9), (0.02 + 0.11 * gl + 0.30 * graze + 0.16 * lip * (1.0 - gl)) * mix(0.35, 1.0, side));
            if (seen > 0.02 && side > 0.5) { fog = cabin(vU, vH, v, floor(vI + 0.5) + floor(vH.x * 4.0) * 3.7, vT, vS.z, vS.w * mix(0.55, 1.0, uPower), uTime); fog = mix(fog, vec3(0.80, 0.90, 1.0), gl * 0.07); fog = mix(fog, vec3(0.10, 0.14, 0.22), 0.45 * graze) * (1.0 - 0.28 * lip); }
          }
          if (vK > 4.5) c.a *= 1.0 - smoothstep(0.3, 0.9, vS.y); // this one has no glass in it when it is up
          c = mix(c, vec4(fog, 0.97), max(vS.x, away * (vK > 4.5 ? 1.0 - vS.y : 1.0)) * mix(0.6, 1.0, side));
          vec3 ink = uMatter > 0.5 ? vec3(0.20, 0.235, 0.31) : vec3(0.055, 0.045, 0.080);
          if (vK > 0.5 && vK < 1.5 && vS.y < 0.995) {
            vec2 o = vU - vec2(-vH.x * 0.34, -vH.y * 1.04); float r = length(o), a = atan(o.y, o.x) + 0.30 * r / vH.x, top = 3.55 * (1.0 - vS.y), k = a / 0.36, i = floor(k), t = fract(k);
            float on = step(a, top); vec3 b = mix(s0, s1, step(0.5, fract(i * 0.5))) * mix(0.86, 1.06, t);
            b = mix(b, ink, max(ln((min(t, 1.0 - t)) * 0.36 * r, wide), ln(r - 0.13, wide))); c = mix(c, vec4(b, 1.0), on); c = mix(c, vec4(ink, 1.0), ln((a - top) * r, wide * 1.6));
          } else if ((vK > 1.5 && vK < 2.5 || vK > 4.5) && vS.y < 0.995) {
            float y = vH.y - vU.y, e = vH.y * 2.02 * (1.0 - vS.y), k = (e - y) / 0.17, t = fract(k), on = step(y, e); vec3 b = mix(s0, s1, t); b = mix(b, ink, ln(min(t, 1.0 - t) * 0.17, wide)); c = mix(c, vec4(b, 1.0), on); c = mix(c, vec4(ink, 1.0), ln(y - e, wide * 1.4));
          }
          if (vK > 3.5 && vK < 4.5) { // somebody's sitting room, which is full of water
            vec2 u = vU; float w = sin(u.x * 2.1 + uTime * 0.7) * 0.10 + sin(u.x * 4.7 - uTime * 0.5) * 0.04, y = u.y + w, ray = sin(u.x * 1.5 + u.y * 0.9 + sin(uTime * 0.21) * 1.4) + 0.6 * sin(u.x * 3.1 + u.y * 1.8 - uTime * 0.17), fr = fwidth(ray);
            float lit = smoothstep(0.80 - fr, 0.80 + fr, ray); vec3 t = mix(vec3(0.10, 0.34, 0.42), vec3(0.22, 0.60, 0.62), smoothstep(-1.0, 1.0, y / vH.y)); c = vec4(t * mix(0.6, 1.0, uPower), 0.42); c.rgb += lit * 0.10; c.a += lit * 0.10;
            float top = vH.y * 0.80 + w * 0.5, fy = fwidth(y); float air = smoothstep(top - fy, top + fy, u.y), line = ln(u.y - top, 0.022); c = mix(c, vec4(0.86, 0.96, 0.90, 0.10), air); c = mix(c, vec4(0.80, 0.97, 0.93, 0.90), line);
            for (int i = 0; i < 3; i++) { float k = float(i), cw = 0.62 + k * 0.17, col = floor(u.x / cw + k * 0.37), h = fract(sin(col * 91.7 + k * 17.3) * 43758.5), v = 0.35 + 0.3 * h, py = mod(uTime * v + h * 9.0, vH.y * 3.4) - vH.y; vec2 b = vec2((fract(u.x / cw + k * 0.37) - 0.5) * cw + sin(uTime * 2.0 + h * 6.0) * 0.05, u.y - py); float r = 0.03 + 0.05 * h, dd = length(b), fd = fwidth(dd) + 0.002, on = step(0.35, h) * (1.0 - air); c = mix(c, vec4(0.88, 1.0, 0.97, 0.85), on * (1.0 - smoothstep(0.012, 0.012 + fd, abs(dd - r)))); }
            c = mix(c, vec4(mix(vec3(0.13, 0.40, 0.46), vec3(0.30, 0.68, 0.68), smoothstep(-0.6, 0.6, y / vH.y)) * mix(0.55, 1.0, uPower), 0.98), away);
            c.rgb = mix(c.rgb, vec3(1.0), gl * 0.16);
          }
          gl_FragColor = c;
        }` })
    // lamplight is yellow from outside: a gel over every window you can see into, thicker the further off you are
    const gel = (this.gel = new THREE.Mesh(m.geometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, uniforms: { uState: { value: this.state } }, vertexShader: `attribute vec4 color; uniform highp sampler2D uState; varying float vK; varying vec3 vW; void main() { vec3 s = texelFetch(uState, ivec2(int(color.r * 255.0 + 0.5), 0), 0).xyz; float k = floor(color.a * 255.0 / 20.0 + 0.5); vK = k > 3.5 && k < 4.5 ? 0.0 : k > 4.5 ? 1.0 - smoothstep(0.3, 0.9, s.y) : 1.0; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying float vK; varying vec3 vW; void main() { float k = vK * smoothstep(1.5, 9.0, distance(cameraPosition, vW)); gl_FragColor = vec4(mix(vec3(1.0), vec3(1.02, 0.86, 0.50), k), 1.0); }` }))); gel.renderOrder = 2.5; gel.matrixAutoUpdate = false; m.updateMatrixWorld(); gel.matrixWorld.copy(m.matrixWorld); gel.matrix.copy(m.matrixWorld); this.g.add(gel)
  }
  private gel: THREE.Mesh | null = null
  /** fog a pane over, or work its shutter */
  /** in somebody's rooms, on this floor? */
  indoor(p: THREE.Vector3) { return (this.data.indoors as { p: number[][]; y0: number; y1: number }[] | undefined)?.some(r => { if (p.y < r.y0 || p.y > r.y1) return false; let c = false; for (let i = 0, j = r.p.length - 1; i < r.p.length; j = i++) { const [xi, zi] = r.p[i], [xj, zj] = r.p[j]; if (zi > p.z !== zj > p.z && p.x < ((xj - xi) * (p.z - zi)) / (zj - zi) + xi) c = !c } return c }) ?? false }
  /** out on the balcony, the one with the slide? */
  aloft(p: THREE.Vector3) { const c = (this.data.chute as number[][] | undefined)?.[0]; return !!c && p.y > c[1] - 0.6 && p.y < c[1] + 1.2 && Math.hypot(p.x - c[0], p.z - c[2]) < 5 && !this.indoor(p) }
  /** windows that are being used, thank you */ held = new Set<number>()
  /** which pane is this one? */
  paneAt(p: THREE.Vector3) { const m = this.nodes.get('panes') as THREE.Mesh | undefined; if (!m) return -1; const c = m.geometry.getAttribute('color'), q = m.geometry.getAttribute('position'); let b = 1e9, k = -1; const v = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { const d = v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld).distanceToSquared(p); if (d < b) { b = d; k = Math.round(c.getX(i) * 255) } } return k }
  /** the nearest window of one sort: 1 is the kind that looks back */
  paneOf(kind: number, p: THREE.Vector3) { const m = this.nodes.get('panes') as THREE.Mesh | undefined; if (!m) return -1; const c = m.geometry.getAttribute('color'), q = m.geometry.getAttribute('position'); let b = 1e9, k = -1; const v = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { if (Math.round((c.getW(i) * 255) / 20) !== kind) continue; const d = v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld).distanceToSquared(p); if (d < b) { b = d; k = Math.round(c.getX(i) * 255) } } return k }
  setPane(i: number, fog: number, open = this.paneGoal[i].y) { this.paneGoal[i].set(fog, open) }
  /** everything in the beds with a light in it */ get planted() { return this.plants?.lanterns ?? [] }
  /** which sort each window is: 1 looks back, 2 and 5 have shutters */ sort(i: number) { return this.kinds[i] }
  private winks = new Map<number, number>()
  /** a house, shutting its eyes for a moment. later: not yet */
  blink(i: number, later = 0) { if (!this.winks.has(i)) this.winks.set(i, -later) }
  /** somebody's at the switch */
  lamp(i: number, on: boolean) { if (i >= 0) this.lampGoal[i] = on ? 1 : 0 }
  private outs: { i: number; c: THREE.Vector3; r: number; b: THREE.Box3 }[] | null = null; private sight = new THREE.Ray()
  /** every pane, where it is and how big */
  get outlooks() {
    if (this.outs) return this.outs; const m = this.nodes.get('panes') as THREE.Mesh | undefined; if (!m) return (this.outs = []); const c = m.geometry.getAttribute('color'), q = m.geometry.getAttribute('position'), L = new Map<number, THREE.Box3>(), v = new THREE.Vector3(); m.updateWorldMatrix(true, false)
    for (let i = 0; i < q.count; i++) { const k = Math.round(c.getX(i) * 255); let b = L.get(k); if (!b) L.set(k, (b = new THREE.Box3())); b.expandByPoint(v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld)) } const s = new THREE.Vector3(); return (this.outs = [...L].map(([i, b]) => ({ i, c: b.getCenter(new THREE.Vector3()), r: b.getSize(s).length() * 0.5, b: b.clone().expandByScalar(0.06) })))
  }
  /** how far a camera can back away out of doors before it's in somebody's front room */
  pressed(a: THREE.Vector3, b: THREE.Vector3) { const R = this.sight, q = new THREE.Vector3(), l = a.distanceTo(b); if (l < 0.01) return 1; let f = l; R.origin.copy(a); R.direction.subVectors(b, a).divideScalar(l); for (const o of this.outlooks) if (R.intersectBox(o.b, q)) f = Math.min(f, q.distanceTo(a) - 0.12); return Math.max(0, f / l) }
  /** can somebody out here see somebody in there? Only through a window, and only if it isn't fogged, or shut */
  through(eye: THREE.Vector3, p: THREE.Vector3, near = 7) {
    const R = this.sight, q = new THREE.Vector3(), l = eye.distanceTo(p); if (l < 0.5) return true; R.origin.copy(eye); R.direction.subVectors(p, eye).divideScalar(l); for (const o of this.outlooks) { if (o.b.distanceToPoint(p) > near || !R.intersectBox(o.b, q) || q.distanceTo(eye) > l) continue; const s = this.pane[o.i]; if (s.x < 0.5 && s.y > 0.4) return true } return false
  }
  private doors() {
    for (const k of Object.keys(this.data.anchors)) if (k.startsWith('way_')) this.ways.push({ p: this.at(k), yaw: this.yaw(k), w: (this.data.anchors[k] as { w?: number }).w ?? 1.3, how: 'way', locked: false })
    for (const k of Object.keys(this.data.anchors)) if (k.startsWith('auto_')) {
      const n = k.slice(5), a = this.data.anchors[k], how = (a.how as How | undefined) ?? null, d = new Door(n, this.at(k), this.yaw(k), a.w, !!a.lock, how, a.h, how ? a.near ?? 2 : 2, !!a.sticks), leaf = (id: string, dir: number, i = 0) => { const o = this.nodes.get(n + id); if (!o) return; const gl = this.nodes.get(n + id + '_glass'); if (gl) { gl.position.set(0, 0, 0); gl.rotation.set(0, 0, 0); o.add(gl) } d.leaves.push({ o, h: o.position.clone(), d: dir, i }) }
      leaf('L', -1); leaf('R', 1); for (let i = 0; i < 6; i++) leaf('U' + i, 0, i); if (how) { d.onNoise = (q, w) => this.onDoor(q.p, q, w); for (const id of ['_id', '_idb']) { const o = this.nodes.get(n + id) as THREE.Mesh | undefined; if (o) { d.lamp ??= new Lamp(a.who ?? 'rest'); o.material = d.lamp.mat; for (const h of o.children) if (h.name === 'hull') h.visible = false } } if (d.lamp) this.sheer.add(d.lamp.mat); for (const m of d.pocket()) this.pockets.add(m) } this.autos.set(n, d)
    }
    for (const [k, o] of this.nodes) if (/^room_\d+$/.test(k)) { const a = this.data.anchors['room' + k.slice(5)]; if (a) this.rooms.push({ p: new THREE.Vector3(...(a.p as [number, number, number])), o: [o], ink: o.children.filter(c => c.name === 'hull') }) }
  }
  /** somebody at p, going that way at that speed: the door he'll be through in a moment, if he keeps on. Also for a step or so after */
  doorway(p: THREE.Vector3, heading: number, speed: number) {
    const hx = Math.sin(heading), hz = Math.cos(heading); let best = 0.95 + speed * 0.55, to: { p: THREE.Vector3; yaw: number } | null = null
    for (const q of [...this.autos.values(), ...this.ways]) {
      if (!q.how || q.locked || Math.abs(p.y - 1.3 - q.p.y) > 0.9) continue; let nx = Math.sin(q.yaw), nz = Math.cos(q.yaw), k = hx * nx + hz * nz; if (k < 0) { nx = -nx; nz = -nz; k = -k } if (k < 0.26) continue
      const d = (q.p.x - p.x) * nx + (q.p.z - p.z) * nz, t = d / k, u = (p.x + hx * t - q.p.x) * nz - (p.z + hz * t - q.p.z) * nx, off = (p.x - q.p.x) * nz - (p.z - q.p.z) * nx; if (d < -0.75 || t > best || Math.abs(d > 0 ? u : off) > q.w * 0.5 - 0.06) continue
      best = t; to = { p: new THREE.Vector3(q.p.x + nx * 0.45, 0, q.p.z + nz * 0.45), yaw: Math.atan2(nx, nz) }
    } return to
  }
  /** how far from a to b before the nose meets a closed door */
  shut(a: THREE.Vector3, b: THREE.Vector3) {
    let k = 1; for (const q of this.autos.values()) { if (q.open > 0.45 || Math.abs(q.p.x - a.x) + Math.abs(q.p.z - a.z) > 9 || a.y < q.p.y - 0.5 || a.y > q.p.y + 3) continue; const y = q.yaw, sx = Math.sin(y), cz = Math.cos(y), da = (a.x - q.p.x) * sx + (a.z - q.p.z) * cz, db = (b.x - q.p.x) * sx + (b.z - q.p.z) * cz; if (da * db > 0 && Math.abs(db) > 0.25) continue; const l = Math.abs(da) + (da * db > 0 ? -Math.abs(db) : Math.abs(db)); if (l < 1e-3) continue; const t = Math.max(0, (Math.abs(da) - 0.3) / l), x = a.x + (b.x - a.x) * t - q.p.x, z = a.z + (b.z - a.z) * t - q.p.z; if (Math.abs(x * cz - z * sx) < q.w * 0.62) k = Math.min(k, t) } return k
  }
  /** never shut a door between somebody and whoever is watching them */
  private between(d: THREE.Vector3, p: THREE.Vector3, e: THREE.Vector3) { const x = e.x - p.x, z = e.z - p.z, l = x * x + z * z, t = l > 1e-4 ? Math.min(1, Math.max(0, ((d.x - p.x) * x + (d.z - p.z) * z) / l)) : 0; return Math.hypot(p.x + x * t - d.x, p.z + z * t - d.z) < 1.3 && Math.abs(e.y - d.y - 1.4) < 2 }
  setWindow(i: number, on: boolean) { this.winGoal[i] = on ? 1 : 0 }
  private pockets = new Set<THREE.Material>(); private went: THREE.Vector3[] = []; private speed: THREE.Vector3[] = []
  /** near: whoever's out and about, starting with you. inn: and anybody at home, who only opens what's indoors */
  update(dt: number, near: THREE.Vector3[] = [], eye?: THREE.Vector3, inn: THREE.Vector3[] = []) {
    const all = [...near, ...inn]; { const same = this.went.length === all.length; all.forEach((p, i) => { const w = (this.went[i] ??= p.clone()), v = (this.speed[i] ??= new THREE.Vector3()); if (same && dt > 0 && w.distanceTo(p) < 0.5) v.lerp(w.subVectors(p, w).divideScalar(dt), 0.4); else v.set(0, 0, 0); w.copy(p) }); this.went.length = this.speed.length = all.length }
    for (const [n, a] of this.autos) { const lift = n.startsWith('lift') // which has its own ideas
      a.hold = Math.max(0, a.hold - dt); const seen = a.how ? all.some((p, i) => (i < near.length || !n.startsWith('front')) && (a.locked ? a.open > 0.3 && Math.hypot(p.x - a.p.x, p.z - a.p.z) < 0.8 : a.sees(p, this.speed[i].x, this.speed[i].z))) : near.some(p => Math.hypot(p.x - a.p.x, p.z - a.p.z) < (a.locked ? (a.open > 0.3 ? 0.8 : 0) : 2.0) && Math.abs(p.y - a.p.y) < 1.4)
      const was = a.want; a.ask(a.hold > 0 || (!lift && (seen || (a.open > 0.2 && !!eye && !!near[0] && this.between(a.p, near[0], eye)))), dt); if (!a.how && was !== a.want) this.onDoor(a.p); a.update(dt); a.lamp?.update(dt)
    }
    if (eye) for (const r of this.rooms) { const d = r.p.distanceTo(eye); for (const o of r.o) { o.visible = d < this.reach.value + 5; for (const h of r.ink) h.visible = d < 17 } }
    this.paneT -= dt; if (this.paneT < 0 && this.kinds.length) { this.paneT = rnd(2.5, 6); const i = Math.floor(rnd(this.kinds.length)), g = this.paneGoal[i], k = this.held.has(i) ? -1 : this.kinds[i]; if (k === 0) g.x = g.x > 0.5 ? 0 : rnd(1) < 0.12 ? 1 : 0; if (k === 1) g.y = choose(this.irises); if (k === 2) g.y = choose([1, 0.75, 0.55, 0.1]) }
    for (let i = 0; i < this.kinds.length; i++) { const p = this.pane[i], g = this.paneGoal[i]; p.x = damp(p.x, g.x, 3, dt); const w = this.winks.get(i), v = dt * (w !== undefined && w > 0 ? 6.5 : this.kinds[i] === 5 ? 5.5 : 0.5); let y = g.y; if (w !== undefined) { const t = w + dt; if (t > 1.5) this.winks.delete(i); else { this.winks.set(i, t); if (t > 0) y = t < 0.35 ? 1 : t < 0.52 || t > 0.74 && t < 0.90 ? 0.04 : 1 } } p.y += Math.max(-v, Math.min(v, y - p.y)) }
    this.winT -= dt; if (this.winT < 0) { this.winT = rnd(3.5, 9); const i = Math.floor(rnd(this.data.windows)); this.winGoal[i] = this.winGoal[i] > 0.5 && this.winGoal.slice(0, this.data.windows).reduce((a, b) => a + b, 0) > this.data.windows * 0.72 ? 0 : 1 }
    for (let i = 0; i < this.win.length; i++) this.win[i] = damp(this.win[i], this.winGoal[i], 14, dt)
    { const S = this.state.image.data as unknown as Float32Array; for (let i = 0; i < 256; i++) { S[i * 4] = this.pane[i].x; S[i * 4 + 1] = this.pane[i].y; S[i * 4 + 2] = this.who[i]; this.lamps[i] = damp(this.lamps[i], this.lampGoal[i], 24, dt); S[i * 4 + 3] = this.lamps[i]; S[1024 + i * 4] = this.win[i]; S[1025 + i * 4] = this.data.tones?.[i] ?? 0 } this.state.needsUpdate = true } if (this.gel) this.gel.visible = look.id === 'lamplit'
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
  update(dt: number, near: THREE.Vector3[], eye?: THREE.Vector3, inn: THREE.Vector3[] = []) {
    super.update(dt, near, eye, inn); this.chase(dt)
    const t = U.uTime.value; const tilt = this.sign.children[0]; tilt.children[0].rotation.y = t * 0.45; tilt.children[1].rotation.z = Math.sin(t * 0.3) * 0.02; this.sign.position.y = this.at('sign').y + Math.sin(t * 0.8) * 0.03
    const dp = this.at('shopdoor'); this.door.want = near.some(p => Math.hypot(p.x - dp.x, p.z - dp.z) < 2.3 && p.y < 2) ? 1 : 0; this.door.open = damp(this.door.open, this.door.want, 6, dt); this.gate.open = damp(this.gate.open, this.gate.want, 1.6, dt)
    for (const [s, k] of [['L', -1], ['R', 1]] as const) { const d = this.nodes.get('shopdoor' + s)!; d.position.copy(d.userData.home).add(new THREE.Vector3(k * this.door.open * 0.93, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), d.rotation.y)); const g = this.nodes.get('gate' + s)!; g.position.copy(g.userData.home).add(new THREE.Vector3(k * this.gate.open * 2.9, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y)) }
    this.swing.v += (-this.swing.a * 4.6 - this.swing.v * 0.06) * dt; if (Math.abs(this.swing.a) < 0.09 && Math.abs(this.swing.v) < 0.16) this.swing.v += rnd(-0.03, 0.03); this.swing.a += this.swing.v * dt; this.nodes.get('swingseat')!.rotation.order = 'YXZ'; this.nodes.get('swingseat')!.rotation.x = this.swing.a
  }
}
/** the glow round every bulb. They can hang on something that moves */
export function halos(L: { p: number[]; s: number; k: string; c: string }[], power: { value: number } = U.uPower) {
  const g = new THREE.PlaneGeometry(1, 1); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPower: power, uHalo: U.uHalo, uStyle: U.uStyle }, vertexShader: `varying vec2 vU; varying vec3 vC; uniform float uStyle; void main() { vU = uv * 2.0 - 1.0; vC = instanceColor; vec4 c = viewMatrix * modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(instanceMatrix[0].xyz), b = instanceMatrix[2][2]; /* a street lamp's glow hangs behind its hat, or the hat is seen to be wearing it */ c.xyz *= 1.0 + (b < 0.0 && uStyle > 1.5 ? -b : -s * 0.35) / length(c.xyz); c.xy += position.xy * s * 2.0; gl_Position = projectionMatrix * c; }`, fragmentShader: `varying vec2 vU; varying vec3 vC; uniform float uPower, uHalo, uStyle; void main() { float r = length(vU); float a = 0.20 * smoothstep(1.0, 0.0, r) + 0.10 * smoothstep(0.62, 0.55, r); if (uStyle > 2.5 && uStyle < 3.5) { float f = fwidth(r); a = 0.045 * smoothstep(0.98 + f, 0.98 - f, r) + 0.085 * smoothstep(0.58 + f, 0.58 - f, r); } else if (uStyle > 0.5) a = 0.34 * exp(-r * r * 5.5) * smoothstep(1.0, 0.7, r); gl_FragColor = vec4(vC * a * uPower * uHalo, 1.0); }` })
  const h = new THREE.InstancedMesh(g, m, L.length); L.forEach((l, i) => { h.setMatrixAt(i, new THREE.Matrix4().makeScale(l.s, l.s, l.k === 'lamp' ? -1.15 : l.s).setPosition(l.p[0], l.p[1], l.p[2])); h.setColorAt(i, new THREE.Color().setStyle(l.c, THREE.NoColorSpace as any)) }); h.frustumCulled = false; h.renderOrder = 4; return h
}
export { choose, toon }
