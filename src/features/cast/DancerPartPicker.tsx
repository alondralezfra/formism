import { PartSwatch } from '../../components/PartSwatch'
import { Button } from '../../components/ui/Button'
import type { Id, Part, PartColorId, Section } from '../../model/types'
import { SwatchPicker } from './SwatchPicker'

interface Props {
  dancerName: string
  /** The circle's colour: that of the dancer's part, or null. */
  color: PartColorId | null
  /** The part the dancer is in here, or null. */
  part: Part | null
  /** The section on stage, where the choice applies. */
  section: Section
  /** The parts that apply in that section. */
  parts: Part[]
  /** How many dancers the pick will move: more than one when this dancer is part of a selection. */
  count: number
  onChange: (partId: Id | null) => void
}

/**
 * A Full project's way to colour dancers from the list: the circle beside a name opens the parts of the section on
 * stage. With several selected, the circle of any of them moves them all. With one part or none there is no choice.
 */
export function DancerPartPicker({ dancerName, color, part, section, parts, count, onChange }: Props) {
  const several = count > 1
  const state = part ? part.name : parts.length === 0 ? 'Everyone' : 'No part'
  return (
    <SwatchPicker
      label={`Part of ${dancerName}: ${state}`}
      color={color}
      title={several ? `Parts for ${count} selected dancers` : `Parts for ${dancerName}`}
      className="flex flex-col gap-1"
    >
      {parts.length < 2 ? (
        <p>
          {parts.length === 1 ? `Everyone is in ${parts[0].name} in ${section.name}.` : `No part applies in ${section.name}, so everyone dances together.`} Add
          parts on the Cast &amp; Parts tab.
        </p>
      ) : (
        <>
          <p>
            {several ? `${count} selected dancers` : dancerName} in {section.name}
          </p>
          {parts.map((p) => (
            <Button key={p.id} variant="chip" className="justify-start" aria-pressed={p.id === part?.id} onClick={() => onChange(p.id)}>
              <PartSwatch color={p.color} />
              {p.name}
            </Button>
          ))}
          <Button variant="chip" className="justify-start" aria-pressed={part === null} onClick={() => onChange(null)}>
            <PartSwatch />
            No part
          </Button>
        </>
      )}
    </SwatchPicker>
  )
}
