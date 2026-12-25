/** A picture of a thing, with nothing behind it: for menus, albums, and anywhere else that wants a likeness rather than the thing itself. */
import * as THREE from 'three'
import { rad } from '../core/math'
import { U } from './shared'

const flat = (v: number) => { const t = new THREE.DataTexture(new Uint8Array([v, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t }
let floor: THREE.DataTexture | null = null, sky: THREE.DataTexture | null = null
/** whatever is in this scene, from here, on its own. ink: how heavy the pen is, compared with usual */
export function still(r: THREE.WebGLRenderer, s: THREE.Scene, cam: THREE.PerspectiveCamera, w: number, h: number, ink = 0.9): HTMLCanvasElement {
  const keep = { g: U.uGround.value, s: U.uShadow.value, on: U.uShadowOn.value, ink: U.uInk.value.clone(), res: U.uRes.value.clone(), thin: U.uThin.value, hole: U.uHole.value.w, style: U.uStyle.value }; U.uStyle.value = 0; U.uGround.value = floor ??= flat(60); U.uShadow.value = sky ??= flat(255); U.uShadowOn.value = 0; U.uThin.value = U.uHole.value.w = 0; U.uInk.value.z = ((2 * Math.tan(rad(cam.fov / 2))) / h) * ink * (cam.view?.enabled ? cam.view.height / cam.view.fullHeight : 1); U.uRes.value.set(w, h)
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(s, cam); const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(rt, 0, 0, w, h, px); r.setRenderTarget(null); r.setClearColor(col, al); rt.dispose()
  U.uGround.value = keep.g; U.uShadow.value = keep.s; U.uShadowOn.value = keep.on; U.uInk.value.copy(keep.ink); U.uRes.value.copy(keep.res); U.uThin.value = keep.thin; U.uHole.value.w = keep.hole; U.uStyle.value = keep.style
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!, im = x.createImageData(w, h); for (let j = 0; j < h; j++) im.data.set(px.subarray((h - 1 - j) * w * 4, (h - j) * w * 4), j * w * 4); x.putImageData(im, 0, 0); return c
}
