// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LoadingScreen } from './LoadingScreen'

describe('LoadingScreen', () => {
  it('says it is loading, as a status that screen readers announce', () => {
    render(<LoadingScreen />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
  })
})
