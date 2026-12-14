import type { StateCreator } from 'zustand'
import { createEmptyProject } from '../../model/project'
import { upgradeToFull } from '../../model/upgrade'
import type { ProjectSlice, ProjectStore } from '../storeTypes'

const empty = createEmptyProject()

export const createProjectSlice: StateCreator<ProjectStore, [], [], ProjectSlice> = (
  set,
  get,
) => ({
  name: empty.name,
  mode: empty.mode,
  stage: empty.stage,
  tempo: empty.tempo,
  song: empty.song,

  setProjectName: (name) => set({ name }),
  setStage: (stage) => set({ stage }),
  setTempo: (tempo) => set({ tempo }),
  setSong: (song, tempo) => set(tempo ? { song, tempo } : { song }),
  upgradeToFull: () => {
    if (get().mode === 'simple') set(upgradeToFull(get()))
  },
})
