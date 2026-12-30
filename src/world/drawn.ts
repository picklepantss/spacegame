/** There are three drawings of this neighbourhood on one ground plan: 'town', with everything in it; 'roomy', with most of it taken away; and 'aboard', which starts from
 * roomy and remembers that these people build ships. The doors, the benches and the people are in the same places in all of them. Which one goes up is settled before
 * anybody's home, so changing it means going out and coming in again */
export type Drawing = 'town' | 'roomy' | 'aboard'
export const DRAWINGS: Drawing[] = ['town', 'roomy', 'aboard']
/** the paint box each was drawn for, and what it's called on the pause menu */
export const MEANT: Record<Drawing, { look: string; n: string }> = { aboard: { look: 'aboard', n: 'Starship' }, roomy: { look: 'both', n: 'Painted' }, town: { look: 'lamplit', n: 'Cartoon' } }
/** a lane somebody went and picked from the menu is kept for them; one they were only given isn't */
const asked = (): string | null => { const q = new URLSearchParams(location.search).get('street') ?? new URLSearchParams(location.hash.slice(1)).get('street'); if (q) return q; try { const s = JSON.parse(localStorage.getItem('perigee') ?? '{}'); return s.picked ? s.street ?? null : null } catch { return null } }
export const drawn = { id: DRAWINGS.find(d => d === asked()) ?? 'town' }
/** go out, and come in again next door. It's in the address as well, because some places won't let you keep anything */
export const move = (id: Drawing) => { const u = new URL(location.href), q = new URLSearchParams(u.hash.slice(1)); u.searchParams.delete('street'); q.set('street', id); u.hash = q.toString(); history.replaceState(null, '', u); location.reload() }
export const maps = (id: Drawing): [string, string] => (id === 'town' ? ['ground.png', 'height.png'] : [id + '_ground.png', id + '_height.png'])
