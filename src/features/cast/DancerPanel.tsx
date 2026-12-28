import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { IconButton } from '../../components/ui/IconButton'
import { Input } from '../../components/ui/Input'
import { cn } from '../../lib/cn'
import { availableParts, dancerColorAt, partIdAt, sectionIndexAt } from '../../model/parts'
import { useCurrentFormation, useProject } from '../../store/projectStore'
import { useUi } from '../../store/uiStore'
import { DancerColorPicker } from './DancerColorPicker'
import { DancerPartPicker } from './DancerPartPicker'

export function DancerPanel() {
  const mode = useProject((s) => s.mode)
  const setDancerColors = useProject((s) => s.setDancerColors)
  const dancers = useProject((s) => s.dancers)
  const parts = useProject((s) => s.parts)
  const sections = useProject((s) => s.sections)
  const assignments = useProject((s) => s.assignments)
  const formation = useCurrentFormation()
  const assignDancers = useProject((s) => s.assignDancers)
  const section = sections[sectionIndexAt(sections, formation.count)]
  const addDancer = useProject((s) => s.addDancer)
  const renameDancer = useProject((s) => s.renameDancer)
  const removeDancer = useProject((s) => s.removeDancer)
  const selectedDancerIds = useUi((s) => s.selectedDancerIds)
  const toggleDancer = useUi((s) => s.toggleDancer)
  const [newName, setNewName] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    addDancer(newName)
    setNewName('')
  }

  return (
    <div className="flex h-full flex-col">
      <h2 className="px-4 pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Dancers ({dancers.length})
      </h2>

      <form onSubmit={submit} className="flex gap-2 p-4">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Dancer name"
          className="min-w-0 flex-1"
        />
        <Button type="submit" variant="primary" disabled={!newName.trim()}>
          Add
        </Button>
      </form>

      <ul className="scrollbar-none flex-1 overflow-y-auto px-2 pb-4">
        {dancers.map((d) => {
          const selected = selectedDancerIds.includes(d.id)
          // The dot shows the dancer's part at the formation being edited.
          const part = parts.find((p) => p.id === partIdAt(sections, parts, assignments, d.id, formation.count))
          // A selected dancer's circle changes the whole selection; anyone else's, only theirs.
          const targets = selected ? selectedDancerIds : [d.id]
          const color = dancerColorAt({ mode, sections, parts, assignments }, d, formation.count)
          return (
            <li
              key={d.id}
              onClick={() => toggleDancer(d.id)}
              className={cn(
                'mb-1 flex items-center gap-2 rounded-md px-2 py-1.5',
                selected ? 'bg-selected-soft' : 'hover:bg-surface-hover',
              )}
            >
              {mode === 'simple' ? (
                <DancerColorPicker dancerName={d.name} color={color} count={targets.length} onChange={(c) => setDancerColors(targets, c)} />
              ) : (
                <DancerPartPicker
                  dancerName={d.name}
                  color={color}
                  part={part ?? null}
                  section={section}
                  parts={availableParts(parts, section.id)}
                  count={targets.length}
                  onChange={(partId) => assignDancers(section.id, targets, partId)}
                />
              )}
              <Input
                variant="inline"
                value={d.name}
                onChange={(e) => renameDancer(d.id, e.target.value)}
                onClick={(e) => {
                  e.stopPropagation()
                  if (!selected) toggleDancer(d.id)
                }}
                className="min-w-0 flex-1"
                aria-label="Dancer name"
              />
              <IconButton
                variant="danger-ghost"
                icon="close"
                label={`Remove ${d.name}`}
                title="Remove dancer"
                onClick={(e) => {
                  e.stopPropagation()
                  removeDancer(d.id)
                  if (selected) toggleDancer(d.id)
                }}
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
