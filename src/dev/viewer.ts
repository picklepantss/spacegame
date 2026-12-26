/** Development turntable: ?m=ham&mode=idle|walk|run|jump&yaw=.. renders a contact sheet of one character. */
import * as THREE from 'three'
import { Actor, Biped, Blob, Crawler } from '../characters/actor'
import { paintTexture, U } from '../render/shared'
import { Shadow } from '../render/shadow'
const q = new URLSearchParams(location.search), g = (k: string, d: string) => q.get(k) ?? d
THREE.ColorManagement.enabled = false
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setSize(innerWidth, innerHeight); document.body.style.margin = '0'; document.body.append(r.domElement); r.autoClear = false
U.uPaint.value = paintTexture(); const gt = new THREE.DataTexture(new Uint8Array([Number(g('warm', '0')), 255, 255, 255]), 1, 1); gt.needsUpdate = true; U.uGround.value = gt
const scene = new THREE.Scene(), a = (g('m', '') === 'gerald' ? new Crawler() : g('m', '') === 'dough' ? new Blob() : ['duncan', 'bernard', 'operator', 'melon', 'trivet'].includes(g('m', '')) ? new Actor() : new Biped()) as Biped, H = innerHeight
const fl = new THREE.Mesh(new THREE.CircleGeometry(3, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7d75b2 })); scene.add(fl); const sh = new Shadow(1024, 3)
const views = g('yaw', '0,40,90,180,-140').split(',').map(Number), size = Number(g('size', '0.95')), cy = Number(g('cy', '0.80')), pitch = Number(g('pitch', '6'))
await (a as Actor).load(g('m', 'ham')); scene.add(a.root)
const mode = g('mode', 'idle'), ph = Number(g('ph', '0')); a.speed = mode === 'walk' ? 1.9 : mode === 'run' ? 4.8 : 0; if (mode === 'jump') { a.grounded = false; a.vy = Number(g('vy', '2')) } if (mode === 'sit') { a.sit = 1 }
if (q.get('reach')) { const [x, y, z] = q.get('reach')!.split(',').map(Number); a.reach = { L: { p: new THREE.Vector3(x, y, z), w: 1 }, R: { p: new THREE.Vector3(-x, y, z), w: 1 } } }
a.mood = { open: Number(g('open', '.86')), low: Number(g('low', '0')), mouth: g('mouth', 'smile') as any }; a.headYaw = Number(g('hy', '0'))
for (let i = 0; i < 90; i++) { a.update(1 / 60) } a.phase = ph; a.time = 20; a.update(0.0001)
const phs = q.get('phs')?.split(',').map(Number)
U.uInk.value.z = 2 * Math.tan(THREE.MathUtils.degToRad(15)) / H * (H / 1080); U.uRes.value.set(innerWidth / views.length, H)
r.setClearColor(0x9a93bd); sh.render(r, scene, new THREE.Vector3()); r.setClearColor(0x9a93bd); r.clear(); const w = innerWidth / views.length
const cam = new THREE.PerspectiveCamera(30, w / H, 0.05, 100), D = size / Math.tan(THREE.MathUtils.degToRad(15))
views.forEach((y, i) => { if (phs) { a.phase = phs[i]; a.update(0.0001); a.root.updateMatrixWorld(true) } const t = THREE.MathUtils.degToRad(y), p = THREE.MathUtils.degToRad(pitch); cam.position.set(Math.sin(t) * Math.cos(p) * D, cy + Math.sin(p) * D, Math.cos(t) * Math.cos(p) * D); cam.lookAt(0, cy, 0); r.setViewport(i * w, 0, w, H); r.setScissor(i * w, 0, w, H); r.setScissorTest(true); r.render(scene, cam) })
;(window as any).ready = true
