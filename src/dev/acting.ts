/** The rehearsal room on its own page. ?hold=1 stops the clock so tools/ scripts can step it; window.studio drives everything. */
import * as THREE from 'three'
import '../ui/style.css'
import { Studio } from '../studio/studio'
const q = new URLSearchParams(location.search); THREE.ColorManagement.enabled = false; document.body.dataset.mode = 'play'
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; document.body.prepend(r.domElement); r.domElement.style.cssText = 'position:fixed;inset:0'
const s = new Studio(r, null, null), size = () => { r.setPixelRatio(Number(q.get('px') ?? Math.min(2, devicePixelRatio))); r.setSize(innerWidth, innerHeight); s.resize(innerWidth, innerHeight) }; size(); addEventListener('resize', size); if (q.has('bare')) s.root.classList.add('bare')
await s.open(); (window as any).studio = s; (window as any).THREE = THREE; let last = performance.now()
if (!q.has('hold')) requestAnimationFrame(function go(t) { requestAnimationFrame(go); s.frame(clampDt(t - last)); last = t }); else s.frame(0)
function clampDt(ms: number) { return Math.min(0.05, Math.max(0, ms / 1000)) }
;(window as any).ready = true
