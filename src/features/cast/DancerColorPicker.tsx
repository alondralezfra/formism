import { PartSwatch } from '../../components/PartSwatch'
import { Button } from '../../components/ui/Button'
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/Popover'
import { PART_COLOR_IDS, PART_COLOR_NAMES } from '../../model/parts'
import type { PartColorId } from '../../model/types'

interface Props {
  dancerName: string
  color: PartColorId | null
  onChange: (color: PartColorId) => void
}

/** A Simple project's way to colour a dancer: press the circle beside their name and pick one of the eight colours. */
export function DancerColorPicker({ dancerName, color, onChange }: Props) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Colour of ${dancerName}: ${color ? PART_COLOR_NAMES[color] : 'none'}`}
        onClick={(e) => e.stopPropagation()}
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-md hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
      >
        <PartSwatch color={color ?? undefined} neutral={color === null} className="size-4" />
      </PopoverTrigger>
      <PopoverContent aria-label={`Colours for ${dancerName}`} className="flex w-auto flex-wrap gap-1" onClick={(e) => e.stopPropagation()}>
        {PART_COLOR_IDS.map((id) => (
          <Button
            key={id}
            variant="chip"
            size="icon"
            aria-label={PART_COLOR_NAMES[id]}
            aria-pressed={id === color}
            onClick={() => onChange(id)}
          >
            <PartSwatch color={id} className="size-5" />
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
