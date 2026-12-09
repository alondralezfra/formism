// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { PrivacyPage } from './PrivacyPage'

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/privacy']}>
      <Routes>
        <Route path="/" element={<p>Projects home</p>} />
        <Route path="/privacy" element={<PrivacyPage />} />
      </Routes>
    </MemoryRouter>,
  )

describe('PrivacyPage', () => {
  it('says what is stored, what leaves the device, and how to keep or remove work, each under a heading', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeInTheDocument()
    for (const name of ['What is stored on this device', 'What leaves this device', 'Dancer names', 'Keeping and removing your work', 'If this changes']) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
    // The promises the page makes about the app: if the app changes, this page must change with it.
    expect(screen.getByText(/no accounts, no analytics, no advertising and no cookies/)).toBeInTheDocument()
    expect(screen.getByText(/Nothing you enter/)).toBeInTheDocument()
  })

  it('has a way back to the projects, from the header and from the end of the page', async () => {
    renderPage()
    expect(screen.getByRole('link', { name: 'Formism' })).toHaveAttribute('href', '/')
    await userEvent.click(screen.getByRole('link', { name: 'Back to your projects' }))
    expect(screen.getByText('Projects home')).toBeInTheDocument()
  })
})
