import { PartSwatch } from '../../components/PartSwatch'
import { Button } from '../../components/ui/Button'
import { PART_COLOR_IDS, PART_COLOR_NAMES } from '../../model/parts'
import type { PartColorId } from '../../model/types'
import { SwatchPicker } from './SwatchPicker'

interface Props {
  dancerName: string
  color: PartColorId | null
  /** How many dancers the pick will colour: more than one when this dancer is part of a selection. */
  count: number
  onChange: (color: PartColorId) => void
}

/**
 * A Simple project's way to colour dancers: press the circle beside a name and pick one of the eight colours.
 * With several selected, the circle of any of them colours them all.
 */
export function DancerColorPicker({ dancerName, color, count, onChange }: Props) {
  const several = count > 1
  return (
    <SwatchPicker
      label={`Colour of ${dancerName}: ${color ? PART_COLOR_NAMES[color] : 'none'}`}
      color={color}
      title={several ? `Colours for ${count} selected dancers` : `Colours for ${dancerName}`}
      className="flex w-auto flex-wrap gap-1"
    >
      {several && <p className="w-0 min-w-full">Colour {count} selected dancers</p>}
      {PART_COLOR_IDS.map((id) => (
        <Button key={id} variant="chip" size="icon" aria-label={PART_COLOR_NAMES[id]} aria-pressed={id === color} onClick={() => onChange(id)}>
          <PartSwatch color={id} className="size-5" />
        </Button>
      ))}
    </SwatchPicker>
  )
}
