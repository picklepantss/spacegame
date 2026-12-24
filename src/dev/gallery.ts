/** Development gallery: ?f=file.glb&n=a,b,c&yaw=20&w=3&cy=1&h=1.6 shows named models side by side in the game's own light. rows=2 wraps. */
import * as THREE from 'three'
import { dress, loadGLB } from '../core/assets'
import { paintTexture, U } from '../render/shared'
const q = new URLSearchParams(location.search), g = (k: string, d: string) => q.get(k) ?? d
THREE.ColorManagement.enabled = false; const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setSize(innerWidth, innerHeight); document.body.style.margin = '0'; document.body.append(r.domElement); r.autoClear = false
U.uPaint.value = paintTexture(); const gt = new THREE.DataTexture(new Uint8Array([Number(g('warm', '40')), 255, 255, 255]), 1, 1); gt.needsUpdate = true; U.uGround.value = gt; const sh = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); sh.needsUpdate = true; U.uShadow.value = sh
const kind = g('kind', 'world') as 'world' | 'actor', all = new Map<string, THREE.Object3D>()
for (const f of g('f', '_flora.glb').split(',')) for (const [k, o] of dress(await loadGLB(f), kind)) all.set(k, o)
const names = q.get('n')?.split(',') ?? [...all].filter(([k, o]) => !/__ink|hull|^ink/.test(k) && ((o as THREE.Mesh).isMesh || o.children.some(c => (c as THREE.Mesh).isMesh)) && o.parent?.parent === null).map(([k]) => k)
const rows = Number(g('rows', '1')), cols = Math.ceil(names.length / rows), w = innerWidth / cols, h = innerHeight / rows, half = Number(g('h', '1.6')), cy = Number(g('cy', '1.2')), pitch = THREE.MathUtils.degToRad(Number(g('pitch', '10'))), yaw = g('yaw', '20').split(',').map(Number), cam = new THREE.PerspectiveCamera(24, w / h, 0.1, 300), D = half / Math.tan(THREE.MathUtils.degToRad(12))
U.uInk.value.z = ((2 * Math.tan(THREE.MathUtils.degToRad(12))) / h) * (h / 1080) * 1.4; U.uRes.value.set(w, h); r.setClearColor(0x2a2a44); r.clear()
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: q.has('lawn') ? 0x64753f : 0x7d75b2 }))
names.forEach((n, i) => { const s = new THREE.Scene(), o = all.get(n); if (!o) { console.log('warning no', n); return } o.position.set(0, 0, 0); s.add(o, floor); const a = THREE.MathUtils.degToRad(yaw[i % yaw.length]); cam.position.set(Math.sin(a) * Math.cos(pitch) * D, cy + Math.sin(pitch) * D, Math.cos(a) * Math.cos(pitch) * D); cam.lookAt(0, cy, 0); const x = (i % cols) * w, y = innerHeight - (Math.floor(i / cols) + 1) * h; r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.setScissorTest(true); r.clear(); r.render(s, cam) })
;(window as any).names = names; (window as any).ready = true
