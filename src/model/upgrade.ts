import { PART_COLOR_IDS, PART_COLOR_NAMES } from './parts'
import { newId } from './project'
import type { Assignments, Dancer, Id, Part, Project } from './types'

type Upgradable = Pick<Project, 'dancers' | 'parts' | 'sections'>

/**
 * What a Simple project becomes when it is upgraded to Full (decisions/0042): the parts, assignments and dancers,
 * with `mode` set to 'full'. Everything else (formations with their counts, sections, notes, links) is already
 * what a Full project needs and is left alone.
 *
 * Each colour that some dancer uses becomes a part named after it, and those dancers go in it in every section,
 * so the stage looks the same just after the upgrade. A dancer with no colour is left without a part (the Overview
 * and the assignment grid will flag them). With no coloured dancer the existing parts are kept. A dancer's own
 * colour is dropped: a Full project takes colours from parts only.
 *
 * `makeId` is a parameter so the result can be checked exactly.
 */
export function upgradeToFull(
  project: Upgradable,
  makeId: () => Id = newId,
): Pick<Project, 'mode' | 'dancers' | 'parts' | 'assignments'> {
  const used = PART_COLOR_IDS.filter((c) => project.dancers.some((d) => d.color === c))
  const dancers: Dancer[] = project.dancers.map(({ color: _own, ...rest }) => rest)
  if (used.length === 0) return { mode: 'full', dancers, parts: project.parts, assignments: {} }

  const parts: Part[] = used.map((color) => ({ id: makeId(), name: PART_COLOR_NAMES[color], color, sectionIds: null }))
  const partOf = new Map(used.map((c, i) => [c, parts[i].id]))
  const inParts: Record<Id, Id> = Object.fromEntries(
    project.dancers.flatMap((d) => (d.color ? [[d.id, partOf.get(d.color)!] as const] : [])),
  )
  const assignments: Assignments = Object.fromEntries(project.sections.map((s) => [s.id, { ...inParts }]))
  return { mode: 'full', dancers, parts, assignments }
}
