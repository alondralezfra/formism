import { create } from 'zustand'
import type { TravelDirection } from '../model/travel'
import { loadDevicePreferences, saveDevicePreferences } from '../persistence/devicePreferences'

// Which panels are open. Per device and remembered, but not part of any project
// (see persistence/devicePreferences.ts), so it lives apart from projectStore.

interface LayoutState {
  sidebarOpen: boolean
  notesOpen: boolean
  formationBarOpen: boolean
  /** Arrows on the stage for the selected dancers' moves, and which move they show. */
  pathsShown: boolean
  pathsDirection: TravelDirection
  /** The person has seen an arrow for a selected dancer, so the "select dancers" hint can stop. */
  pathsHintLearned: boolean
  setSidebarOpen: (open: boolean) => void
  setNotesOpen: (open: boolean) => void
  setFormationBarOpen: (open: boolean) => void
  setPathsShown: (shown: boolean) => void
  setPathsDirection: (direction: TravelDirection) => void
  learnPathsHint: () => void
}

export const useLayout = create<LayoutState>()((set, get) => {
  const remember = () => {
    const { sidebarOpen, notesOpen, formationBarOpen } = get()
    saveDevicePreferences({ sidebarOpen, notesOpen, formationBarOpen })
  }
  return {
    sidebarOpen: loadDevicePreferences().sidebarOpen,
    notesOpen: loadDevicePreferences().notesOpen,
    formationBarOpen: loadDevicePreferences().formationBarOpen,
    pathsShown: loadDevicePreferences().pathsShown,
    pathsDirection: loadDevicePreferences().pathsDirection,
    pathsHintLearned: loadDevicePreferences().pathsHintLearned,
    setSidebarOpen: (open) => {
      set({ sidebarOpen: open })
      remember()
    },
    setNotesOpen: (open) => {
      set({ notesOpen: open })
      remember()
    },
    setFormationBarOpen: (open) => {
      set({ formationBarOpen: open })
      remember()
    },
    setPathsShown: (pathsShown) => {
      set({ pathsShown })
      saveDevicePreferences({ pathsShown })
    },
    setPathsDirection: (pathsDirection) => {
      set({ pathsDirection })
      saveDevicePreferences({ pathsDirection })
    },
    learnPathsHint: () => {
      set({ pathsHintLearned: true })
      saveDevicePreferences({ pathsHintLearned: true })
    },
  }
})
