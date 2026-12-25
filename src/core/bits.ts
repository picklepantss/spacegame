/** Small things that nearly everybody needs. */
import * as THREE from 'three'

export const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
export const forward = (yaw: number, k = 1) => new THREE.Vector3(Math.sin(yaw) * k, 0, Math.cos(yaw) * k)
/** shuffle bag, so nobody repeats themselves until they have run out of things to say */
export const bag = <T>(a: T[]) => { let q: T[] = [], last: T; return () => { if (!q.length) { q = [...a].sort(() => Math.random() - 0.5); if (q[0] === last && q.length > 1) q.push(q.shift()!) } return (last = q.shift()!) } }
