// Notes a director attaches to a project ("arms up on 5-6"), kept as saved data. Pure: no React, no storage.
// Each note is about one thing (the whole dance, a section, one whole count, or a formation) and optionally one part.
// The rules for what a note may be about, how notes are grouped, and what happens when a section or part
// they name is removed live here so every screen, import and test agrees (decisions/0028).

import { sectionIndexAt } from './parts'
import { formatCount } from './tempo'
import type { Formation, Id, Note, NoteAnchor, Project, Section } from './types'

/** Notes longer than this are cut: a note is a few lines, not a document. */
export const MAX_NOTE_LENGTH = 5000
/** The furthest count a note can be anchored to (a dance is a few hundred counts at most). */
export const MAX_NOTE_COUNT = 100_000

export const DANCE_ANCHOR: NoteAnchor = { kind: 'dance' }

/** True if the anchor can be saved: a section or formation must exist, a count must be a whole count in range. */
export function isValidAnchor(anchor: unknown, sections: Pick<Section, 'id'>[], formations: Pick<Formation, 'id'>[]): anchor is NoteAnchor {
  if (typeof anchor !== 'object' || anchor === null) return false
  const a = anchor as Record<string, unknown>
  if (a.kind === 'dance') return Object.keys(a).length === 1
  if (a.kind === 'section') return typeof a.sectionId === 'string' && sections.some((s) => s.id === a.sectionId)
  if (a.kind === 'count') return typeof a.count === 'number' && Number.isInteger(a.count) && a.count >= 0 && a.count <= MAX_NOTE_COUNT
  if (a.kind === 'formation') return typeof a.formationId === 'string' && formations.some((f) => f.id === a.formationId)
  return false
}

/** The count a note is pinned to (its own, or its formation's), or null if it is about a section or the whole dance. */
export function anchorCount(anchor: NoteAnchor, formations: Formation[]): number | null {
  if (anchor.kind === 'count') return anchor.count
  if (anchor.kind === 'formation') return formations.find((f) => f.id === anchor.formationId)?.count ?? null
  return null
}

/** The section a note belongs to for display: its own, or the one its count falls in. Null for the whole dance. */
export function anchorSection(anchor: NoteAnchor, sections: Section[], formations: Formation[]): Section | null {
  if (anchor.kind === 'section') return sections.find((s) => s.id === anchor.sectionId) ?? null
  const count = anchorCount(anchor, formations)
  return count === null ? null : (sections[sectionIndexAt(sections, count)] ?? null)
}

/** What a note is about, in words: "Whole dance", a section's or formation's name, or "Set 2 · Count 3". */
export function anchorLabel(anchor: NoteAnchor, sections: Section[], formations: Formation[]): string {
  if (anchor.kind === 'count') return formatCount(anchor.count)
  if (anchor.kind === 'section') return anchorSection(anchor, sections, formations)?.name ?? 'Whole dance'
  if (anchor.kind === 'formation') return formations.find((f) => f.id === anchor.formationId)?.name ?? 'Whole dance'
  return 'Whole dance'
}

export interface NoteDraft {
  text: string
  anchor?: NoteAnchor
  partId?: Id | null
}

/** A new note, or null if there is no text. The text is trimmed and cut to `MAX_NOTE_LENGTH`. */
export function createNote(id: Id, draft: NoteDraft): Note | null {
  const text = draft.text.trim().slice(0, MAX_NOTE_LENGTH)
  if (text === '') return null
  return { id, text, anchor: draft.anchor ?? DANCE_ANCHOR, partId: draft.partId ?? null }
}

export interface NoteGroup {
  /** The section the notes are about (or that their counts fall in), or null for notes about the whole dance. */
  section: Section | null
  items: Note[]
}

/**
 * The notes organised by section: whole-dance notes first, then each section in song order. Inside a group the
 * notes about the section itself come first, then the ones at counts or formations, earliest count first; ties keep the order added.
 */
export function groupNotes(notes: Note[], sections: Section[], formations: Formation[]): NoteGroup[] {
  const order = (n: Note) => anchorCount(n.anchor, formations) ?? -1
  const sorted = (items: Note[]) => items.map((n, i) => ({ n, i })).sort((a, b) => order(a.n) - order(b.n) || a.i - b.i).map((x) => x.n)
  const groups: NoteGroup[] = []
  const sectionOf = (n: Note) => anchorSection(n.anchor, sections, formations)
  const whole = notes.filter((n) => sectionOf(n) === null)
  if (whole.length) groups.push({ section: null, items: sorted(whole) })
  for (const section of sections) {
    const items = notes.filter((n) => sectionOf(n)?.id === section.id)
    if (items.length) groups.push({ section, items: sorted(items) })
  }
  return groups
}

export interface NotesAtCount {
  /** The section the count is in. */
  section: Section | null
  /** Notes about the whole dance (always relevant), in the order added. */
  whole: Note[]
  /** Notes about this section or about a count in it: the section's own first, then counts earliest first. */
  inSection: Note[]
  /** Notes about the given formation, in the order added. */
  inFormation: Note[]
  /** The latest count, at or before this one, that has a note (so its note(s) stay up until the next one), or null. */
  activeCount: number | null
}

/**
 * What to show beside the stage when the playhead is at `count` (a whole count) on the formation `formationId`: that
 * formation's notes, the whole-dance notes, the other notes in the
 * section the count is in, and which count's notes are "now". A note at a count stays "now" until a later count has a note,
 * so it can be read while dancing. Counts before a section's first note have none "now".
 */
export function notesAtCount(notes: Note[], sections: Section[], count: number, formationId: Id): NotesAtCount {
  const inFormation = notes.filter((n) => n.anchor.kind === 'formation' && n.anchor.formationId === formationId)
  // Other formations' notes are read on their own formation, so they are left out here.
  const groups = groupNotes(notes.filter((n) => n.anchor.kind !== 'formation'), sections, [])
  const section = sections[sectionIndexAt(sections, count)] ?? null
  const whole = groups.find((g) => g.section === null)?.items ?? []
  const inSection = (section && groups.find((g) => g.section?.id === section.id)?.items) || []
  let activeCount: number | null = null
  for (const n of inSection) {
    if (n.anchor.kind === 'count' && n.anchor.count <= count) activeCount = n.anchor.count
  }
  return { section, whole, inSection, inFormation, activeCount }
}

/** The notes with a removed section forgotten: notes about it stay, as whole-dance notes. (A note at a count needs no change: the count falls in the section that stretched over it.) */
export const notesWithoutSection = (notes: Note[], sectionId: Id): Note[] =>
  notes.map((n) => (n.anchor.kind === 'section' && n.anchor.sectionId === sectionId ? { ...n, anchor: DANCE_ANCHOR } : n))

/** A removed formation takes its notes with it (decided with the owner, decisions/0045). */
export const notesWithoutFormation = (notes: Note[], formationId: Id): Note[] =>
  notes.filter((n) => n.anchor.kind !== 'formation' || n.anchor.formationId !== formationId)

/** The notes with a removed part forgotten: they stay, about any part. */
export const notesWithoutPart = (notes: Note[], partId: Id): Note[] => notes.map((n) => (n.partId === partId ? { ...n, partId: null } : n))

/** What is wrong with a project's notes, worded for a log, or null if they are fine (used when reading a backup file). */
export function problemWithNotes(project: Pick<Project, 'notes' | 'sections' | 'parts' | 'formations'>): string | null {
  const { notes } = project
  if (!Array.isArray(notes)) return 'the notes are missing'
  const partIds = new Set(project.parts.map((p) => p.id))
  const seen = new Set<string>()
  for (const raw of notes as unknown[]) {
    const n = raw as Partial<Note> | null
    if (typeof n !== 'object' || n === null) return 'a note is not an object'
    if (typeof n.id !== 'string' || n.id === '' || seen.has(n.id)) return 'a note has no id or a repeated one'
    seen.add(n.id)
    if (typeof n.text !== 'string' || n.text.length > MAX_NOTE_LENGTH) return 'a note has no text or too much'
    if (!isValidAnchor(n.anchor, project.sections, project.formations)) return 'a note is about something that does not exist'
    if (n.partId !== null && (typeof n.partId !== 'string' || !partIds.has(n.partId))) return 'a note names a part that does not exist'
  }
  return null
}
