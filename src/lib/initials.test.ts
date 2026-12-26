import { describe, expect, it } from 'vitest'
import { initials } from './initials'

describe('initials', () => {
  it('takes the first letter of the first two names', () => {
    expect(initials('  jordan lee park ')).toBe('JL')
  })

  it('takes two letters of a single name', () => {
    expect(initials('Priya')).toBe('PR')
  })

  it('shows ? for a blank name', () => {
    expect(initials('   ')).toBe('?')
  })
})
