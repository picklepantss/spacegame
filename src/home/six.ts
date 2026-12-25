/**
 * Number six used to stand on the main street, and every spot in it was written down from there: by the jar, top of the stairs, his side of
 * the sofa. The whole house has since moved round the corner into the lane. These carry the old numbers across.
 */
import * as THREE from 'three'
import type { Town } from '../world/town'

/** how far it went */
export const moved = new THREE.Vector3(), WAS = new THREE.Vector3(-8.75, 0.18, 1.45)
export function settle(T: Town) { moved.copy(T.at('door6')).sub(WAS); if (moved.length() < 0.05) moved.set(0, 0, 0); moved.y = 0 }
/** a spot in the house */
export const six = (x = 0, y = 0, z = 0) => new THREE.Vector3(x + moved.x, y, z + moved.z)
/** and back again, for asking which room somebody's in */
export const un = (p: THREE.Vector3) => ({ x: p.x - moved.x, y: p.y, z: p.z - moved.z })
