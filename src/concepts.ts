import type { Concept } from './chapters/types'
import { concepts as foundations } from './chapters/foundations.ts'
import { concepts as riemann } from './chapters/riemann.ts'
import { concepts as cohomology } from './chapters/cohomology.ts'
import { concepts as liegroup } from './chapters/liegroup.ts'
import { concepts as gauge } from './chapters/gauge.ts'
import { concepts as symplectic } from './chapters/symplectic.ts'
import { concepts as spectral } from './chapters/spectral.ts'
import { concepts as information } from './chapters/information.ts'
import { concepts as diffusion } from './chapters/diffusion.ts'

export const concepts: Concept[] = [
  ...foundations,
  ...riemann,
  ...cohomology,
  ...liegroup,
  ...gauge,
  ...symplectic,
  ...spectral,
  ...information,
  ...diffusion,
]
const byId = new Map(concepts.map((c) => [c.id, c]))
export const conceptOf = (id: string | null) => (id ? byId.get(id) : undefined)
export const conceptLink = (id: string) => '#map?c=' + id
export const sectionLink = (c: Concept) => '#ch' + c.ch + '?part=' + c.part

/** Concepts that list `id` as a direct prerequisite. */
export const unlocks = (id: string) => concepts.filter((c) => c.needs.includes(id))

/** Every direct and indirect prerequisite, ordered so that each one follows its own prerequisites. */
export function route(id: string) {
  const seen = new Set<string>()
  const out: Concept[] = []
  const visit = (key: string) => {
    if (seen.has(key)) return
    seen.add(key)
    const item = byId.get(key)
    if (!item) return
    item.needs.forEach(visit)
    out.push(item)
  }
  visit(id)
  return out.slice(0, -1)
}
/** Everything that depends on `id`, directly or not. */
export function descendants(id: string) {
  const out = new Set<string>()
  const queue = [id]
  while (queue.length)
    for (const next of unlocks(queue.pop()!))
      if (!out.has(next.id)) {
        out.add(next.id)
        queue.push(next.id)
      }
  return out
}
