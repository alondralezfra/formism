import type { StateCreator } from 'zustand'
import { moveFormation, moveGroup, normalizeCounts, swapPositions } from '../../model/formations'
import { notesWithoutFormation } from '../../model/notes'
import { newId } from '../../model/project'
import { COUNTS_PER_SET } from '../../model/tempo'
import { placeFormationAt } from '../../model/tapSnap'
import type { Formation } from '../../model/types'
import type { FormationSlice, ProjectStore } from '../storeTypes'

export const createFormationSlice: StateCreator<ProjectStore, [], [], FormationSlice> = (
  set,
  get,
) => ({
  formations: [],

  addFormation: (afterId) => {
    const s = get()
    // New formations start as a copy of the one before, since the next
    // formation is usually a small change from the last. It lands one set later.
    const after = s.formations.find((f) => f.id === afterId) ?? s.formations[s.formations.length - 1]
    const formation: Formation = {
      id: newId(),
      name: `Formation ${s.formations.length + 1}`,
      count: (after?.count ?? 0) + COUNTS_PER_SET,
      transitionCounts: after?.transitionCounts ?? 4,
      positions: { ...(after?.positions ?? {}) },
    }
    set({ formations: normalizeCounts([...s.formations, formation]) })
    return formation.id
  },

  removeFormation: (id) =>
    set((s) =>
      s.formations.length <= 1 // always keep at least one
        ? s
        : // Its notes go with it, in the same update, so one undo brings both back.
          { formations: s.formations.filter((f) => f.id !== id), notes: notesWithoutFormation(s.notes, id) },
    ),

  renameFormation: (id, name) =>
    set((s) => ({
      formations: s.formations.map((f) => (f.id === id ? { ...f, name } : f)),
    })),

  reorderFormation: (id, toIndex) =>
    set((s) => {
      const formations = moveFormation(s.formations, id, toIndex)
      return formations === s.formations ? s : { formations }
    }),

  setFormationCount: (id, count) =>
    set((s) => ({
      formations: normalizeCounts(
        s.formations.map((f) => (f.id === id ? { ...f, count } : f)),
      ),
    })),

  placeFormation: (id, count) => set((s) => ({ formations: placeFormationAt(s.formations, id, count) })),

  setFormationTransition: (id, counts) =>
    set((s) => ({
      formations: s.formations.map((f) =>
        f.id === id ? { ...f, transitionCounts: Math.max(0, Math.round(counts)) } : f,
      ),
    })),

  moveDancers: (formationId, dancerIds, delta) =>
    set((s) => ({
      formations: s.formations.map((f) => {
        if (f.id !== formationId) return f
        const positions = moveGroup(f.positions, dancerIds, delta, s.stage.width, s.stage.depth)
        return positions === f.positions ? f : { ...f, positions }
      }),
    })),

  swapDancers: (formationId, a, b) =>
    set((s) => ({
      formations: s.formations.map((f) => {
        if (f.id !== formationId) return f
        const positions = swapPositions(f.positions, a, b)
        return positions === f.positions ? f : { ...f, positions }
      }),
    })),
})
