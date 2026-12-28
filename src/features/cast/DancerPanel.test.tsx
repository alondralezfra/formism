// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { createEmptyProject } from '../../model/project'
import { useProject } from '../../store/projectStore'
import { useUi } from '../../store/uiStore'
import { DancerPanel } from './DancerPanel'

beforeEach(() => {
  useProject.setState({ ...createEmptyProject(), status: 'ready', projectId: 'test' })
  useUi.getState().reset()
})

const names = () => useProject.getState().dancers.map((d) => d.name)

describe('DancerPanel', () => {
  it('starts empty with the Add button disabled', () => {
    render(<DancerPanel />)
    expect(screen.getByText('Dancers (0)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled()
  })

  it('adds a dancer from the form and clears the input', async () => {
    const user = userEvent.setup()
    render(<DancerPanel />)
    await user.type(screen.getByPlaceholderText('Dancer name'), 'Maya Lopez{Enter}')
    expect(names()).toEqual(['Maya Lopez'])
    expect(screen.getByPlaceholderText('Dancer name')).toHaveValue('')
    expect(screen.getByText('Dancers (1)')).toBeInTheDocument()
  })

  it('ignores a whitespace-only name', async () => {
    const user = userEvent.setup()
    render(<DancerPanel />)
    await user.type(screen.getByPlaceholderText('Dancer name'), '   ')
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled()
    await user.keyboard('{Enter}')
    expect(names()).toEqual([])
  })

  it('renames a dancer inline', async () => {
    useProject.getState().addDancer('Maya')
    const user = userEvent.setup()
    render(<DancerPanel />)
    const field = screen.getByLabelText('Dancer name')
    await user.clear(field)
    await user.type(field, 'Maya L')
    expect(names()).toEqual(['Maya L'])
  })

  it('selects dancers on click, several at once, and deselects one on a second click', async () => {
    useProject.getState().addDancer('Maya')
    const id = useProject.getState().dancers[0].id
    const user = userEvent.setup()
    render(<DancerPanel />)

    await user.click(screen.getByRole('listitem'))
    expect(useUi.getState().selectedDancerIds).toEqual([id])
    await user.click(screen.getByRole('listitem'))
    expect(useUi.getState().selectedDancerIds).toEqual([])
  })

  it('keeps earlier dancers selected when another is clicked, and clicking a name to edit it does not deselect', async () => {
    useProject.getState().addDancer('Maya')
    useProject.getState().addDancer('Jordan')
    const [maya, jordan] = useProject.getState().dancers
    const user = userEvent.setup()
    render(<DancerPanel />)

    const rows = screen.getAllByRole('listitem')
    await user.click(rows[0])
    await user.click(rows[1])
    expect(useUi.getState().selectedDancerIds).toEqual([maya.id, jordan.id])
    await user.click(screen.getAllByLabelText('Dancer name')[0]) // about to type a new name
    expect(useUi.getState().selectedDancerIds).toEqual([maya.id, jordan.id])
  })

  it('with only one part, every dancer is shown in it automatically', () => {
    useProject.getState().addDancer('Maya')
    useProject.getState().addDancer('Jordan')
    render(<DancerPanel />)
    expect(screen.getByRole('button', { name: 'Part of Maya: Everyone' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Part of Jordan: Everyone' })).toBeInTheDocument()
  })

  it('labels the dot "Everyone" where no part applies, rather than "No part"', () => {
    useProject.getState().addDancer('Maya')
    useProject.getState().removePart(useProject.getState().parts[0].id)
    render(<DancerPanel />)
    expect(screen.getByRole('button', { name: 'Part of Maya: Everyone' })).toBeInTheDocument()
  })

  it('shows each dancer’s part colour at the current formation, or "No part"', () => {
    useProject.getState().addPart() // with two parts, dancers have to be put in one
    useProject.getState().addDancer('Maya')
    useProject.getState().addDancer('Jordan')
    const [maya] = useProject.getState().dancers
    const { sections, parts } = useProject.getState()
    useProject.getState().assignDancer(sections[0].id, maya.id, parts[0].id)

    render(<DancerPanel />)
    const swatch = (name: string) => screen.getByRole('button', { name }).firstElementChild as HTMLElement
    // The inline style itself, not the computed one: jsdom 31 no longer resolves var() in computed styles.
    expect(swatch('Part of Maya: Everyone').style.backgroundColor).toBe('var(--part-blue)')
    expect(swatch('Part of Jordan: No part')).toBeInTheDocument()
  })

  it('moves every selected dancer to a part from any of their circles, without changing the selection', async () => {
    useProject.getState().addPart()
    for (const name of ['Maya', 'Jordan', 'Priya']) useProject.getState().addDancer(name)
    const [maya, jordan] = useProject.getState().dancers
    const { sections, parts } = useProject.getState()
    useUi.getState().toggleDancer(maya.id)
    useUi.getState().toggleDancer(jordan.id)
    const chosen = () => useProject.getState().assignments[sections[0].id]
    const user = userEvent.setup()
    render(<DancerPanel />)

    await user.click(screen.getByRole('button', { name: 'Part of Jordan: No part' }))
    expect(screen.getByRole('dialog', { name: 'Parts for 2 selected dancers' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: parts[1].name }))
    expect(chosen()).toEqual({ [maya.id]: parts[1].id, [jordan.id]: parts[1].id })
    expect(useUi.getState().selectedDancerIds).toEqual([maya.id, jordan.id])

    await user.click(screen.getByRole('button', { name: 'No part' }))
    expect(chosen()).toEqual({})
  })

  it('says why there is no choice with one part, or none', async () => {
    useProject.getState().addDancer('Maya')
    const user = userEvent.setup()
    render(<DancerPanel />)
    await user.click(screen.getByRole('button', { name: 'Part of Maya: Everyone' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Everyone is in Everyone in Section 1.')
    expect(useUi.getState().selectedDancerIds).toEqual([])
    await user.keyboard('{Escape}')

    act(() => useProject.getState().removePart(useProject.getState().parts[0].id))
    await user.click(screen.getByRole('button', { name: 'Part of Maya: Everyone' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('No part applies in Section 1')
  })

  it('removes a dancer and clears their selection', async () => {
    useProject.getState().addDancer('Maya')
    useProject.getState().addDancer('Jordan')
    const maya = useProject.getState().dancers[0]
    useUi.getState().toggleDancer(maya.id)
    const user = userEvent.setup()
    render(<DancerPanel />)

    await user.click(screen.getByRole('button', { name: 'Remove Maya' }))
    expect(names()).toEqual(['Jordan'])
    expect(useUi.getState().selectedDancerIds).toEqual([])
  })

  it('removing another dancer keeps the current selection', async () => {
    useProject.getState().addDancer('Maya')
    useProject.getState().addDancer('Jordan')
    const [maya] = useProject.getState().dancers
    useUi.getState().toggleDancer(maya.id)
    const user = userEvent.setup()
    render(<DancerPanel />)

    await user.click(screen.getByRole('button', { name: 'Remove Jordan' }))
    expect(useUi.getState().selectedDancerIds).toEqual([maya.id])
  })

  it('colours every selected dancer from any of their circles, and only one from an unselected dancer’s', async () => {
    useProject.setState({ mode: 'simple' })
    for (const name of ['Maya', 'Jordan', 'Priya']) useProject.getState().addDancer(name)
    const [maya, jordan] = useProject.getState().dancers
    useUi.getState().toggleDancer(maya.id)
    useUi.getState().toggleDancer(jordan.id)
    const colors = () => useProject.getState().dancers.map((d) => d.color)
    const user = userEvent.setup()
    render(<DancerPanel />)

    await user.click(screen.getByRole('button', { name: 'Colour of Jordan: Blue' }))
    expect(screen.getByRole('dialog', { name: 'Colours for 2 selected dancers' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Red' }))
    expect(colors()).toEqual(['red', 'red', 'blue'])
    expect(useUi.getState().selectedDancerIds).toEqual([maya.id, jordan.id])
    await user.keyboard('{Escape}')

    await user.click(screen.getByRole('button', { name: 'Colour of Priya: Blue' }))
    await user.click(screen.getByRole('button', { name: 'Green' }))
    expect(colors()).toEqual(['red', 'red', 'green'])
  })
})
