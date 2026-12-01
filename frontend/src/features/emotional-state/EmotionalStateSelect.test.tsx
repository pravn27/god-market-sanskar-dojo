import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import AppProviders from '../../AppProviders'
import type { DojoApi } from '../../api/client'
import type { EmotionPhase } from '../../domain/emotionalState'
import EmotionalStateSelect from './EmotionalStateSelect'
import { pickEmotionalState, SAMPLE_EMOTIONAL_STATES } from './emotionalStateTestUtils'

function fakeApi(listEmotionalStates: DojoApi['listEmotionalStates']): DojoApi {
  return { today: () => '2026-12-01', listEmotionalStates } as unknown as DojoApi
}

/** Keeps the chosen texts, as the backtest form does, so several picks accumulate. */
function Harness({ phase, onPick }: { phase: EmotionPhase; onPick: (texts: string[]) => void }) {
  const [chosen, setChosen] = useState<string[]>([])
  return (
    <EmotionalStateSelect
      phase={phase}
      label={`Emotional state, ${phase}`}
      value={chosen}
      onChange={(texts) => {
        setChosen(texts)
        onPick(texts)
      }}
    />
  )
}

describe('EmotionalStateSelect', () => {
  it('offers only the items filed under its own phase', async () => {
    render(
      <AppProviders api={fakeApi(async () => SAMPLE_EMOTIONAL_STATES)}>
        <Harness phase="during" onPick={vi.fn()} />
      </AppProviders>,
    )

    fireEvent.mouseDown(screen.getByLabelText('Emotional state, during'))
    expect(await screen.findByRole('option', { name: 'FOMO' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Focused / Clear-headed' })).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Frustrated' })).not.toBeInTheDocument()
  })

  it('passes every chosen text back, in the order picked', async () => {
    const onPick = vi.fn()
    render(
      <AppProviders api={fakeApi(async () => [...SAMPLE_EMOTIONAL_STATES, { id: 4, phase: 'during', text: 'Hopeful' }])}>
        <Harness phase="during" onPick={onPick} />
      </AppProviders>,
    )

    await pickEmotionalState('Emotional state, during', 'Hopeful')
    await pickEmotionalState('Emotional state, during', 'FOMO')
    expect(onPick).toHaveBeenLastCalledWith(['Hopeful', 'FOMO'])
  })

  it('explains where to add items when its phase has none', async () => {
    render(
      <AppProviders api={fakeApi(async () => [SAMPLE_EMOTIONAL_STATES[0]])}>
        <Harness phase="after" onPick={vi.fn()} />
      </AppProviders>,
    )

    fireEvent.mouseDown(screen.getByLabelText('Emotional state, after'))
    expect(await screen.findByText(/No items for After Trade yet. Add them from the profile menu/)).toBeInTheDocument()
  })
})
