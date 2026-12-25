/** What people are like, in ten numbers. Everything that reacts, decides or hesitates asks here first, so the same bang gets a different answer from everybody. */
export interface Temper {
  /** bounces off things */ energy: number; /** 0 jumps at a teaspoon, 1 wouldn't put the teaspoon down */ nerve: number; /** finds it funny when things go wrong */ mischief: number; /** every occasion is an occasion */ drama: number; /** not entirely awake */ sleep: number
  /** has to go and see */ curious: number; /** has views */ grump: number; /** was going to do that anyway */ swagger: number; /** would rather not be looked at */ shy: number; /** oh, a bee */ stray: number
}
const T = (o: Partial<Temper>): Temper => ({ energy: 0.5, nerve: 0.5, mischief: 0.3, drama: 0.3, sleep: 0.1, curious: 0.5, grump: 0.1, swagger: 0.2, shy: 0.2, stray: 0.2, ...o })
const PEOPLE: Record<string, Temper> = {
  ham: T({ curious: 0.9, energy: 0.7, nerve: 0.55, mischief: 0.45, stray: 0.4 }),
  plunk: T({ energy: 0.35, nerve: 0.7, mischief: 0.75, drama: 0.6, sleep: 0.35, stray: 0.5 }),
  iris: T({ energy: 0.4, nerve: 0.92, mischief: 0.4, drama: 0.05, curious: 0.35, grump: 0.45, swagger: 0.5 }),
  early: T({ energy: 1, nerve: 0.2, mischief: 0.5, drama: 0.9, curious: 0.8, stray: 0.9, swagger: 0.35 }),
  dreel: T({ energy: 0.1, nerve: 0.6, mischief: 0.02, drama: 0.35, sleep: 0.75, curious: 0.15, grump: 0.7 }),
  vander: T({ energy: 0.6, nerve: 0.35, mischief: 0.2, drama: 0.8, curious: 0.7, grump: 0.35 }),
  gerald: T({ energy: 0.6, nerve: 0.4, mischief: 0.6, curious: 1, stray: 0.8 }),
  fenn: T({ energy: 0.7, nerve: 0.05, drama: 0.6, mischief: 0.05, curious: 0.5, shy: 0.6 }),
  nino: T({ energy: 0.8, nerve: 0.6, drama: 1, mischief: 0.4, grump: 0.3, swagger: 0.5 }),
  oort: T({ energy: 0.3, nerve: 0.85, drama: 0.4, mischief: 0.55, curious: 1, grump: 0.5 }),
  pip: T({ energy: 1, nerve: 0.7, mischief: 0.8, drama: 0.7, curious: 0.9, swagger: 0.8 }),
  mum: T({ energy: 0.6, nerve: 0.55, drama: 0.4, curious: 0.7 }), dad: T({ energy: 0.2, nerve: 0.9, sleep: 0.4, curious: 0.3 }), nib: T({ energy: 0.9, nerve: 0.5, mischief: 0.8, curious: 1, drama: 0.6 }),
  vesper: T({ energy: 0.3, nerve: 0.8, mischief: 0.6, curious: 0.3, swagger: 0.9, grump: 0.3 }), tam: T({ energy: 0.8, nerve: 0.35, mischief: 0.5, drama: 0.5, curious: 0.7, swagger: 0.6 }),
  presto: T({ energy: 1, nerve: 0.1, drama: 0.9, shy: 0.4 }), sweeper: T({ energy: 0.7, nerve: 0.5, grump: 0.9, curious: 0.3 }), gardener: T({ energy: 0.3, nerve: 0.7, curious: 0.5 }), dough: T({ energy: 0.9, nerve: 0.3, curious: 0.9 }),
}
const ANY = T({})
export const temper = (id: string): Temper => PEOPLE[id] ?? ANY
