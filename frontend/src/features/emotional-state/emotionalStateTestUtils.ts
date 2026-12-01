import { fireEvent, screen } from '@testing-library/react'

import type { EmotionalStateItem } from '../../api/client'

/** A small list covering all three phases. */
export const SAMPLE_EMOTIONAL_STATES: EmotionalStateItem[] = [
  { id: 1, phase: 'before', text: 'Focused / Clear-headed' },
  { id: 2, phase: 'during', text: 'FOMO' },
  { id: 3, phase: 'after', text: 'Frustrated' },
]

/** Opens a dropdown by its aria-label and clicks one option. */
export async function pickEmotionalState(label: string, text: string) {
  fireEvent.mouseDown(screen.getByLabelText(label))
  fireEvent.click(await screen.findByRole('option', { name: text }))
}
