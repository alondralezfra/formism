// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createEmptyProject } from '../../model/project'
import { useLayout } from '../../store/layoutStore'
import { useProject } from '../../store/projectStore'
import { useUi } from '../../store/uiStore'
import { PathControls } from './PathControls'

beforeEach(() => {
  localStorage.clear()
  useLayout.setState({ pathsShown: false, pathsDirection: 'into', pathsHintLearned: false })
  useProject.setState({ ...createEmptyProject(), status: 'ready', projectId: 'test' })
  useUi.getState().reset()
})
afterEach(() => localStorage.clear())

const saved = () => JSON.parse(localStorage.getItem('dance360:device-preferences') ?? '{}')

describe('PathControls', () => {
  it('starts with paths off and only the toggle showing', () => {
    render(<PathControls />)
    expect(screen.getByRole('button', { name: 'Show paths' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByRole('button', { name: 'Into this' })).not.toBeInTheDocument()
  })

  it('turning paths on shows the choice of move, and remembers it on this device', async () => {
    const user = userEvent.setup()
    render(<PathControls />)
    await user.click(screen.getByRole('button', { name: 'Show paths' }))
    expect(screen.getByRole('button', { name: 'Show paths' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Into this' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Out to next' })).toHaveAttribute('aria-pressed', 'false')
    expect(saved().pathsShown).toBe(true)
  })

  it('switches between the move into this formation and out to the next', async () => {
    const user = userEvent.setup()
    useLayout.setState({ pathsShown: true })
    render(<PathControls />)
    await user.click(screen.getByRole('button', { name: 'Out to next' }))
    expect(useLayout.getState().pathsDirection).toBe('out')
    expect(screen.getByRole('button', { name: 'Out to next' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Into this' })).toHaveAttribute('aria-pressed', 'false')
    expect(saved().pathsDirection).toBe('out')
  })

  it('turning paths off hides the choice again', async () => {
    const user = userEvent.setup()
    useLayout.setState({ pathsShown: true })
    render(<PathControls />)
    await user.click(screen.getByRole('button', { name: 'Show paths' }))
    expect(screen.queryByRole('button', { name: 'Into this' })).not.toBeInTheDocument()
  })

  describe('the hint that says why no arrow is showing', () => {
    const twoFormations = () => {
      const s = useProject.getState()
      s.addDancer('Maya')
      s.addDancer('Jo')
      const second = s.addFormation(s.formations[0].id)
      useUi.getState().selectFormation(second)
      return second
    }

    it('is not there while paths are off', () => {
      render(<PathControls />)
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('asks you to select a dancer when nobody is selected', () => {
      twoFormations()
      useLayout.setState({ pathsShown: true })
      render(<PathControls />)
      expect(screen.getByRole('status')).toHaveTextContent('Select dancers to see their paths.')
    })

    it('stops asking you to select dancers once you have seen a path, on this device', () => {
      const second = twoFormations()
      const [maya] = useProject.getState().dancers
      useProject.getState().moveDancers(second, [maya.id], { x: 6, y: -4 })
      useLayout.setState({ pathsShown: true })
      render(<PathControls />)
      expect(screen.getByRole('status')).toHaveTextContent('Select dancers') // the first time
      act(() => useUi.getState().selectDancers([maya.id]))
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      expect(useLayout.getState().pathsHintLearned).toBe(true)
      expect(JSON.parse(localStorage.getItem('dance360:device-preferences')!).pathsHintLearned).toBe(true)
      act(() => useUi.getState().selectDancers([])) // ...and never again
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('goes away once a dancer who moves is selected, and says so when they do not move', () => {
      const second = twoFormations()
      const [maya] = useProject.getState().dancers
      useLayout.setState({ pathsShown: true })
      useUi.getState().selectDancers([maya.id])
      render(<PathControls />)
      expect(screen.getByRole('status')).toHaveTextContent('does not move here') // the copy of formation 1 has not been changed yet
      act(() => useProject.getState().moveDancers(second, [maya.id], { x: 6, y: -4 }))
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('says there is nothing into the first formation', () => {
      twoFormations()
      useUi.getState().selectFormation(useProject.getState().formations[0].id)
      useLayout.setState({ pathsShown: true })
      useUi.getState().selectDancers([useProject.getState().dancers[0].id])
      render(<PathControls />)
      expect(screen.getByRole('status')).toHaveTextContent('first formation')
    })
  })
})
