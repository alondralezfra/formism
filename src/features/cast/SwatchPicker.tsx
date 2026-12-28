import type { ReactNode } from 'react'
import { PartSwatch } from '../../components/PartSwatch'
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/Popover'
import type { PartColorId } from '../../model/types'

interface Props {
  /** The accessible name of the circle ("Colour of Maya: Blue"). */
  label: string
  color: PartColorId | null
  /** The accessible name of what opens. */
  title: string
  className?: string
  children: ReactNode
}

/**
 * The circle beside a dancer's name, as a button that opens choices for their colour. Its clicks, and the choices',
 * stay its own, so picking never changes which dancers are selected.
 */
export function SwatchPicker({ label, color, title, className, children }: Props) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-md hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
      >
        <PartSwatch color={color ?? undefined} neutral={color === null} className="size-4" />
      </PopoverTrigger>
      <PopoverContent aria-label={title} className={className} onClick={(e) => e.stopPropagation()}>
        {children}
      </PopoverContent>
    </Popover>
  )
}
