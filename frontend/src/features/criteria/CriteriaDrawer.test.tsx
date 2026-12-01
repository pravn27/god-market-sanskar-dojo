import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Modal } from 'antd'
import { afterEach, describe, expect, it, vi } from 'vitest'

import AppProviders from '../../AppProviders'
import { DojoApiError, type Criterion, type DojoApi } from '../../api/client'
import CriteriaDrawer from './CriteriaDrawer'
import { SAMPLE_CRITERIA } from './criteriaTestUtils'

function fakeApi(overrides: Partial<DojoApi> = {}): DojoApi {
  return {
    today: () => '2026-12-01',
    listCriteria: vi.fn(async () => SAMPLE_CRITERIA),
    createCriterion: vi.fn(async (input) => ({ id: 9, kind: input.kind, text: input.text })),
    updateCriterion: vi.fn(async (id: number, input) => ({ id, kind: input.kind, text: input.text })),
    deleteCriterion: vi.fn(async () => undefined),
    ...overrides,
  } as unknown as DojoApi
}

function renderDrawer(api: DojoApi, open = true) {
  return render(
    <AppProviders api={api}>
      <CriteriaDrawer open={open} onClose={() => undefined} />
    </AppProviders>,
  )
}

describe('CriteriaDrawer', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows entry criteria first, with the counts of each kind', async () => {
    renderDrawer(fakeApi())

    expect(await screen.findByText('RD bullish on daily')).toBeInTheDocument()
    expect(screen.getByText('Support hold')).toBeInTheDocument()
    expect(screen.queryByText('Trail stop under each swing low')).not.toBeInTheDocument()
    expect(screen.getByText(/2 entry and 1 exit criteria/)).toBeInTheDocument()

    fireEvent.click(screen.getByText('Exit (1)'))
    expect(screen.getByText('Trail stop under each swing low')).toBeInTheDocument()
    expect(screen.queryByText('Support hold')).not.toBeInTheDocument()
  })

  it('does not load the list while the drawer is closed', () => {
    const api = fakeApi()
    renderDrawer(api, false)
    expect(api.listCriteria).not.toHaveBeenCalled()
  })

  it('adds an entry criterion as written, with single spaces between words', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('RD bullish on daily')

    fireEvent.click(screen.getByRole('button', { name: /add criterion/i }))
    fireEvent.change(await screen.findByLabelText('Criterion'), { target: { value: '  Weapon   candle closed above the 5 EMA ' } })
    fireEvent.click(screen.getByRole('button', { name: /add criterion/i }))

    await waitFor(() =>
      expect(api.createCriterion).toHaveBeenCalledWith({ kind: 'entry', text: 'Weapon candle closed above the 5 EMA' }),
    )
  })

  it('starts a new criterion in the kind the list is showing', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('RD bullish on daily')

    fireEvent.click(screen.getByText('Exit (1)'))
    fireEvent.click(screen.getByRole('button', { name: /add criterion/i }))
    fireEvent.change(await screen.findByLabelText('Criterion'), { target: { value: 'Book half at target 1' } })
    fireEvent.click(screen.getByRole('button', { name: /add criterion/i }))

    await waitFor(() => expect(api.createCriterion).toHaveBeenCalledWith({ kind: 'exit', text: 'Book half at target 1' }))
  })

  it('does not save a blank criterion', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('RD bullish on daily')

    fireEvent.click(screen.getByRole('button', { name: /add criterion/i }))
    fireEvent.change(await screen.findByLabelText('Criterion'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: /add criterion/i }))

    expect(await screen.findByText('Write the criterion.')).toBeInTheDocument()
    expect(api.createCriterion).not.toHaveBeenCalled()
  })

  it('shows the server message when the same text already exists for that kind', async () => {
    const api = fakeApi({
      createCriterion: vi.fn(async () => {
        throw new DojoApiError(409, 'That entry criterion is already in the list.')
      }),
    })
    renderDrawer(api)
    await screen.findByText('RD bullish on daily')

    fireEvent.click(screen.getByRole('button', { name: /add criterion/i }))
    fireEvent.change(await screen.findByLabelText('Criterion'), { target: { value: 'rd bullish on daily' } })
    fireEvent.click(screen.getByRole('button', { name: /add criterion/i }))

    expect(await screen.findByText('That entry criterion is already in the list.')).toBeInTheDocument()
  })

  it('edits a criterion and can move it to the other kind', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('Support hold')

    fireEvent.click(screen.getByRole('button', { name: 'Edit Support hold' }))
    expect(await screen.findByLabelText('Criterion')).toHaveValue('Support hold')
    fireEvent.click(screen.getByText('Exit'))
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(api.updateCriterion).toHaveBeenCalledWith(2, { kind: 'exit', text: 'Support hold' }))
  })

  it('removes a criterion only after confirmation', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('Support hold')

    fireEvent.click(screen.getByRole('button', { name: 'Remove Support hold' }))
    expect(api.deleteCriterion).not.toHaveBeenCalled()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(api.deleteCriterion).toHaveBeenCalledWith(2))
  })

  it('asks before discarding unsaved edits', async () => {
    const confirm = vi.spyOn(Modal, 'confirm')
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('Support hold')

    fireEvent.click(screen.getByRole('button', { name: 'Edit Support hold' }))
    fireEvent.change(await screen.findByLabelText('Criterion'), { target: { value: 'Support hold, daily close' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ title: 'Discard your changes?' }))
    expect(screen.getByLabelText('Criterion')).toHaveValue('Support hold, daily close')
    expect(api.updateCriterion).not.toHaveBeenCalled()
  })

  it('offers to add the first criterion when the list is empty', async () => {
    renderDrawer(fakeApi({ listCriteria: vi.fn(async (): Promise<Criterion[]> => []) }))

    expect(await screen.findByText(/No entry criteria yet/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /add criterion/i })).toHaveLength(2)
  })
})
