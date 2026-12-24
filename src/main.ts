import './ui/style.css'
import { Game } from './game'

const g = new Game(); (window as any).game = g
g.boot().catch(e => { console.error(e); g.ui.fail(/webgl/i.test(String(e)) ? 'This browser couldn\u2019t start 3D graphics. Try turning on hardware acceleration, or a different browser.' : 'The street failed to load. Refreshing usually sorts it out.') })
