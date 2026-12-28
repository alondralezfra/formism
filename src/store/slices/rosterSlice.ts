import type { StateCreator } from 'zustand'
import { defaultSpot } from '../../model/formations'
import { PART_COLOR_IDS } from '../../model/parts'
import { newId } from '../../model/project'
import type { Dancer } from '../../model/types'
import type { ProjectStore, RosterSlice } from '../storeTypes'

export const createRosterSlice: StateCreator<ProjectStore, [], [], RosterSlice> = (
  set,
) => ({
  dancers: [],

  addDancer: (name) =>
    set((s) => {
      const dancer: Dancer = { id: newId(), name: name.trim() || 'New dancer' }
      // A Simple project has no parts to colour a dancer, so each one starts with a colour of their own to change.
      if (s.mode === 'simple') dancer.color = PART_COLOR_IDS[0]
      const spot = defaultSpot(s.dancers.length, s.stage.width, s.stage.depth)
      return {
        dancers: [...s.dancers, dancer],
        // A new dancer gets a spot in every existing formation.
        formations: s.formations.map((f) => ({
          ...f,
          positions: { ...f.positions, [dancer.id]: spot },
        })),
      }
    }),

  renameDancer: (id, name) =>
    set((s) => ({
      dancers: s.dancers.map((d) => (d.id === id ? { ...d, name } : d)),
    })),

  setDancerColors: (ids, color) =>
    set((s) => ({ dancers: s.dancers.map((d) => (ids.includes(d.id) ? { ...d, color } : d)) })),

  removeDancer: (id) =>
    set((s) => ({
      dancers: s.dancers.filter((d) => d.id !== id),
      formations: s.formations.map((f) => {
        const { [id]: _removed, ...rest } = f.positions
        return { ...f, positions: rest }
      }),
      // ...and from every section's part assignments.
      assignments: Object.fromEntries(
        Object.entries(s.assignments).map(([sectionId, byDancer]) => {
          const { [id]: _gone, ...rest } = byDancer
          return [sectionId, rest]
        }),
      ),
    })),
})
