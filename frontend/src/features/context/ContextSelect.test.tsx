import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import AppProviders from '../../AppProviders'
import type { DojoApi } from '../../api/client'
import ContextSelect from './ContextSelect'
import { pickContext, SAMPLE_CONTEXT } from './contextTestUtils'

function fakeApi(listContexts: DojoApi['listContexts']): DojoApi {
  return { today: () => '2026-12-01', listContexts } as unknown as DojoApi
}

/** Keeps the chosen texts, as the backtest form does, so several picks accumulate. */
function Harness({ onPick }: { onPick: (texts: string[]) => void }) {
  const [chosen, setChosen] = useState<string[]>([])
  return (
    <ContextSelect
      label="Context"
      value={chosen}
      onChange={(texts) => {
        setChosen(texts)
        onPick(texts)
      }}
    />
  )
}

describe('ContextSelect', () => {
  it('offers every context item from the profile list', async () => {
    render(
      <AppProviders api={fakeApi(async () => SAMPLE_CONTEXT)}>
        <Harness onPick={vi.fn()} />
      </AppProviders>,
    )

    fireEvent.mouseDown(screen.getByLabelText('Context'))
    expect(await screen.findByRole('option', { name: 'Major Events' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Convergence Support TL' })).toBeInTheDocument()
  })

  it('passes every chosen text back, in the order picked', async () => {
    const onPick = vi.fn()
    render(
      <AppProviders api={fakeApi(async () => SAMPLE_CONTEXT)}>
        <Harness onPick={onPick} />
      </AppProviders>,
    )

    await pickContext('Context', 'Major Events')
    await pickContext('Context', 'Convergence Support TL')
    expect(onPick).toHaveBeenLastCalledWith(['Major Events', 'Convergence Support TL'])
  })

  it('explains where to add context when the list is empty', async () => {
    render(
      <AppProviders api={fakeApi(async () => [])}>
        <Harness onPick={vi.fn()} />
      </AppProviders>,
    )

    fireEvent.mouseDown(screen.getByLabelText('Context'))
    expect(await screen.findByText(/No context yet. Add them from the profile menu/)).toBeInTheDocument()
  })
})
