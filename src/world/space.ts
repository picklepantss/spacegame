import * as THREE from 'three'
import { dress, loadGLB, track } from '../core/assets'
import { rad } from '../core/math'
import { U } from '../render/shared'
import { toon } from '../render/materials'
import { stockUp } from '../render/look'

/** Everything outside the glass. Always near-black; depth comes from real distance, not from haze. */
export const SPACE = 0x050709
/** azimuth clockwise from north (-z), elevation, distance */
const polar = (az: number, el: number, d: number) => new THREE.Vector3(Math.sin(rad(az)) * Math.cos(rad(el)) * d, Math.sin(rad(el)) * d, -Math.cos(rad(az)) * Math.cos(rad(el)) * d)

const NAMES = ['District Nine. Every window has a kettle behind it.', 'Somebody over there is looking back at you through a telescope. You both pretend not to.', 'Tangerine Terrace. The posh one. They have a second hoop.', 'A district. A light goes off. Another comes on. Bedtime is a relay.', 'Lower Perihelion. Good chips, bad parking.']

/** which way the wheel goes up, in degrees west of north */
const WHEEL = 15
/** the districts you can still see when it's quiet */
const FAR = [6, 8, 11, 15, 17]
/** how big the dark one is, off the end of the deck */
const DUSK = 400
/** the way she comes: slowly, and rather lower than she's meant to */
const ROUTE = new THREE.CatmullRomCurve3([[330, 58, -560], [150, 60, -330], [40, 60, -170], [-60, 60, -74], [-190, 70, 10], [-420, 100, 150]].map(q => new THREE.Vector3(...(q as [number, number, number]))))
/** phi degrees round it from here: x across the street, h above it. The same sums as art/wheel.py */
const rim = (phi: number, x: number, h: number) => new THREE.Vector3(x, 1000 - (1000 - h) * Math.cos(rad(phi)), -(1000 - h) * Math.sin(rad(phi)))
const STOPS: [number, number, string][] = [[14, 48, 'Old Perigee. Nobody planned it, and nobody has ever found the way out twice.'], [24.5, 54, 'Aurora Gardens. Every balcony has a hose, and somebody standing under it.'], [36, 60, 'Meridian Towers. Forty floors of people who can hear each other\u2019s kettles.'], [49.5, 60, 'The Habitat District. The houses undock. Check yours is still there before you set off home.'], [65, 66, 'Celestial Heights. They can see everybody. They would like you to know that.'], [342, 46, 'Comet Lane, the other end of the wheel. It has been nearly finished since Gran was a girl.'], [344.6, 20, 'A sign. It says SOON. It has said SOON for forty years.']]

export class Space {
  g = new THREE.Group(); private ships: { o: THREE.Object3D; a: THREE.Vector3; b: THREE.Vector3; t: number; dur: number; roll: number }[] = []; private sats: THREE.Object3D[] = []; planet!: THREE.Group; private stars!: THREE.Points
  async load() {
    const far = await track(loadGLB('far.glb')), n = dress(far, 'world'), take = (k: string) => { const o = n.get(k)!; o.removeFromParent(); return o }
    this.makeStars(); this.makePlanet()
    // residential districts: the first seven echo the concept skyline, the rest are thinly spread
    const spots: [number, number, number, number, number][] = [[-7, 13.0, 330, 0, 1.0], [5.5, 11.0, 300, 1, 1.0], [12.5, 10.2, 350, 0, 0.95], [21, 11.6, 290, 3, 1.1], [3.5, 2.8, 420, 2, 1.0], [11.5, 3.2, 440, 0, 1.15], [18, 0.6, 380, 1, 0.8], [38, 5.0, 420, 2, 1.0], [58, 14, 380, 1, 1.0], [83, 3.0, 340, 0, 1.0], [-33, 4.5, 440, 3, 1.1], [-62, 11, 360, 0, 1.0], [-88, 1.5, 420, 2, 1.0], [118, 9, 400, 3, 1.1], [160, 3, 360, 1, 1.0], [186, 8, 420, 0, 1.0], [206, 2.0, 300, 2, 1.1], [232, 10, 380, 3, 1.0], [246, -2, 330, 0, 1.0]]
    const lit = toon('world', { unique: true, tint: new THREE.Color(1.75, 1.7, 1.55) }) // far districts carry their own soft light
    const src = [0, 1, 2, 3].map(i => take('hab' + i)); for (const [az, el, d, k, s] of spots) { const o = src[k].clone(); this.habs.push(o); this.seen.push({ o, r: 7, s: NAMES[this.seen.length % NAMES.length] }); o.position.copy(polar(az, el, d)); o.scale.setScalar(s * 1.3); o.rotation.y = az * 3.1; o.traverse(m => { const q = m as THREE.Mesh; if (q.isMesh && (q.material as THREE.Material).name === 'toon-world') q.material = lit }); this.g.add(o) }
    this.makeWheel(take, lit)
    const arc = (this.arc = take('arc')); arc.position.copy(polar(222, 21, 640)); arc.lookAt(0, 0, 0); arc.rotateZ(0.5); this.g.add(arc)
    const sat = take('sat'); for (const [az, el, d] of [[-24, 24, 150], [214, 17, 130]]) { const o = sat.clone(); o.position.copy(polar(az, el, d)); o.rotation.set(0.4, az, 0.5); this.g.add(o); this.sats.push(o); this.seen.push({ o, r: 3, s: 'A satellite. It has been broadcasting the same quiz show since before you were born.' }) }
    const sh = [0, 1, 2, 3].map(i => take('ship' + i)), lanes: [number, number, number, number, number, number, number, number, number][] = [ // az0 el0 d0 az1 el1 d1 seconds ship scale
      [-50, 15, 190, 62, 19, 170, 74, 1, 1.5], [66, 8, 230, -46, 10, 210, 96, 3, 1.4], [170, 10, 95, 265, 17, 120, 58, 0, 1.5], [262, 5, 150, 172, 8, 140, 82, 1, 1.5], [-20, 32, 160, 48, 6, 260, 64, 2, 1.8], [236, 2, 110, 196, 25, 170, 66, 3, 1.3], [95, 14, 190, 150, 9, 190, 70, 0, 1.6]]
    lanes.forEach(([a0, e0, d0, a1, e1, d1, dur, k, s], i) => { const o = sh[k].clone(); o.scale.setScalar(s); this.g.add(o); this.ships.push({ o, a: polar(a0, e0, d0), b: polar(a1, e1, d1), t: (i * 0.37) % 1, dur, roll: i }); this.seen.push({ o, r: 5, s: ['A saucer, indicating left. It has been indicating left for some time.', 'A freighter. Mostly cushions, according to the manifest.', 'The late shuttle to Ring Two. Somebody waves. You wave back. They were stretching.', 'A little runabout, lost and too proud to ask.'][k] }) })
    return this
  }
  /** the rest of the station: you live at the unfinished end of a wheel, so the other neighbourhoods go up into the sky and over your head */
  private makeWheel(take: (k: string) => THREE.Object3D, lit: THREE.Material) {
    const far = toon('world', { unique: true, tint: new THREE.Color(1.3, 1.28, 1.22) }), g = new THREE.Group(), w = [...Array(14).keys()].map(i => take('wheel' + i)); this.neon = [0, 1, 2, 3].map(i => take('soon' + i)); g.add(...w, ...this.neon); g.position.set(-8, -4, -8); g.rotation.y = rad(WHEEL); g.updateMatrixWorld(true); this.g.add(g); this.skyline.push(g)
    void lit; for (const o of w) o.traverse(m => { const q = m as THREE.Mesh; if (q.isMesh && /^toon/.test((q.material as THREE.Material).name)) q.material = far })
    for (const [phi, r, s] of STOPS) { const o = new THREE.Object3D(); o.position.copy(rim(phi, 0, r * 0.4)).applyMatrix4(g.matrixWorld); this.seen.push({ o, r, s }); this.skyline.push(o) }
    // the Number 3, going round. It takes all day to reach the other end, which you can see from here
    const P: number[] = [], K: number[] = []; for (let i = 0; i < 22; i++) for (let k = 0; k < 3; k++) { P.push(i / 22 + ((i * 7) % 5) * 0.004 + (i % 2 ? 1 : -1) * k * 0.00035, i % 2 ? 3.4 : -3.4, i % 2 ? -1 : 1); K.push(k) }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('k', new THREE.Float32BufferAttribute(K, 1))
    const t = new THREE.Points(b, new THREE.ShaderMaterial({ uniforms: { uRes: U.uRes, uTime: U.uTime }, vertexShader: `attribute float k; varying float vK; uniform vec2 uRes; uniform float uTime; void main() { vK = k; float a = (2.6 + fract(position.x + position.z * uTime * 0.00062) * 340.0) * 0.0174533, r = 996.0; vec4 p = modelViewMatrix * vec4(position.y, 1000.0 - r * cos(a), -r * sin(a), 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(uRes.y * 2.4 / -p.z, 1.6, 7.0); }`,
      fragmentShader: `varying float vK; void main() { if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(vK < 0.5 ? vec3(1.0, 0.95, 0.72) : vec3(0.95, 0.75, 0.25), 1.0); }` })); t.frustumCulled = false; g.add(t)
  }
  private neon: THREE.Object3D[] = []; private skyline: THREE.Object3D[] = []; private habs: THREE.Object3D[] = []; private still = false; private arc!: THREE.Object3D; private dusk!: THREE.Group; private biscuit!: THREE.Mesh; private liner: THREE.Object3D | null = null; private wanted = false
  /** how far through her crossing she is: below 0 she's still on her way, above 1 she's gone. People look up at about .45 */
  pass = -0.10
  /** what's flying about */ fleet() { return this.ships.map(s => s.o) }
  /** out in it, instead of looking up at it */ aloft(on: boolean) { void on }
  /** an emptier sky: one planet, close enough to be somebody, a few lights a very long way off, and the dark. Black isn't what's left over. It's what everything else is standing in front of */
  quiet(on: boolean) { this.still = on; for (const o of this.skyline) o.visible = !on; this.habs.forEach((o, i) => (o.visible = !on || FAR.includes(i))); this.planet.scale.setScalar(on ? 132 : 84); this.arc.visible = !on; for (const o of this.sats) o.visible = !on; this.dusk.visible = on; this.biscuit.position.copy(on ? polar(212, 13.5, 700) : polar(243, 13, 1100)); this.biscuit.scale.setScalar(on ? 15 : 30); if (on && !this.wanted) { this.wanted = true; void this.board() } if (this.liner) this.liner.visible = on }
  /** the Long Weekend. She isn't lit like the houses, being half a mile of ship: moonlight on her back, and a street's worth of lamps on her belly as she goes over */
  private async board() {
    const o: THREE.Object3D = await loadGLB('liner.glb'), m = new THREE.ShaderMaterial({ uniforms: { uSky: U.uSky, uTime: U.uTime, uUnder: this.under }, vertexShader: `attribute vec4 color; attribute vec4 _fx; varying vec3 vC; varying vec3 vN; varying vec3 vW; varying float vG; varying vec3 vP; void main() { vC = color.rgb; vG = _fx.z; vP = position; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vC; varying vec3 vN; varying vec3 vW; varying float vG; varying vec3 vP; uniform vec3 uSky; uniform float uTime, uUnder; float st(float a, float v) { float f = fwidth(v) + 0.02; return smoothstep(a - f, a + f, v); }
        void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(vec3(-0.62, 0.55, 0.62)); if (vG > 0.5) { float w = fract(sin(dot(floor(vP.xz * vec2(0.4, 0.45)), vec2(12.9, 78.2))) * 43758.5); gl_FragColor = vec4(vC * (0.86 + 0.14 * w), 1.0); return; }
          float l = dot(N, L), d = mix(st(0.05, l), smoothstep(-0.25, 0.85, l), uSky.y); vec3 c = vC * mix(vec3(0.36, 0.40, 0.60) * (0.72 + 0.28 * N.y), vec3(0.92, 0.95, 1.06), d); c += vC * vec3(0.58, 0.42, 0.26) * uUnder * mix(st(0.45, -N.y), smoothstep(-0.1, 1.0, -N.y), uSky.y); c += vec3(0.20, 0.25, 0.46) * pow(1.0 - max(dot(N, V), 0.0), 3.0) * uSky.y * (0.4 + 0.6 * d); gl_FragColor = vec4(c, 1.0); }` })
    o.traverse(q => { const k = q as THREE.Mesh; if (k.isMesh) { stockUp(k.geometry); k.material = m; k.frustumCulled = false } }); o.visible = this.still; this.g.add((this.liner = o)); this.seen.push({ o, r: 38, s: 'The Long Weekend. Seven decks, one funnel, no hurry. Everybody aboard is looking at you.' }); this.sail(0)
  }
  private under = { value: 0 }
  /** out of the dark beyond the end of the street, across in front of Big Lilac, over the roofs, and away over the lane */
  private sail(dt: number) {
    const o = this.liner; if (!o) return; this.pass += dt / 96; if (this.pass > 2.6) this.pass = -0.05; const k = this.pass, P = ROUTE; o.visible = this.still && k > 0 && k < 1; if (!o.visible) return
    const p = P.getPoint(k), q = P.getTangent(k); o.position.copy(p); o.lookAt(p.clone().add(q)); o.rotateZ(Math.sin(k * 9) * 0.02 - 0.05); this.under.value = Math.exp(-(Math.hypot(p.x + 8, p.z) ** 2) / 26000)
  }
  private makeStars() {
    let s = 91; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const P: number[] = [], B: number[] = []
    for (let i = 0; i < 760; i++) { const y = r() * 1.5 - 0.5, a = r() * Math.PI * 2, k = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); P.push(Math.cos(a) * k * 1400, y * 1400, Math.sin(a) * k * 1400); B.push(Math.pow(r(), 3.2)) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('b', new THREE.Float32BufferAttribute(B, 1))
    this.stars = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uRes: U.uRes, uTime: U.uTime, uSky: U.uSky }, depthWrite: false, transparent: true,
      vertexShader: `attribute float b; varying float vB; uniform vec2 uRes; uniform vec3 uSky; uniform float uTime; void main() { vB = 0.50 + 0.50 * b + 0.05 * sin(uTime * 0.7 + position.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = (2.6 + 2.8 * b * b) * (1.0 + (uSky.x - 1.0) * (0.35 + 1.4 * b * b)) * max(uRes.y / 1080.0, 0.75); }`,
      fragmentShader: `varying float vB; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.93, 0.93, 1.0), vB * smoothstep(0.5, 0.28, d)); }` })); this.stars.frustumCulled = false; this.stars.renderOrder = -10
  }
  private makePlanet() {
    const p = (this.planet = new THREE.Group()), L = new THREE.Vector3(-0.62, 0.55, 0.62).normalize()
    const vs = `varying vec3 vN; varying vec3 vP; varying vec3 vW; void main() { vP = position; vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({ uniforms: { L: { value: L }, uSky: U.uSky }, vertexShader: vs, fragmentShader: `varying vec3 vN; varying vec3 vP; varying vec3 vW; uniform vec3 L, uSky;
      float st(float a, float v) { float f = fwidth(v) + 0.10 * uSky.y; return smoothstep(a - f, a + f, v); }
      void main() { float a = atan(vP.z, vP.x), y = vP.y + 0.035 * sin(a * 2.0 + vP.y * 5.0) + 0.018 * sin(a * 5.0 + 1.0); float k = fract(y * 3.4 + 0.12), j = fract(y * 1.7 + 0.55);
        vec3 c = mix(vec3(0.545, 0.408, 0.765), vec3(0.475, 0.345, 0.700), st(0.52, k)); c = mix(c, vec3(0.640, 0.510, 0.845), st(0.74, j) * (1.0 - st(0.97, j))); vec2 q = vec2(a * 1.0 + 0.6, (vP.y + 0.28) * 4.2); c = mix(c, vec3(0.420, 0.300, 0.640), 1.0 - st(0.30, length(q)));
        float l = dot(normalize(vN), L), day = smoothstep(-0.20, 0.75, l), rim = 1.0 - max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.0); vec3 h = c * mix(vec3(0.40, 0.36, 0.50), vec3(1.0), st(0.02, l)); h = mix(h, h * vec3(0.80, 0.78, 0.88), (1.0 - st(0.30, l)) * st(0.02, l)); vec3 sf = c * mix(vec3(0.13, 0.12, 0.24), vec3(1.16, 1.10, 1.06), day) + vec3(0.30, 0.34, 0.60) * uSky.z * pow(rim, 3.5) * smoothstep(-0.35, 0.5, l); c = mix(h, sf, uSky.y); gl_FragColor = vec4(c, 1.0); }` })); ball.rotation.z = 0.32; ball.rotation.x = 0.12
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.36, 1.78, 96, 1), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { L: { value: L } }, vertexShader: vs, fragmentShader: `varying vec3 vP; void main() { float r = length(vP.xy); float f = fwidth(r); vec3 c = mix(vec3(0.50, 0.40, 0.66), vec3(0.66, 0.55, 0.80), smoothstep(1.47 - f, 1.47 + f, r)); c = mix(c, vec3(0.40, 0.31, 0.56), smoothstep(1.70 - f, 1.70 + f, r)); gl_FragColor = vec4(c, 1.0); }` }))
    p.add(ball, ring); p.scale.setScalar(84); p.position.copy(polar(9.7, 18.3, 900))
    // seen from the street the ring is a thin ellipse climbing to the right, its near side crossing below the middle
    const v = p.position.clone().normalize(), rt = new THREE.Vector3().crossVectors(v, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(rt, v), roll = rad(-17), n = up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(rt, Math.sin(roll)).multiplyScalar(Math.cos(rad(9))).addScaledVector(v, -Math.sin(rad(9)))
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
    const moon = (az: number, el: number, d: number, s: number, c: [number, number, number], say: string) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.ShaderMaterial({ uniforms: { L: { value: L }, C: { value: new THREE.Vector3(...c) }, uSky: U.uSky }, vertexShader: vs, fragmentShader: `varying vec3 vN; varying vec3 vP; uniform vec3 L, uSky; uniform vec3 C; void main() { float l = dot(normalize(vN), L), f = fwidth(l); vec3 c = C; for (int i = 0; i < 5; i++) { float k = float(i); vec3 q = normalize(vec3(sin(k * 2.4), cos(k * 1.7), sin(k * 4.1 + 1.0))); float d = distance(normalize(vP), q); c = mix(c, C * 0.82, 1.0 - smoothstep(0.22 + 0.05 * k - 0.02, 0.24 + 0.05 * k, d)); } gl_FragColor = vec4(c * mix(mix(0.30, 1.0, smoothstep(-f, f, l - 0.05)), mix(0.10, 1.12, smoothstep(-0.20, 0.75, l)), uSky.y), 1.0); }` })); m.scale.setScalar(s); m.position.copy(polar(az, el, d)); this.g.add(m); this.seen.push({ o: m, r: s, s: say }); return m }
    // and, off the end of the deck, the night side of something enormous. You can only tell it's there by the stars it's standing in front of, and the thin line of morning along its top
    const D = (this.dusk = new THREE.Group()), at = polar(225, 1.5, 1180), away = at.clone().normalize(), side = new THREE.Vector3().crossVectors(away, new THREE.Vector3(0, 1, 0)).normalize(), sun = away.clone().multiplyScalar(0.62).add(new THREE.Vector3(0, 0.80, 0)).addScaledVector(side, -0.34).normalize()
    const big = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 80), new THREE.ShaderMaterial({ uniforms: { L: { value: sun }, uSky: U.uSky }, vertexShader: vs, fragmentShader: `varying vec3 vN; varying vec3 vP; varying vec3 vW; uniform vec3 L, uSky; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float l = dot(N, L), r = 1.0 - max(dot(N, V), 0.0), f = fwidth(l), w = l + 0.018 * sin(vP.y * 26.0 + 1.6 * sin(vP.x * 5.0)) + 0.012 * sin(vP.y * 57.0 + 2.0 * sin(vP.z * 7.0));
      vec3 lit = mix(vec3(0.07, 0.22, 0.32), vec3(0.26, 0.58, 0.60), smoothstep(0.02, 0.34, w)); lit = mix(lit, vec3(0.93, 0.90, 0.78), smoothstep(0.30, 0.66, w)); float day = mix(smoothstep(0.10 - f, 0.10 + f, l), smoothstep(-0.10, 0.22, w), uSky.y); vec3 c = mix(vec3(0.017, 0.026, 0.044), lit, day); c += vec3(0.06, 0.17, 0.22) * pow(r, 3.5) * smoothstep(-0.70, 0.1, l) * uSky.y; gl_FragColor = vec4(c, 1.0); }` }))
    const air = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSky: U.uSky }, vertexShader: `varying vec2 vU; void main() { vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `varying vec2 vU; uniform vec3 uSky; void main() { float r = length(vU), a = max(dot(vU / max(r, 0.01), normalize(vec2(-0.34, 0.80))), 0.0); gl_FragColor = vec4(vec3(0.30, 0.56, 0.60) * exp(-max(r - 1.0, 0.0) * 22.0) * step(0.99, r) * a * a * 0.50 * uSky.y, 1.0); }` }))
    D.add(big, air); D.scale.setScalar(DUSK); D.position.copy(at); air.lookAt(away.clone().negate()); D.visible = false; this.g.add(D); this.seen.push({ o: D, r: DUSK, s: 'The big dark one. It is always just about to be morning there.' })
    moon(-36, 27, 1000, 17, [0.62, 0.60, 0.70], 'A moon. Small, grey, doing its best.'); moon(148, 24, 1000, 24, [0.70, 0.52, 0.46], 'A moon the colour of a biscuit. Nobody has checked.'); this.biscuit = moon(243, 13, 1100, 30, [0.56, 0.66, 0.66], 'Gran says there is a very good caf\u00e9 on that one. Gran says that about most places.'); this.g.add(this.stars, p); this.seen.push({ o: p, r: 84, s: 'Big Lilac. Forty-one moons, one ring, no known hobbies.' })
  }
  private seen: { o: THREE.Object3D; r: number; s: string }[] = []
  /** what the telescope can name, nearest to the middle of the view */
  sight(dir: THREE.Vector3, from: THREE.Vector3): string { let best = 0.02, s = ''; const v = new THREE.Vector3(); for (const k of this.seen) { if (!k.o.visible) continue; v.copy(k.o.position).sub(from); const l = v.length(), a = v.divideScalar(l).angleTo(dir) - Math.asin(Math.min(0.9, k.r / l)); if (a < best) { best = a; s = k.s } } return s }
  update(dt: number, cam: THREE.Vector3) {
    this.stars.position.copy(cam) // stars are at infinity; everything else keeps true parallax
    this.sail(dt); for (const s of this.sats) s.rotateY(dt * 0.05)
    const n = U.uTime.value % 23; this.neon.forEach((o, i) => (o.visible = i === 2 ? !(n > 9 && n < 13.5 && Math.sin(n * 41) > -0.2) : !(n > 20 && n < 20.09))) // the third letter has a loose wire
    for (const s of this.ships) { s.t += dt / s.dur; if (s.t > 1.35) s.t = -0.05; const k = Math.min(Math.max(s.t, 0), 1); s.o.visible = s.t > 0 && s.t < 1 && !(this.still && s.roll % 3); const mid = s.a.clone().add(s.b).multiplyScalar(0.62), p = s.a.clone().multiplyScalar((1 - k) ** 2).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(s.b, k * k), q = s.a.clone().multiplyScalar(-2 * (1 - k)).addScaledVector(mid, 2 - 4 * k).addScaledVector(s.b, 2 * k); s.o.position.copy(p); s.o.lookAt(p.clone().add(q)); s.o.rotateZ(Math.sin(U.uTime.value * 0.4 + s.roll) * 0.06) }
  }
}
