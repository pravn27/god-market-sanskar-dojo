import { fireEvent, screen } from '@testing-library/react'

import type { Criterion } from '../../api/client'

/** A small list the tests can pick from: two entry criteria and one exit criterion. */
export const SAMPLE_CRITERIA: Criterion[] = [
  { id: 1, kind: 'entry', text: 'RD bullish on daily' },
  { id: 2, kind: 'entry', text: 'Support hold' },
  { id: 3, kind: 'exit', text: 'Trail stop under each swing low' },
]

/** Opens a dropdown by its aria-label and clicks one option. */
export async function pickCriterion(label: string, text: string) {
  fireEvent.mouseDown(screen.getByLabelText(label))
  fireEvent.click(await screen.findByRole('option', { name: text }))
}
