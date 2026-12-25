/** There are two drawings of this neighbourhood on one ground plan: 'town', with everything in it, and 'roomy', with most of it taken away. The doors, the
 * benches and the people are in the same places in both. Which one goes up is settled before anybody's home, so changing it means going out and coming in again */
export type Drawing = 'town' | 'roomy'
const asked = (): string | null => { const q = new URLSearchParams(location.search).get('street') ?? new URLSearchParams(location.hash.slice(1)).get('street'); if (q) return q; try { return JSON.parse(localStorage.getItem('perigee') ?? '{}').street ?? null } catch { return null } }
export const drawn = { id: (asked() === 'roomy' ? 'roomy' : 'town') as Drawing }
export const maps = (id: Drawing): [string, string] => (id === 'town' ? ['ground.png', 'height.png'] : [id + '_ground.png', id + '_height.png'])
