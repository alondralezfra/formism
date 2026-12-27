import { create } from 'zustand'
import type { Id } from '../model/types'

// Screen state that is NOT part of the saved project: what's selected right now.
// Ids here may go stale (e.g. after a delete), so readers fall back gracefully.

/** Who chose the current formation: the person, or the song's playhead moving past it. */
type SelectionSource = 'user' | 'playhead'

interface UiState {
  /** The selected dancers, in the order they were selected (the last one is the most recent). */
  selectedDancerIds: Id[]
  currentFormationId: Id | null
  /** The stage previews a formation the person steps to; it must not do that when the playhead moved the selection. */
  selectionSource: SelectionSource
  /** Adds the dancer to the selection, or takes them out if they are already in it. */
  toggleDancer: (id: Id) => void
  /** Replaces the whole selection (a box drawn on the stage). */
  selectDancers: (ids: Id[]) => void
  clearSelection: () => void
  selectFormation: (id: Id, source?: SelectionSource) => void
  /**
   * Notes being written on the stage but not yet added, one per formation. Kept here so closing the panel, playing
   * the song or looking at another formation loses none of them.
   */
  noteDrafts: Record<Id, string>
  setNoteDraft: (formationId: Id, text: string) => void
  reset: () => void
}

export const useUi = create<UiState>()((set) => ({
  selectedDancerIds: [],
  currentFormationId: null,
  selectionSource: 'user',
  toggleDancer: (id) =>
    set((s) => ({
      selectedDancerIds: s.selectedDancerIds.includes(id) ? s.selectedDancerIds.filter((x) => x !== id) : [...s.selectedDancerIds, id],
    })),
  selectDancers: (ids) => set({ selectedDancerIds: [...new Set(ids)] }),
  clearSelection: () => set((s) => (s.selectedDancerIds.length === 0 ? s : { selectedDancerIds: [] })),
  selectFormation: (id, source = 'user') => set({ currentFormationId: id, selectionSource: source }),
  noteDrafts: {},
  setNoteDraft: (formationId, text) => set((s) => ({ noteDrafts: { ...s.noteDrafts, [formationId]: text } })),
  reset: () => set({ selectedDancerIds: [], currentFormationId: null, selectionSource: 'user', noteDrafts: {} }),
}))
