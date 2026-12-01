import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Modal } from 'antd'
import { afterEach, describe, expect, it, vi } from 'vitest'

import AppProviders from '../../AppProviders'
import { DojoApiError, type DojoApi, type EmotionalStateItem } from '../../api/client'
import EmotionalStateDrawer from './EmotionalStateDrawer'
import { SAMPLE_EMOTIONAL_STATES } from './emotionalStateTestUtils'

function fakeApi(overrides: Partial<DojoApi> = {}): DojoApi {
  return {
    today: () => '2026-12-01',
    listEmotionalStates: vi.fn(async () => SAMPLE_EMOTIONAL_STATES),
    createEmotionalState: vi.fn(async (input) => ({ id: 9, phase: input.phase, text: input.text })),
    updateEmotionalState: vi.fn(async (id: number, input) => ({ id, phase: input.phase, text: input.text })),
    deleteEmotionalState: vi.fn(async () => undefined),
    ...overrides,
  } as unknown as DojoApi
}

function renderDrawer(api: DojoApi, open = true) {
  return render(
    <AppProviders api={api}>
      <EmotionalStateDrawer open={open} onClose={() => undefined} />
    </AppProviders>,
  )
}

/** The list section for one trade phase, found by its heading. */
function groupFor(heading: string): HTMLElement {
  const title = screen.getByRole('heading', { name: heading })
  return title.closest('section') as HTMLElement
}

describe('EmotionalStateDrawer', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the three trade phases in order, each with its own items', async () => {
    renderDrawer(fakeApi())

    expect(await screen.findByText('FOMO')).toBeInTheDocument()
    const headings = screen.getAllByRole('heading', { level: 5 }).map((heading) => heading.textContent)
    expect(headings).toEqual(['Before Trade', 'During Trade (Execution Phase)', 'After Trade'])
    expect(within(groupFor('Before Trade')).getByText('Focused / Clear-headed')).toBeInTheDocument()
    expect(within(groupFor('During Trade (Execution Phase)')).getByText('FOMO')).toBeInTheDocument()
    expect(within(groupFor('After Trade')).getByText('Frustrated')).toBeInTheDocument()
  })

  it('does not load the list while the drawer is closed', () => {
    const api = fakeApi()
    renderDrawer(api, false)
    expect(api.listEmotionalStates).not.toHaveBeenCalled()
  })

  it('adds an item to the phase chosen on the form', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('FOMO')

    fireEvent.click(screen.getByRole('button', { name: /add emotional state/i }))
    fireEvent.click(await screen.findByText('During trade'))
    fireEvent.change(screen.getByLabelText('Emotional state'), { target: { value: '  Revengeful   trade ' } })
    fireEvent.click(screen.getByRole('button', { name: /add emotional state/i }))

    await waitFor(() =>
      expect(api.createEmotionalState).toHaveBeenCalledWith({ phase: 'during', text: 'Revengeful trade' }),
    )
  })

  it('does not save a blank item', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('FOMO')

    fireEvent.click(screen.getByRole('button', { name: /add emotional state/i }))
    fireEvent.change(await screen.findByLabelText('Emotional state'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: /add emotional state/i }))

    expect(await screen.findByText('Write the emotional state.')).toBeInTheDocument()
    expect(api.createEmotionalState).not.toHaveBeenCalled()
  })

  it('shows the server message when the text is already in that phase', async () => {
    const api = fakeApi({
      createEmotionalState: vi.fn(async () => {
        throw new DojoApiError(409, 'That emotional state is already in the during trade list.')
      }),
    })
    renderDrawer(api)
    await screen.findByText('FOMO')

    fireEvent.click(screen.getByRole('button', { name: /add emotional state/i }))
    fireEvent.change(await screen.findByLabelText('Emotional state'), { target: { value: 'fomo' } })
    fireEvent.click(screen.getByRole('button', { name: /add emotional state/i }))

    expect(await screen.findByText('That emotional state is already in the during trade list.')).toBeInTheDocument()
  })

  it('edits an item and can move it to another phase', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('Frustrated')

    fireEvent.click(screen.getByRole('button', { name: 'Edit Frustrated' }))
    expect(await screen.findByLabelText('Emotional state')).toHaveValue('Frustrated')
    fireEvent.click(screen.getByText('Before trade'))
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(api.updateEmotionalState).toHaveBeenCalledWith(3, { phase: 'before', text: 'Frustrated' }))
  })

  it('removes an item only after confirmation', async () => {
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('FOMO')

    fireEvent.click(screen.getByRole('button', { name: 'Remove FOMO' }))
    expect(api.deleteEmotionalState).not.toHaveBeenCalled()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(api.deleteEmotionalState).toHaveBeenCalledWith(2))
  })

  it('asks before discarding unsaved edits', async () => {
    const confirm = vi.spyOn(Modal, 'confirm')
    const api = fakeApi()
    renderDrawer(api)
    await screen.findByText('FOMO')

    fireEvent.click(screen.getByRole('button', { name: 'Edit FOMO' }))
    fireEvent.change(await screen.findByLabelText('Emotional state'), { target: { value: 'FOMO, chasing' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ title: 'Discard your changes?' }))
    expect(screen.getByLabelText('Emotional state')).toHaveValue('FOMO, chasing')
    expect(api.updateEmotionalState).not.toHaveBeenCalled()
  })

  it('says each phase is empty when there are no items', async () => {
    renderDrawer(fakeApi({ listEmotionalStates: vi.fn(async (): Promise<EmotionalStateItem[]> => []) }))

    expect(await screen.findAllByText('No items yet.')).toHaveLength(3)
  })
})
