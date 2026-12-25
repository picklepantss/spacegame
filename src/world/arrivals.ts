/** What's coming, and how it's getting on. Little flaps, amber letters, and a machine behind it that is doing its best. */
import * as THREE from 'three'
import { rnd } from '../core/math'

const ROWS: [string, string[]][] = [
  ['SATURDAY', ['HERE']], ['SUNDAY', ['ONE SLEEP']], ['MONDAY', ['CANCELLED', 'CANCELLED?', 'OH. NO. ON TIME']], ['SHUTTLE', ['GOING ROUND', 'ROUND AGAIN']], ['NUMBER 3', ['BEHIND YOU', 'ABOVE YOU', 'IN A MINUTE']], ['THE POST', ['SOON-ISH', 'NEXT DOOR\'S']], ['SUPPER', ['NEARLY', 'IT\'S GOING COLD']], ['COMET LANE', ['WHEN BUILT', 'WHEN BUILT']],
  ['GRAN', ['TUESDAY', 'EARLY. HIDE']], ['GERALD', ['AT LARGE', 'BEING WALKED']], ['THE FUTURE', ['ARRIVED', 'LOOKS THE SAME']], ['BEDTIME', ['DISPUTED', 'FIVE MORE MINS']], ['SUMMER', ['DELAYED', 'STUCK AT RIM']], ['YOUR IDEA', ['STILL BOARDING']], ['MR FENN', ['WAITING', 'STILL WAITING']], ['A BREEZE', ['DUE FOR SERVICE']],
]
const W = 540, H = 240, N = 5, SIGNS = 'ABCDEFGHIJKLMNOPRSTUVWY 0123'
export class Arrivals {
  g: THREE.Mesh; onFlap: (p: THREE.Vector3) => void = () => {}
  private c = document.createElement('canvas'); private t: THREE.CanvasTexture; private rows: { a: string; b: string; flip: number }[] = []; private i = N; private wait = 5; private tick = 0; private dirty = true
  constructor(p: THREE.Vector3, yaw: number) {
    this.c.width = W; this.c.height = H; this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.NoColorSpace; this.t.anisotropy = 4; this.g = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 1.16), new THREE.ShaderMaterial({ uniforms: { t: { value: this.t } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main() { gl_FragColor = vec4(texture2D(t, u).rgb, 1.0); }' })); this.g.position.copy(p); this.g.rotation.y = yaw; this.g.name = 'arrivals'
    for (let i = 0; i < N; i++) this.rows.push({ a: ROWS[i][0], b: ROWS[i][1][0], flip: 0 })
  }
  private draw() {
    const x = this.c.getContext('2d')!, h = H / N; x.fillStyle = '#17161c'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; this.rows.forEach((r, i) => {
      const y = i * h, mix = (s: string, k: number) => r.flip > 0 ? s.split('').map((q, j) => (q !== ' ' && r.flip * 1.15 > (j + k) / 22 ? SIGNS[Math.floor(rnd(SIGNS.length))] : q)).join('') : s; x.fillStyle = i % 2 ? '#1f1d25' : '#25222c'; x.fillRect(4, y + 3, W - 8, h - 6)
      x.font = 'bold 27px "Courier New", ui-monospace, monospace'; x.fillStyle = '#f6e3bd'; x.textAlign = 'left'; x.fillText(mix(r.a, 0), 16, y + h / 2 + 1, 210); x.fillStyle = /CANCEL|DELAY|DISPUT|COLD|HIDE|LARGE/.test(r.b) ? '#f0674a' : '#ffc64d'; x.textAlign = 'right'; x.fillText(mix(r.b, 8), W - 16, y + h / 2 + 1, 268); x.fillStyle = 'rgba(0,0,0,0.42)'; x.fillRect(4, y + h / 2 - 1, W - 8, 2)
    }); this.t.needsUpdate = true
  }
  update(dt: number, eye: THREE.Vector3) {
    const d = eye.distanceTo(this.g.position); this.g.visible = d < 60; if (d > 34) return; if (this.dirty) { this.dirty = false; this.draw() }
    this.wait -= dt; if (this.wait < 0) { this.wait = rnd(5, 9); this.i++; const [a, b] = ROWS[this.i % ROWS.length], k = Math.floor(rnd(b.length)), old = this.rows.findIndex(r => r.a === a), r = this.rows[old >= 0 ? old : this.i % N]; r.a = a; r.b = b[k]; r.flip = 1; if (d < 14) this.onFlap(this.g.position) }
    let on = false; for (const r of this.rows) if (r.flip > 0) { r.flip -= dt * 1.15; on = true } if (on && (this.tick -= dt) < 0) { this.tick = 0.055; this.draw() } else if (on && this.rows.every(r => r.flip <= 0)) this.draw()
  }
}
