import type { LabId } from '../course'

export type Passage = { title: string; body: string; math?: string; example?: string; lab?: LabId }
export type Lesson = { lead: string; parts: Passage[]; references: [string, string][] }
/** Heading, formula, intuition, computation and verified result shown beside a Python example. */
export type CodeNote = [string, string, string, string, string]
/** One node of the knowledge map. `needs` lists direct prerequisites, never transitive ones. */
export type Concept = {
  id: string
  name: string
  en: string
  ch: number
  part: number
  gist: string
  math?: string
  needs: string[]
}
