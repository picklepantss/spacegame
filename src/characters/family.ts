import type { Card } from './npc'

/** Mum, Dad and Nib. What they do all day is in src/home. */
export const KIN: Record<'mum' | 'dad' | 'nib', Card> = {
  mum: { id: 'mum', name: 'Mum', colour: '#d97fb0', voice: 245, wave: 'triangle', face: [0.24, 0.40] },
  dad: { id: 'dad', name: 'Dad', colour: '#7c9169', voice: 98, wave: 'triangle', face: [0.20, 0.36] },
  nib: { id: 'nib', name: 'Nib', colour: '#8f7fce', voice: 410, face: [0.20, 0.34] },
}
