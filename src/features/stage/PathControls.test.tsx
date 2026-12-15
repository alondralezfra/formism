// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useLayout } from '../../store/layoutStore'
import { PathControls } from './PathControls'

beforeEach(() => {
  localStorage.clear()
  useLayout.setState({ pathsShown: false, pathsDirection: 'into' })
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
})
