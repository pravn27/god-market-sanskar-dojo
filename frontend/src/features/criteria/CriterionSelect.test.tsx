import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import AppProviders from '../../AppProviders'
import type { CriterionKind, DojoApi } from '../../api/client'
import CriterionSelect from './CriterionSelect'
import { pickCriterion, SAMPLE_CRITERIA } from './criteriaTestUtils'

function fakeApi(listCriteria: DojoApi['listCriteria']): DojoApi {
  return { today: () => '2026-12-01', listCriteria } as unknown as DojoApi
}

/** Keeps the chosen texts, as the backtest form does, so several picks accumulate. */
function Harness({ kind, onPick }: { kind: CriterionKind; onPick: (texts: string[]) => void }) {
  const [chosen, setChosen] = useState<string[]>([])
  return (
    <CriterionSelect
      kind={kind}
      label={`${kind} criteria`}
      value={chosen}
      onChange={(texts) => {
        setChosen(texts)
        onPick(texts)
      }}
    />
  )
}

describe('CriterionSelect', () => {
  it('offers only the criteria of its own kind', async () => {
    render(
      <AppProviders api={fakeApi(async () => SAMPLE_CRITERIA)}>
        <Harness kind="entry" onPick={vi.fn()} />
      </AppProviders>,
    )

    fireEvent.mouseDown(screen.getByLabelText('entry criteria'))
    expect(await screen.findByRole('option', { name: 'RD bullish on daily' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Support hold' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Trail stop under each swing low' })).not.toBeInTheDocument()
  })

  it('passes every chosen text back, in the order picked', async () => {
    const onPick = vi.fn()
    render(
      <AppProviders api={fakeApi(async () => SAMPLE_CRITERIA)}>
        <Harness kind="entry" onPick={onPick} />
      </AppProviders>,
    )

    await pickCriterion('entry criteria', 'Support hold')
    await pickCriterion('entry criteria', 'RD bullish on daily')
    expect(onPick).toHaveBeenLastCalledWith(['Support hold', 'RD bullish on daily'])
  })

  it('explains where to add criteria when the list has none of its kind', async () => {
    render(
      <AppProviders api={fakeApi(async () => [SAMPLE_CRITERIA[2]])}>
        <Harness kind="entry" onPick={vi.fn()} />
      </AppProviders>,
    )

    fireEvent.mouseDown(screen.getByLabelText('entry criteria'))
    expect(await screen.findByText(/No entry criteria yet. Add them from the profile menu/)).toBeInTheDocument()
  })
})
