// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UpdateNotice } from './UpdateNotice'

describe('UpdateNotice', () => {
  it('offers Reload and Later when a new version is ready', async () => {
    const onReload = vi.fn()
    const onDismiss = vi.fn()
    render(<UpdateNotice kind="update" onReload={onReload} onDismiss={onDismiss} />)
    expect(screen.getByRole('status')).toHaveTextContent('A new version of Formism is ready.')
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }))
    await userEvent.click(screen.getByRole('button', { name: 'Later' }))
    expect(onReload).toHaveBeenCalledTimes(1)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('says the app works offline, with just an OK', async () => {
    const onDismiss = vi.fn()
    render(<UpdateNotice kind="offline" onReload={vi.fn()} onDismiss={onDismiss} />)
    expect(screen.getByRole('status')).toHaveTextContent('Formism is ready to work offline.')
    expect(screen.queryByRole('button', { name: 'Reload' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
