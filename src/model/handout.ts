// What goes on each page of the printed formations: one page per formation, in order. Pure: the print screen
// only draws what this returns (decisions/0044).
//
// Every note is printed exactly once, on the page for the stretch of the song it belongs to: from a formation's
// count until the next formation's. The first page also takes whatever comes before it, the last whatever comes after.

import { formationIndexAt } from './formations'
import { distinctInitials, initials } from './initials'
import { anchorLabel, groupNotes } from './notes'
import { availableParts, dancerColorAt, isUncovered, partIdAt, sectionIndexAt } from './parts'
import { formatCount } from './tempo'
import { travelLegs, type TravelLeg } from './travel'
import type { Dancer, Id, Note, PartColorId, Project } from './types'

export interface HandoutDot {
  id: Id
  /** Written beside the dot, or null when the sheet shows no names. */
  name: string | null
  /** Written inside the dot: initials, and without names no two dancers' alike. */
  label: string
  /** Feet from the left and from upstage. */
  x: number
  y: number
  /** The colour the Stage tab would draw, or null for the neutral grey. */
  color: PartColorId | null
}

/** Who is in one part at this formation: the key that still works when printed in black and white. */
export interface HandoutGroup {
  name: string
  color: PartColorId | null
  dancers: string[]
}

export interface HandoutNote {
  id: Id
  /** "Whole dance", "This formation", a section's name, or "Set 2 · Count 3". */
  about: string
  /** The part the note is also about, or null. */
  part: string | null
  text: string
}

export interface HandoutPage {
  id: Id
  name: string
  number: number
  total: number
  /** When it lands, its section and the counts taken to get there. All null in a Simple project, which has no counts. */
  timing: { when: string; section: string; travelCounts: number | null } | null
  dots: HandoutDot[]
  /** Moves from the previous formation, for every dancer; empty unless asked for. */
  legs: TravelLeg[]
  key: HandoutGroup[]
  notes: HandoutNote[]
}

function pageOfNote(project: Project, note: Note): number {
  const { anchor } = note
  const pageIndexAt = (count: number) => formationIndexAt(project.formations, count)
  if (anchor.kind === 'formation') return project.formations.findIndex((f) => f.id === anchor.formationId)
  if (anchor.kind === 'count') return pageIndexAt(anchor.count)
  if (anchor.kind === 'section') {
    const section = project.sections.find((s) => s.id === anchor.sectionId)
    return section ? pageIndexAt(section.startCount) : 0
  }
  return 0
}

function keyAt(project: Project, count: number, called: (dancer: Dancer) => string): HandoutGroup[] {
  // A Simple project's colours are each dancer's own and mean nothing to list.
  if (project.mode === 'simple') return []
  const section = project.sections[sectionIndexAt(project.sections, count)]
  const partIdOf = (dancerId: Id) => partIdAt(project.sections, project.parts, project.assignments, dancerId, count)
  const groups: HandoutGroup[] = availableParts(project.parts, section.id).map((part) => ({
    name: part.name,
    color: part.color,
    dancers: project.dancers.filter((d) => partIdOf(d.id) === part.id).map(called),
  }))
  const without = project.dancers.filter((d) => !partIdOf(d.id)).map(called)
  groups.push({ name: isUncovered(project.parts, section.id) ? 'Everyone' : 'No part', color: null, dancers: without })
  return groups.filter((g) => g.dancers.length > 0)
}

export interface HandoutOptions {
  arrows: boolean
  /** Off: no dancer's name appears, only initials, on the dots and in the parts key. */
  names: boolean
  /** Off: every note is left out, for a director who keeps them to themselves. */
  notes: boolean
}

export function handoutPages(project: Project, options: HandoutOptions): HandoutPage[] {
  const { formations, dancers, sections, parts, mode } = project
  const notes = options.notes ? groupNotes(project.notes, sections, formations).flatMap((g) => g.items) : []
  // Worked out for the whole cast, so a dancer is called the same on every sheet.
  const short = options.names ? dancers.map((d) => initials(d.name)) : distinctInitials(dancers.map((d) => d.name))
  const labels = new Map(dancers.map((d, i) => [d.id, short[i]]))
  const called = (dancer: Dancer) => (options.names ? dancer.name : labels.get(dancer.id)!)
  const partName = (id: Id | null) => parts.find((p) => p.id === id)?.name ?? null

  return formations.map((formation, index) => ({
    id: formation.id,
    name: formation.name,
    number: index + 1,
    total: formations.length,
    timing:
      mode === 'simple'
        ? null
        : {
            when: formatCount(formation.count),
            section: sections[sectionIndexAt(sections, formation.count)].name,
            travelCounts: index === 0 ? null : formation.transitionCounts,
          },
    dots: dancers.flatMap((dancer) => {
      const at = formation.positions[dancer.id]
      return at ? [{ id: dancer.id, name: options.names ? dancer.name : null, label: labels.get(dancer.id)!, x: at.x, y: at.y, color: dancerColorAt(project, dancer, formation.count) }] : []
    }),
    legs: options.arrows ? travelLegs(formations, formation.id, 'into', dancers.map((d) => d.id)) : [],
    key: keyAt(project, formation.count, called),
    notes: notes
      .filter((note) => pageOfNote(project, note) === index)
      .map((note) => ({ id: note.id, about: note.anchor.kind === 'formation' ? 'This formation' : anchorLabel(note.anchor, sections, formations), part: partName(note.partId), text: note.text })),
  }))
}
