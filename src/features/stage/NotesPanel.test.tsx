// @vitest-environment jsdom
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { createEmptyProject } from '../../model/project'
import { useProject } from '../../store/projectStore'
import { useUi } from '../../store/uiStore'
import { playheadClock, useTransport } from '../../store/transport'
import { NotesPanel } from './NotesPanel'

const s = () => useProject.getState()

beforeEach(() => {
  useProject.setState({ ...createEmptyProject(), status: 'ready', projectId: 'test' })
  useUi.getState().reset()
  useTransport.setState({ playing: false })
  playheadClock.set(0)
})

const renderPanel = () => render(<NotesPanel />, { wrapper: MemoryRouter })

describe('the notes panel on the stage', () => {
  it('says there are no notes yet, and links to where they are written', () => {
    renderPanel()
    expect(screen.getByText('No notes yet.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'All notes on the Resources tab' })).toHaveAttribute('href', '/resources')
  })

  it('shows the whole-dance notes, and says when the current section has none', () => {
    s().addNote({ text: 'Smile!' })
    renderPanel()
    expect(screen.getByText('No notes for this section.')).toBeInTheDocument()
    const whole = screen.getByRole('heading', { name: 'Whole dance' }).parentElement!
    expect(within(whole).getByDisplayValue('Smile!')).toBeInTheDocument()
  })

  it('shows the current section’s notes with the count, and the part as a tag', () => {
    const part = s().addPart()!
    s().addNote({ text: 'Arms up on 5-6', anchor: { kind: 'count', count: 4 }, partId: part })
    s().addNote({ text: 'Face the back', anchor: { kind: 'section', sectionId: s().sections[0].id } })
    renderPanel()
    expect(screen.getByRole('heading', { name: s().sections[0].name })).toBeInTheDocument()
    const item = screen.getByDisplayValue('Arms up on 5-6').closest('li')!
    expect(item).toHaveTextContent('Set 1 · Count 5')
    expect(item).toHaveTextContent(s().parts.find((p) => p.id === part)!.name)
    expect(screen.getByDisplayValue('Face the back').closest('li')).not.toHaveTextContent('Count')
  })

  it('highlights the count note the playhead has reached, and moves on as it passes the next', () => {
    s().addNote({ text: 'First', anchor: { kind: 'count', count: 2 } })
    s().addNote({ text: 'Second', anchor: { kind: 'count', count: 6 } })
    renderPanel()
    const now = () => screen.queryAllByRole('listitem').filter((li) => li.getAttribute('aria-current') === 'true').map((li) => li.querySelector('textarea')!.value)
    expect(now()).toEqual([])

    act(() => playheadClock.set(2.4))
    expect(now()).toEqual([expect.stringContaining('First')])
    act(() => playheadClock.set(5))
    expect(now()).toEqual([expect.stringContaining('First')])
    act(() => playheadClock.set(6))
    expect(now()).toEqual([expect.stringContaining('Second')])
  })

  it('changes section with the playhead', () => {
    const second = s().addSection()
    s().addNote({ text: 'Only in the second', anchor: { kind: 'section', sectionId: second } })
    renderPanel()
    expect(screen.queryByDisplayValue('Only in the second')).not.toBeInTheDocument()
    act(() => playheadClock.set(s().sections[1].startCount))
    expect(screen.getByDisplayValue('Only in the second')).toBeInTheDocument()
  })

  it('shows note text as plain text, never as markup', () => {
    s().addNote({ text: '<img src=x onerror=alert(1)>' })
    const { container } = renderPanel()
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByDisplayValue('<img src=x onerror=alert(1)>')).toBeInTheDocument()
  })
})

describe('writing notes on the stage', () => {
  const newNote = () => screen.getByRole('textbox', { name: 'New note for this formation' })
  const add = () => screen.getByRole('button', { name: '+ Add note' })
  const anchors = () => s().notes.map((n) => n.anchor)

  it('adds a note to the formation on stage, and clears the box', async () => {
    const user = userEvent.setup()
    const second = s().addFormation(s().formations[0].id)
    useUi.getState().selectFormation(second)
    renderPanel()
    expect(add()).toBeDisabled()
    await user.type(newNote(), 'Hold the line')
    await user.click(add())
    expect(anchors()).toEqual([{ kind: 'formation', formationId: second }])
    expect(newNote()).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Text of note 1' })).toHaveValue('Hold the line')
  })

  it('gives each formation its own unsent note', async () => {
    const user = userEvent.setup()
    const first = s().formations[0].id
    const second = s().addFormation(first)
    renderPanel()
    await user.type(newNote(), 'For the opening')
    act(() => useUi.getState().selectFormation(second))
    expect(newNote()).toHaveValue('')
    await user.type(newNote(), 'For the second')
    act(() => useUi.getState().selectFormation(first))
    expect(newNote()).toHaveValue('For the opening')
    await user.click(add())
    expect(anchors()).toEqual([{ kind: 'formation', formationId: first }])
    act(() => useUi.getState().selectFormation(second))
    expect(newNote()).toHaveValue('For the second')
  })

  it('keeps the draft when the panel is closed and opened again', async () => {
    const view = renderPanel()
    await userEvent.type(newNote(), 'Not yet added')
    view.unmount()
    renderPanel()
    expect(newNote()).toHaveValue('Not yet added')
  })

  it('has no add box while the song plays, and brings back what was typed afterwards', async () => {
    renderPanel()
    await userEvent.type(newNote(), 'Half written')
    act(() => useTransport.setState({ playing: true }))
    expect(screen.queryByRole('textbox', { name: 'New note for this formation' })).not.toBeInTheDocument()
    expect(screen.getByText('Pause to add a note.')).toBeInTheDocument()
    act(() => useTransport.setState({ playing: false }))
    expect(newNote()).toHaveValue('Half written')
  })

  it('edits and removes a note in place', async () => {
    const user = userEvent.setup()
    s().addNote({ text: 'Smile' })
    renderPanel()
    await user.type(screen.getByRole('textbox', { name: 'Text of note 1' }), ' wide')
    expect(s().notes[0].text).toBe('Smile wide')
    await user.click(screen.getByRole('button', { name: 'Remove note 1' }))
    expect(s().notes).toEqual([])
  })
})
