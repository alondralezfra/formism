import { useProject } from '../../store/projectStore'
import { AssignmentGrid } from './AssignmentGrid'
import { DancerPanel } from './DancerPanel'
import { PartsEditor } from './PartsEditor'
import { SectionsEditor } from './SectionsEditor'
import { UpgradeToFull } from './UpgradeToFull'

export function CastPage() {
  const mode = useProject((s) => s.mode)
  // A Simple project has no parts or sections: the Cast tab is just the dancer list, where each dancer's colour is picked.
  if (mode === 'simple') {
    return (
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col">
        <UpgradeToFull />
        <div className="min-h-0 flex-1">
          <DancerPanel />
        </div>
      </div>
    )
  }
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {/* grid-cols-1 (minmax(0, 1fr)) stops a wide child, like the assignment grid, from stretching the whole column */}
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 p-4">
        <PartsEditor />
        <SectionsEditor />
        <AssignmentGrid />
      </div>
    </div>
  )
}
