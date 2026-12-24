import * as THREE from 'three'
import { dress, loadGLB, track } from '../core/assets'
import { rad } from '../core/math'
import { U } from '../render/shared'
import { toon } from '../render/materials'

/** Everything outside the glass. Always near-black; depth comes from real distance, not from haze. */
export const SPACE = 0x050709
/** azimuth clockwise from north (-z), elevation, distance */
const polar = (az: number, el: number, d: number) => new THREE.Vector3(Math.sin(rad(az)) * Math.cos(rad(el)) * d, Math.sin(rad(el)) * d, -Math.cos(rad(az)) * Math.cos(rad(el)) * d)

const NAMES = ['District Nine. Every window has a kettle behind it.', 'Somebody over there is looking back at you through a telescope. You both pretend not to.', 'Tangerine Terrace. The posh one. They have a second hoop.', 'A district. A light goes off. Another comes on. Bedtime is a relay.', 'Lower Perihelion. Good chips, bad parking.']

export class Space {
  g = new THREE.Group(); private ships: { o: THREE.Object3D; a: THREE.Vector3; b: THREE.Vector3; t: number; dur: number; roll: number }[] = []; private sats: THREE.Object3D[] = []; planet!: THREE.Group; private stars!: THREE.Points
  async load() {
    const far = await track(loadGLB('far.glb')), n = dress(far, 'world'), take = (k: string) => { const o = n.get(k)!; o.removeFromParent(); return o }
    this.makeStars(); this.makePlanet()
    // residential districts: the first seven echo the concept skyline, the rest are thinly spread
    const spots: [number, number, number, number, number][] = [[-7, 13.0, 330, 0, 1.0], [5.5, 11.0, 300, 1, 1.0], [12.5, 10.2, 350, 0, 0.95], [21, 11.6, 290, 3, 1.1], [3.5, 2.8, 420, 2, 1.0], [11.5, 3.2, 440, 0, 1.15], [18, 0.6, 380, 1, 0.8], [38, 5.0, 420, 2, 1.0], [58, 14, 380, 1, 1.0], [83, 3.0, 340, 0, 1.0], [-33, 4.5, 440, 3, 1.1], [-62, 11, 360, 0, 1.0], [-88, 1.5, 420, 2, 1.0], [118, 9, 400, 3, 1.1], [160, 3, 360, 1, 1.0], [186, 8, 420, 0, 1.0], [206, 2.0, 300, 2, 1.1], [232, 10, 380, 3, 1.0], [246, -2, 330, 0, 1.0]]
    const lit = toon('world', { unique: true, tint: new THREE.Color(1.75, 1.7, 1.55) }) // far districts carry their own soft light
    const src = [0, 1, 2, 3].map(i => take('hab' + i)); for (const [az, el, d, k, s] of spots) { const o = src[k].clone(); this.seen.push({ o, r: 7, s: NAMES[this.seen.length % NAMES.length] }); o.position.copy(polar(az, el, d)); o.scale.setScalar(s * 1.3); o.rotation.y = az * 3.1; o.traverse(m => { const q = m as THREE.Mesh; if (q.isMesh && (q.material as THREE.Material).name === 'toon-world') q.material = lit }); this.g.add(o) }
    const arc = take('arc'); arc.position.copy(polar(222, 21, 640)); arc.lookAt(0, 0, 0); arc.rotateZ(0.5); this.g.add(arc)
    const sat = take('sat'); for (const [az, el, d] of [[-24, 24, 150], [214, 17, 130]]) { const o = sat.clone(); o.position.copy(polar(az, el, d)); o.rotation.set(0.4, az, 0.5); this.g.add(o); this.sats.push(o); this.seen.push({ o, r: 3, s: 'A satellite. It has been broadcasting the same quiz show since before you were born.' }) }
    const sh = [0, 1, 2, 3].map(i => take('ship' + i)), lanes: [number, number, number, number, number, number, number, number, number][] = [ // az0 el0 d0 az1 el1 d1 seconds ship scale
      [-50, 15, 190, 62, 19, 170, 74, 1, 1.5], [66, 8, 230, -46, 10, 210, 96, 3, 1.4], [170, 10, 95, 265, 17, 120, 58, 0, 1.5], [262, 5, 150, 172, 8, 140, 82, 1, 1.5], [-20, 32, 160, 48, 6, 260, 64, 2, 1.8], [236, 2, 110, 196, 25, 170, 66, 3, 1.3], [95, 14, 190, 150, 9, 190, 70, 0, 1.6]]
    lanes.forEach(([a0, e0, d0, a1, e1, d1, dur, k, s], i) => { const o = sh[k].clone(); o.scale.setScalar(s); this.g.add(o); this.ships.push({ o, a: polar(a0, e0, d0), b: polar(a1, e1, d1), t: (i * 0.37) % 1, dur, roll: i }); this.seen.push({ o, r: 5, s: ['A saucer, indicating left. It has been indicating left for some time.', 'A freighter. Mostly cushions, according to the manifest.', 'The late shuttle to Ring Two. Somebody waves. You wave back. They were stretching.', 'A little runabout, lost and too proud to ask.'][k] }) })
    return this
  }
  private makeStars() {
    let s = 91; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const P: number[] = [], B: number[] = []
    for (let i = 0; i < 760; i++) { const y = r() * 1.5 - 0.5, a = r() * Math.PI * 2, k = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); P.push(Math.cos(a) * k * 1400, y * 1400, Math.sin(a) * k * 1400); B.push(Math.pow(r(), 3.2)) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('b', new THREE.Float32BufferAttribute(B, 1))
    this.stars = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uRes: U.uRes, uTime: U.uTime }, depthWrite: false, transparent: true,
      vertexShader: `attribute float b; varying float vB; uniform vec2 uRes; uniform float uTime; void main() { vB = 0.50 + 0.50 * b + 0.05 * sin(uTime * 0.7 + position.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = (2.6 + 2.8 * b * b) * max(uRes.y / 1080.0, 0.75); }`,
      fragmentShader: `varying float vB; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.93, 0.93, 1.0), vB * smoothstep(0.5, 0.28, d)); }` })); this.stars.frustumCulled = false; this.stars.renderOrder = -10
  }
  private makePlanet() {
    const p = (this.planet = new THREE.Group()), L = new THREE.Vector3(-0.62, 0.55, 0.62).normalize()
    const vs = `varying vec3 vN; varying vec3 vP; void main() { vP = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: { L: { value: L } }, vertexShader: vs, fragmentShader: `varying vec3 vN; varying vec3 vP; uniform vec3 L;
      float st(float a, float v) { float f = fwidth(v); return smoothstep(a - f, a + f, v); }
      void main() { float a = atan(vP.z, vP.x), y = vP.y + 0.035 * sin(a * 2.0 + vP.y * 5.0) + 0.018 * sin(a * 5.0 + 1.0); float k = fract(y * 3.4 + 0.12), j = fract(y * 1.7 + 0.55);
        vec3 c = mix(vec3(0.545, 0.408, 0.765), vec3(0.475, 0.345, 0.700), st(0.52, k)); c = mix(c, vec3(0.640, 0.510, 0.845), st(0.74, j) * (1.0 - st(0.97, j))); vec2 q = vec2(a * 1.0 + 0.6, (vP.y + 0.28) * 4.2); c = mix(c, vec3(0.420, 0.300, 0.640), 1.0 - st(0.30, length(q)));
        float l = dot(normalize(vN), L); c *= mix(vec3(0.40, 0.36, 0.50), vec3(1.0), st(0.02, l)); c = mix(c, c * vec3(0.80, 0.78, 0.88), (1.0 - st(0.30, l)) * st(0.02, l)); gl_FragColor = vec4(c, 1.0); }` })); ball.rotation.z = 0.32; ball.rotation.x = 0.12
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.36, 1.78, 96, 1), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { L: { value: L } }, vertexShader: vs, fragmentShader: `varying vec3 vP; void main() { float r = length(vP.xy); float f = fwidth(r); vec3 c = mix(vec3(0.50, 0.40, 0.66), vec3(0.66, 0.55, 0.80), smoothstep(1.47 - f, 1.47 + f, r)); c = mix(c, vec3(0.40, 0.31, 0.56), smoothstep(1.70 - f, 1.70 + f, r)); gl_FragColor = vec4(c, 1.0); }` }))
    p.add(ball, ring); p.scale.setScalar(84); p.position.copy(polar(9.7, 18.3, 900))
    // seen from the street the ring is a thin ellipse climbing to the right, its near side crossing below the middle
    const v = p.position.clone().normalize(), rt = new THREE.Vector3().crossVectors(v, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(rt, v), roll = rad(-17), n = up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(rt, Math.sin(roll)).multiplyScalar(Math.cos(rad(9))).addScaledVector(v, -Math.sin(rad(9)))
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
    const moon = (az: number, el: number, d: number, s: number, c: [number, number, number], say: string) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.ShaderMaterial({ uniforms: { L: { value: L }, C: { value: new THREE.Vector3(...c) } }, vertexShader: vs, fragmentShader: `varying vec3 vN; varying vec3 vP; uniform vec3 L; uniform vec3 C; void main() { float l = dot(normalize(vN), L), f = fwidth(l); vec3 c = C; for (int i = 0; i < 5; i++) { float k = float(i); vec3 q = normalize(vec3(sin(k * 2.4), cos(k * 1.7), sin(k * 4.1 + 1.0))); float d = distance(normalize(vP), q); c = mix(c, C * 0.82, 1.0 - smoothstep(0.22 + 0.05 * k - 0.02, 0.24 + 0.05 * k, d)); } gl_FragColor = vec4(c * mix(0.30, 1.0, smoothstep(-f, f, l - 0.05)), 1.0); }` })); m.scale.setScalar(s); m.position.copy(polar(az, el, d)); this.g.add(m); this.seen.push({ o: m, r: s, s: say }) }
    moon(-36, 27, 1000, 17, [0.62, 0.60, 0.70], 'A moon. Small, grey, doing its best.'); moon(148, 24, 1000, 24, [0.70, 0.52, 0.46], 'A moon the colour of a biscuit. Nobody has checked.'); moon(243, 13, 1100, 30, [0.56, 0.66, 0.66], 'Gran says there is a very good caf\u00e9 on that one. Gran says that about most places.'); this.g.add(this.stars, p); this.seen.push({ o: p, r: 84, s: 'Big Lilac. Forty-one moons, one ring, no known hobbies.' })
  }
  private seen: { o: THREE.Object3D; r: number; s: string }[] = []
  /** what the telescope can name, nearest to the middle of the view */
  sight(dir: THREE.Vector3, from: THREE.Vector3): string { let best = 0.02, s = ''; const v = new THREE.Vector3(); for (const k of this.seen) { if (!k.o.visible) continue; v.copy(k.o.position).sub(from); const l = v.length(), a = v.divideScalar(l).angleTo(dir) - Math.asin(Math.min(0.9, k.r / l)); if (a < best) { best = a; s = k.s } } return s }
  update(dt: number, cam: THREE.Vector3) {
    this.stars.position.copy(cam) // stars are at infinity; everything else keeps true parallax
    for (const s of this.sats) s.rotateY(dt * 0.05)
    for (const s of this.ships) { s.t += dt / s.dur; if (s.t > 1.35) s.t = -0.05; const k = Math.min(Math.max(s.t, 0), 1); s.o.visible = s.t > 0 && s.t < 1; const mid = s.a.clone().add(s.b).multiplyScalar(0.62), p = s.a.clone().multiplyScalar((1 - k) ** 2).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(s.b, k * k), q = s.a.clone().multiplyScalar(-2 * (1 - k)).addScaledVector(mid, 2 - 4 * k).addScaledVector(s.b, 2 * k); s.o.position.copy(p); s.o.lookAt(p.clone().add(q)); s.o.rotateZ(Math.sin(U.uTime.value * 0.4 + s.roll) * 0.06) }
  }
}
