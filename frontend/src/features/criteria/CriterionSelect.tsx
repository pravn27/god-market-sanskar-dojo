import { Select } from 'antd'

import type { CriterionKind } from '../../api/client'
import { useCriteria } from './useCriteria'

interface CriterionSelectProps {
  /** Entry criteria or exit criteria: the dropdown lists only that kind. */
  kind: CriterionKind
  /** The chosen criterion text, or null when none is chosen. */
  value: string | null
  /** Called with the criterion text, or null when cleared. */
  onChange: (text: string | null) => void
  label: string
  disabled?: boolean
}

/**
 * Picks an entry or exit criterion from the profile's list. Only listed criteria can be chosen, so every log reads the same.
 * An empty list points the user to the profile menu, where criteria are added.
 */
export default function CriterionSelect({ kind, value, onChange, label, disabled }: CriterionSelectProps) {
  const { data: criteria = [], isLoading, error } = useCriteria()
  const options = criteria.filter((criterion) => criterion.kind === kind)

  const emptyMessage = error
    ? error.message
    : options.length === 0
      ? `No ${kind} criteria yet. Add them from the profile menu, then Entry, Exit criteria.`
      : 'No criterion matches'

  return (
    <Select
      aria-label={label}
      showSearch
      // The list is short, so every option is rendered; virtual scrolling only hides rows that are off screen.
      virtual={false}
      allowClear
      disabled={disabled}
      loading={isLoading}
      placeholder={`Choose an ${kind} criterion`}
      style={{ width: '100%' }}
      value={value}
      notFoundContent={emptyMessage}
      options={options.map((criterion) => ({ value: criterion.text, label: criterion.text }))}
      onChange={(text: string | undefined) => onChange(text ?? null)}
    />
  )
}
