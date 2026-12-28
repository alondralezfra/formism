// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useProject } from '../../store/projectStore'
import { PrintPage } from './PrintPage'

const open = () => render(<PrintPage />, { wrapper: MemoryRouter })
const sheet = (name: string) => screen.getByRole('article', { name })

describe('PrintPage', () => {
  beforeEach(() => {
    useProject.setState({
      name: 'Spring Show',
      mode: 'full',
      dancers: [{ id: 'a', name: 'Ana Diaz' }],
      formations: [
        { id: 'f1', name: 'Open', count: 0, transitionCounts: 4, positions: { a: { x: 4, y: 5 } } },
        { id: 'f2', name: 'Line', count: 8, transitionCounts: 4, positions: { a: { x: 20, y: 5 } } },
      ],
      sections: [{ id: 's1', name: 'Intro', startCount: 0 }],
      parts: [{ id: 'p1', name: 'Floor', color: 'blue', sectionIds: null }],
      assignments: {},
      notes: [{ id: 'n1', text: 'arms up', anchor: { kind: 'count', count: 9 }, partId: 'p1' }],
    })
  })
  afterEach(() => vi.restoreAllMocks())

  it('shows a page per formation with its counts, dancers, parts and notes', () => {
    open()
    const second = sheet('Line')
    expect(within(second).getByText('Set 2 · Count 1 · Intro · 4 travel counts')).toBeInTheDocument()
    expect(within(second).getByRole('img', { name: 'Stage for Line' })).toHaveTextContent('AD')
    expect(within(second).getByRole('list', { name: 'Parts' })).toHaveTextContent('Floor: Ana Diaz')
    expect(within(second).getByRole('list', { name: 'Notes' })).toHaveTextContent('Set 2 · Count 2 (Floor): arms up')
    expect(within(sheet('Open')).queryByRole('list', { name: 'Notes' })).not.toBeInTheDocument()
  })

  it('adds arrows only when the box is ticked', async () => {
    open()
    const arrowHeads = () => sheet('Line').querySelectorAll('polygon')
    expect(arrowHeads()).toHaveLength(0)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show arrows from the previous formation' }))
    expect(arrowHeads()).toHaveLength(1)
    expect(sheet('Open').querySelectorAll('polygon')).toHaveLength(0)
  })

  it('can show initials instead of names, and leave the notes out', async () => {
    open()
    expect(within(sheet('Line')).getByRole('img', { name: 'Stage for Line' })).toHaveTextContent('Ana Diaz')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show dancer names' }))
    expect(sheet('Line')).not.toHaveTextContent('Ana Diaz')
    expect(within(sheet('Line')).getByRole('list', { name: 'Parts' })).toHaveTextContent('Floor: AD')
    expect(screen.getByText(/Dancers are shown by their initials/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('checkbox', { name: 'Show notes' }))
    expect(screen.queryByRole('list', { name: 'Notes' })).not.toBeInTheDocument()
  })

  it('starts with names and notes shown again on the next visit', async () => {
    const first = open()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show notes' }))
    first.unmount()
    open()
    expect(screen.getByRole('checkbox', { name: 'Show notes' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Show dancer names' })).toBeChecked()
  })

  it('opens the print dialog', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    open()
    await userEvent.click(screen.getByRole('button', { name: 'Print or save as PDF' }))
    expect(print).toHaveBeenCalledOnce()
  })

  it('names the file after the project, and puts the title back on leaving', () => {
    document.title = 'Formism'
    const view = open()
    expect(document.title).toBe('Spring Show formations')
    view.unmount()
    expect(document.title).toBe('Formism')
  })

  it('leaves out counts and parts for a Simple project', () => {
    useProject.setState({ mode: 'simple', notes: [] })
    open()
    expect(within(sheet('Open')).queryByText(/Set 1/)).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Parts' })).not.toBeInTheDocument()
  })
})
