import { Select } from 'antd'

import { useContexts } from './useContexts'

interface ContextSelectProps {
  /** The chosen context texts, in the order they were picked. */
  value: string[]
  /** Called with every chosen context text, in order. */
  onChange: (texts: string[]) => void
  label: string
  disabled?: boolean
}

/**
 * Picks context items from the profile's list. Several can be chosen, and only listed items can be chosen,
 * so every log reads the same. An empty list points the user to the profile menu, where the list is kept.
 */
export default function ContextSelect({ value, onChange, label, disabled }: ContextSelectProps) {
  const { data: items = [], isLoading, error } = useContexts()

  const emptyMessage = error
    ? error.message
    : items.length === 0
      ? 'No context yet. Add them from the profile menu, then Context.'
      : 'No context matches'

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
      placeholder="Choose context"
      style={{ width: '100%' }}
      value={value}
      notFoundContent={emptyMessage}
      options={items.map((item) => ({ value: item.text, label: item.text }))}
      onChange={(texts: string[]) => onChange(texts)}
    />
  )
}
