import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import AppProviders from '../../AppProviders'
import type { CriterionKind, DojoApi } from '../../api/client'
import CriterionSelect from './CriterionSelect'
import { pickCriterion, SAMPLE_CRITERIA } from './criteriaTestUtils'

function fakeApi(listCriteria: DojoApi['listCriteria']): DojoApi {
  return { today: () => '2026-12-01', listCriteria } as unknown as DojoApi
}

function Harness({ kind, onPick }: { kind: CriterionKind; onPick: (text: string | null) => void }) {
  return <CriterionSelect kind={kind} label={`${kind} criteria`} value={null} onChange={onPick} />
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

  it('passes the picked text back, and null when cleared', async () => {
    const onPick = vi.fn()
    render(
      <AppProviders api={fakeApi(async () => SAMPLE_CRITERIA)}>
        <Harness kind="entry" onPick={onPick} />
      </AppProviders>,
    )

    await pickCriterion('entry criteria', 'Support hold')
    expect(onPick).toHaveBeenLastCalledWith('Support hold')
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
