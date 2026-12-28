import { describe, expect, it } from 'vitest'
import { distinctInitials, initials } from './initials'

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

describe('distinctInitials', () => {
  it('is just the initials when nobody shares them', () => {
    expect(distinctInitials(['Maya Chen', 'Jordan Lee', 'Priya'])).toEqual(['MC', 'JL', 'PR'])
  })

  it('lengthens only the ones that clash, by first name and then by last name', () => {
    expect(distinctInitials(['Maya Chen', 'Mia Cole', 'Jordan Lee'])).toEqual(['MaC', 'MiC', 'JL'])
    expect(distinctInitials(['Maya Chen', 'Maya Cole'])).toEqual(['MCh', 'MCo'])
    expect(distinctInitials(['Priya', 'Prue'])).toEqual(['Pri', 'Pru'])
  })

  it('numbers names that cannot be told apart', () => {
    expect(distinctInitials(['Sam Lee', 'Sam Lee'])).toEqual(['SL1', 'SL2'])
    expect(distinctInitials(['', ''])).toEqual(['?1', '?2'])
  })

  it('never gives two dancers the same label', () => {
    const names = ['Dancer 1', 'Dancer 10', 'Dancer 11', 'Dancer 2', 'Al', 'Al Bo', 'Al Bo', 'Alana Lo']
    expect(new Set(distinctInitials(names)).size).toBe(names.length)
  })
})
