import { fireEvent, screen } from '@testing-library/react'

import type { ContextItem } from '../../api/client'

/** A small list the tests can pick from. */
export const SAMPLE_CONTEXT: ContextItem[] = [
  { id: 1, text: 'Major Events' },
  { id: 2, text: 'Major Support TL (horizontal or angular)' },
  { id: 3, text: 'Convergence Support TL' },
]

/** Opens a dropdown by its aria-label and clicks one option. */
export async function pickContext(label: string, text: string) {
  fireEvent.mouseDown(screen.getByLabelText(label))
  fireEvent.click(await screen.findByRole('option', { name: text }))
}
