// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmptyProject } from '../../model/project'
import type { ProjectMode } from '../../model/types'
import { useLayout } from '../../store/layoutStore'
import { useProject } from '../../store/projectStore'
import { useUi } from '../../store/uiStore'
import { CastPage } from '../cast/CastPage'
import { DancerPanel } from '../cast/DancerPanel'
import { ResourcesPage } from '../resources/ResourcesPage'
import { FormationStrip } from '../stage/FormationStrip'
import { StagePage } from '../stage/StagePage'
import { ProjectWorkspace } from './ProjectWorkspace'

// A Simple project (decisions/0042): the screens that change with the mode.

// The canvas needs a real browser; the colour rule it uses is tested in model/parts.test.ts.
vi.mock('../stage/StageCanvas', () => ({ StageCanvas: () => <div data-testid="stage" /> }))

const open = (mode: ProjectMode) => {
  useProject.setState({ ...createEmptyProject('Dance', mode), status: 'ready', projectId: 'p1' })
  useUi.getState().reset()
}
const s = () => useProject.getState()

beforeEach(() => {
  localStorage.clear()
  useLayout.setState({ sidebarOpen: true, notesOpen: false, formationBarOpen: true })
})

describe('the tabs', () => {
  const renderWorkspace = (path: string) => {
    useProject.setState({ loadProject: vi.fn(), closeProject: vi.fn() })
    const router = createMemoryRouter(
      [
        {
          path: '/projects/:projectId',
          element: <ProjectWorkspace />,
          children: ['overview', 'stage', 'cast', 'song', 'resources'].map((p) => ({ path: p, element: <p>{`page ${p}`}</p> })),
        },
      ],
      { initialEntries: [path] },
    )
    render(<RouterProvider router={router} />)
    return router
  }
  const tabNames = () => screen.getAllByRole('link', { name: /^(Overview|Stage|Cast|Cast & Parts|Song|Resources)$/ }).map((a) => a.textContent)

  it('a Full project has all five', () => {
    open('full')
    renderWorkspace('/projects/p1/stage')
    expect(tabNames()).toEqual(['Overview', 'Stage', 'Cast & Parts', 'Song', 'Resources'])
  })

  it('a Simple project has Stage, Cast and Resources only', () => {
    open('simple')
    renderWorkspace('/projects/p1/stage')
    expect(tabNames()).toEqual(['Stage', 'Cast', 'Resources'])
  })

  it('a link to Song or Overview in a Simple project goes to the stage', async () => {
    open('simple')
    const router = renderWorkspace('/projects/p1/song')
    expect(await screen.findByText('page stage')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/projects/p1/stage')
  })

  it('a Full project can still open Song', () => {
    open('full')
    renderWorkspace('/projects/p1/song')
    expect(screen.getByText('page song')).toBeInTheDocument()
  })
})

describe('upgrading to Full', () => {
  const upgradeButton = () => screen.getByRole('button', { name: 'Upgrade to Full project' })

  it('asks first, and does nothing if you cancel', async () => {
    open('simple')
    s().addDancer('Maya')
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<CastPage />, { wrapper: MemoryRouter })
    await userEvent.setup().click(upgradeButton())
    expect(ask).toHaveBeenCalledOnce()
    expect(s().mode).toBe('simple')
  })

  it('turns the project into a Full one, with a part for each colour, when you agree', async () => {
    open('simple')
    s().addDancer('Maya')
    s().setDancerColors([s().dancers[0].id], 'green')
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<CastPage />, { wrapper: MemoryRouter })
    await userEvent.setup().click(upgradeButton())
    expect(s().mode).toBe('full')
    expect(s().parts.map((p) => p.name)).toEqual(['Green'])
    // the same screen now shows a Full project's Cast & Parts
    expect(screen.queryByRole('button', { name: 'Upgrade to Full project' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Name of part 1')).toHaveValue('Green')
  })

  it('is not offered on a Full project', () => {
    open('full')
    render(<CastPage />, { wrapper: MemoryRouter })
    expect(screen.queryByRole('button', { name: 'Upgrade to Full project' })).not.toBeInTheDocument()
  })
})

describe('the stage', () => {
  it('has no legend or playback controls, but keeps the dancers, formations and notes', () => {
    open('simple')
    render(<StagePage />, { wrapper: MemoryRouter })
    expect(screen.queryByRole('group', { name: 'Parts legend' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /notes/i }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /^Play/ })).not.toBeInTheDocument()
    expect(screen.getByPlaceholderText('Dancer name')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '+ New formation' })).toBeInTheDocument()
  })

  it('a Full project still shows the playback controls', () => {
    open('full')
    render(<StagePage />, { wrapper: MemoryRouter })
    expect(screen.getAllByRole('button', { name: /notes/i }).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /^Play/ })).toBeInTheDocument()
  })

  it('the formation bar has no Set, Count or Travel counts, but can still delete', () => {
    open('simple')
    render(<FormationStrip />)
    expect(screen.queryByLabelText('Set')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Count')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Travel counts')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })

  it('new formations still get counts behind the scenes, in order, so playback and an upgrade work', async () => {
    open('simple')
    render(<FormationStrip />)
    await userEvent.setup().click(screen.getByRole('button', { name: '+ New formation' }))
    const counts = s().formations.map((f) => f.count)
    expect(counts).toEqual([...counts].sort((a, b) => a - b))
    expect(new Set(counts).size).toBe(2)
  })
})

describe('the Cast tab', () => {
  it('is only the dancer list, with no parts, sections or assignment grid', () => {
    open('simple')
    render(<CastPage />, { wrapper: MemoryRouter })
    expect(screen.getByPlaceholderText('Dancer name')).toBeInTheDocument()
    expect(screen.queryByLabelText('Name of part 1')).not.toBeInTheDocument()
    expect(screen.queryByText(/Parts/)).not.toBeInTheDocument()
  })

  it("a dancer's colour is changed by pressing the circle beside their name", async () => {
    open('simple')
    s().addDancer('Maya')
    const user = userEvent.setup()
    render(<DancerPanel />)
    await user.click(screen.getByRole('button', { name: 'Colour of Maya: Blue' }))
    await user.click(screen.getByRole('button', { name: 'Red' }))
    expect(s().dancers[0].color).toBe('red')
    expect(screen.getByRole('button', { name: 'Colour of Maya: Red' })).toBeInTheDocument()
  })

  it('choosing a colour does not also select the dancer', async () => {
    open('simple')
    s().addDancer('Maya')
    const user = userEvent.setup()
    render(<DancerPanel />)
    await user.click(screen.getByRole('button', { name: 'Colour of Maya: Blue' }))
    await user.click(screen.getByRole('button', { name: 'Green' }))
    expect(useUi.getState().selectedDancerIds).toEqual([])
  })

  it('in a Full project the circle is not a button', () => {
    open('full')
    s().addDancer('Maya')
    render(<DancerPanel />)
    expect(screen.queryByRole('button', { name: /^Colour of/ })).not.toBeInTheDocument()
  })
})

describe('the Resources tab', () => {
  it('has links and notes, but nothing about sections, counts or parts', () => {
    open('simple')
    s().addResource({ title: 'Tutorial', url: 'https://example.com/a' })
    s().addNote({ text: 'Smile' })
    render(<ResourcesPage />)
    expect(screen.getByLabelText('Text of note 1')).toBeInTheDocument()
    // A note is about the whole dance or a formation: no sections, no counts.
    const about = screen.getByLabelText('About the new note')
    expect(within(about).getAllByRole('option').map((o) => o.textContent)).toEqual(['Whole dance', 'Formation 1'])
    expect(screen.queryByLabelText('Part of the new note')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Part of note 1')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Section of link 1')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Part of link 1')).not.toBeInTheDocument()
  })
})
