import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Modal } from 'antd'
import { afterEach, describe, expect, it, vi } from 'vitest'

import AppProviders from '../../AppProviders'
import { DojoApiError, type ContextItem, type DojoApi } from '../../api/client'
import ContextDrawer from './ContextDrawer'
import { SAMPLE_CONTEXT } from './contextTestUtils'

function fakeApi(overrides: Partial<DojoApi> = {}): DojoApi {
  return {
    today: () => '2026-12-01',
    listContexts: vi.fn(async () => SAMPLE_CONTEXT),
    createContext: vi.fn(async (input) => ({ id: 9, text: input.text })),
    updateContext: vi.fn(async (id: number, input) => ({ id, text: input.text })),
    deleteContext: vi.fn(async () => undefined),
    ...overrides,
  } as unknown as DojoApi
}

function renderDrawer(api: DojoApi, open = true) {
  return render(
    <AppProviders api={api}>
      <ContextDrawer open={open} onClose={() => undefined} />
    </AppProviders>,
  )
}

describe('ContextDrawer', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lists every context item with the count', async () => {
    renderDrawer(fakeApi())

    expect(await screen.findByText('Major Events')).toBeInTheDocument()
    expect(screen.getByText('Convergence Support TL')).toBeInTheDocument()
    expect(screen.getByText('3 items. Backtest logs choose from this list. Removing one keeps the past logs that used it.')).toBeInTheDocument()
  })

  it('does not load the list while the drawer is closed', () => {
    const api = fakeApi()
    renderDrawer(api, false)
    expect(api.listContexts).not.toHaveBeenCalled()
  })

  it('adds a context item as written, with single spaces between words', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('Major Events')

    fireEvent.click(screen.getByRole('button', { name: /add context/i }))
    fireEvent.change(await screen.findByLabelText('Context'), { target: { value: '  Major   Resistance TL ' } })
    fireEvent.click(screen.getByRole('button', { name: /add context/i }))

    await waitFor(() => expect(api.createContext).toHaveBeenCalledWith({ text: 'Major Resistance TL' }))
  })

  it('does not save a blank context item', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('Major Events')

    fireEvent.click(screen.getByRole('button', { name: /add context/i }))
    fireEvent.change(await screen.findByLabelText('Context'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: /add context/i }))

    expect(await screen.findByText('Write the context.')).toBeInTheDocument()
    expect(api.createContext).not.toHaveBeenCalled()
  })

  it('shows the server message when the same text already exists', async () => {
    const api = fakeApi({
      createContext: vi.fn(async () => {
        throw new DojoApiError(409, 'That context is already in the list.')
      }),
    })
    renderDrawer(api)
    await screen.findByText('Major Events')

    fireEvent.click(screen.getByRole('button', { name: /add context/i }))
    fireEvent.change(await screen.findByLabelText('Context'), { target: { value: 'major events' } })
    fireEvent.click(screen.getByRole('button', { name: /add context/i }))

    expect(await screen.findByText('That context is already in the list.')).toBeInTheDocument()
  })

  it('edits a context item', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('Major Events')

    fireEvent.click(screen.getByRole('button', { name: 'Edit Major Events' }))
    expect(await screen.findByLabelText('Context')).toHaveValue('Major Events')
    fireEvent.change(screen.getByLabelText('Context'), { target: { value: 'Major Events, weekly' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(api.updateContext).toHaveBeenCalledWith(1, { text: 'Major Events, weekly' }))
  })

  it('removes a context item only after confirmation', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('Major Events')

    fireEvent.click(screen.getByRole('button', { name: 'Remove Major Events' }))
    expect(api.deleteContext).not.toHaveBeenCalled()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(api.deleteContext).toHaveBeenCalledWith(1))
  })

  it('asks before discarding unsaved edits', async () => {
    const confirm = vi.spyOn(Modal, 'confirm')
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('Major Events')

    fireEvent.click(screen.getByRole('button', { name: 'Edit Major Events' }))
    fireEvent.change(await screen.findByLabelText('Context'), { target: { value: 'Major Events, daily' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ title: 'Discard your changes?' }))
    expect(screen.getByLabelText('Context')).toHaveValue('Major Events, daily')
    expect(api.updateContext).not.toHaveBeenCalled()
  })

  it('offers to add the first item when the list is empty', async () => {
    renderDrawer(fakeApi({ listContexts: vi.fn(async (): Promise<ContextItem[]> => []) }))

    expect(await screen.findByText(/No context yet/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /add context/i })).toHaveLength(2)
  })
})
