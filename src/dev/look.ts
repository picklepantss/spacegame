/** Development camera: ?eye=x,y,z&at=x,y,z&fov=45 renders the empty town. */
import * as THREE from 'three'
import { U } from '../render/shared'
import { Space, SPACE } from '../world/space'
import { Block } from '../world/block'
import { Lane, Town } from '../world/town'
import { DRAWINGS, maps, type Drawing } from '../world/drawn'
import { setLook } from '../render/look'
const q = new URLSearchParams(location.search), v = (k: string, d: string) => new THREE.Vector3(...((q.get(k) ?? d).split(',').map(Number) as [number, number, number]))
THREE.ColorManagement.enabled = false; const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setSize(innerWidth, innerHeight); document.body.style.margin = '0'; document.body.append(r.domElement); r.setClearColor(SPACE)
const scene = new THREE.Scene(), id = q.get('d') ?? 'town', town = await (DRAWINGS.includes(id as Drawing) ? new Lane().load(id, ...maps(id as Drawing)) : id === 'meridian' ? new Block().load(id) : new Town().load(id)), space = await new Space().load(); scene.add(town.g, space.g); space.quiet(!!town.data.quiet); U.uTime.value = Number(q.get('t') ?? 12)
const fov = Number(q.get('fov') ?? 45), cam = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.1, 2500); cam.position.copy(v('eye', '0.6,1.62,4.3')); cam.lookAt(v('at', '0.6,1.80,-5'))
U.uInk.value.z = (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2))) / 1080; U.uRes.value.set(innerWidth, innerHeight); const flat = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); flat.needsUpdate = true; U.uShadow.value = flat; U.uShadowOn.value = 0
if (q.has('look')) await setLook(q.get('look')!, town.air)
;Object.assign(window, { scene, town, space, U })
;(window as any).view = (e: number[], a: number[], f = fov) => { cam.position.set(...(e as [number, number, number])); cam.fov = f; cam.updateProjectionMatrix(); cam.lookAt(...(a as [number, number, number])); U.uInk.value.z = (2 * Math.tan(THREE.MathUtils.degToRad(f / 2))) / 1080; for (let i = 0; i < 8; i++) town.update(0.03, [], cam.position); cam.updateMatrixWorld(); town.plants?.update(cam); space.update(0.01, cam.position); r.render(scene, cam); return [r.info.render.triangles, r.info.render.calls] }
if (q.has('zones') && town instanceof Block) town.show(q.get('zones')!.split(','))
for (let i = 0; i < 40; i++) town.update(0.03, []); space.update(0.01, cam.position); r.render(scene, cam); console.log('warning-free', r.info.render.triangles, r.info.render.calls); (window as any).info = r.info.render; (window as any).ready = true
