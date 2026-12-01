import { Select } from 'antd'

import type { EmotionPhase } from '../../domain/emotionalState'
import { PHASE_LABEL } from '../../domain/emotionalState'
import { useEmotionalStates } from './useEmotionalStates'

interface EmotionalStateSelectProps {
  /** The trade phase this field records: before, during or after the trade. */
  phase: EmotionPhase
  /** The chosen texts for this phase, in the order they were picked. */
  value: string[]
  /** Called with every chosen text for this phase, in order. */
  onChange: (texts: string[]) => void
  label: string
  disabled?: boolean
}

/**
 * Picks emotional state items for one phase of the trade. Only items filed under that phase are offered,
 * so a log cannot record "FOMO" as a before-trade feeling by accident.
 */
export default function EmotionalStateSelect({ phase, value, onChange, label, disabled }: EmotionalStateSelectProps) {
  const { data: items = [], isLoading, error } = useEmotionalStates()
  const inPhase = items.filter((item) => item.phase === phase)

  const emptyMessage = error
    ? error.message
    : inPhase.length === 0
      ? `No items for ${PHASE_LABEL[phase]} yet. Add them from the profile menu, then Emotional State.`
      : 'No emotional state matches'

  return (
    <Select
      aria-label={label}
      mode="multiple"
      showSearch
      // The list is short, so every option is rendered; virtual scrolling only hides rows that are off screen.
      virtual={false}
      allowClear
      disabled={disabled}
      loading={isLoading}
      placeholder={`Choose ${PHASE_LABEL[phase].toLowerCase()} state`}
      style={{ width: '100%' }}
      value={value}
      notFoundContent={emptyMessage}
      options={inPhase.map((item) => ({ value: item.text, label: item.text }))}
      onChange={(texts: string[]) => onChange(texts)}
    />
  )
}
