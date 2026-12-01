import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { Alert, Button, Drawer, Empty, Form, Input, message, Modal, Popconfirm, Segmented, Skeleton, Tooltip, Typography, type FormInstance } from 'antd'
import { useEffect, useState } from 'react'

import type { Criterion, CriterionInput, CriterionKind } from '../../api/client'
import { useCriterionMutations, useCriteria } from './useCriteria'

interface CriteriaDrawerProps {
  open: boolean
  onClose: () => void
}

interface FormValues {
  kind: CriterionKind
  text: string
}

/** The drawer shows the list, or one criterion's form. */
type View = { mode: 'list' } | { mode: 'create' } | { mode: 'edit'; criterion: Criterion }

const KIND_LABEL: Record<CriterionKind, string> = { entry: 'Entry', exit: 'Exit' }

function messageOf(error: unknown): string | undefined {
  return error instanceof Error ? error.message : undefined
}

export default function CriteriaDrawer({ open, onClose }: CriteriaDrawerProps) {
  const { data: criteria = [], isLoading, error: loadError } = useCriteria(open)
  const mutations = useCriterionMutations()
  const [form] = Form.useForm<FormValues>()
  const [view, setView] = useState<View>({ mode: 'list' })
  const [filter, setFilter] = useState<CriterionKind>('entry')
  const [dirty, setDirty] = useState(false)

  const editing = view.mode !== 'list'
  const saving = mutations.create.isPending || mutations.update.isPending
  const busy = saving || mutations.remove.isPending
  const formError =
    view.mode === 'create' ? messageOf(mutations.create.error) : view.mode === 'edit' ? messageOf(mutations.update.error) : undefined
  const listError = messageOf(mutations.remove.error) ?? messageOf(loadError)
  const title = view.mode === 'create' ? 'Add criterion' : view.mode === 'edit' ? 'Edit criterion' : 'Entry, Exit criteria'

  const entryCount = criteria.filter((criterion) => criterion.kind === 'entry').length
  const exitCount = criteria.length - entryCount
  const shown = criteria.filter((criterion) => criterion.kind === filter)

  const openCreate = () => {
    mutations.create.reset()
    setDirty(false)
    setView({ mode: 'create' })
  }
  const openEdit = (criterion: Criterion) => {
    mutations.update.reset()
    setDirty(false)
    setView({ mode: 'edit', criterion })
  }
  const backToList = () => {
    setDirty(false)
    setView({ mode: 'list' })
  }

  /** Unsaved edits are only discarded after the user confirms. */
  const confirmDiscard = (discard: () => void) => {
    if (!dirty) {
      discard()
      return
    }
    Modal.confirm({
      title: 'Discard your changes?',
      content: 'The criterion keeps the wording it had before you started editing.',
      okText: 'Discard',
      okButtonProps: { danger: true },
      cancelText: 'Keep editing',
      onOk: discard,
    })
  }

  const cancelForm = () => confirmDiscard(backToList)
  const requestClose = () =>
    confirmDiscard(() => {
      backToList()
      onClose()
    })

  const submit = (input: CriterionInput) => {
    if (view.mode === 'edit') {
      const { criterion } = view
      mutations.update.mutate(
        { id: criterion.id, input },
        {
          onSuccess: () => {
            backToList()
            message.success('Saved criterion')
          },
        },
      )
    } else {
      mutations.create.mutate(input, {
        onSuccess: () => {
          backToList()
          message.success(`Added to ${KIND_LABEL[input.kind].toLowerCase()} criteria`)
        },
      })
    }
  }

  return (
    <Drawer
      title={title}
      open={open}
      onClose={requestClose}
      width={460}
      destroyOnHidden
      extra={
        editing ? undefined : (
          <Button type="primary" icon={<PlusOutlined />} disabled={busy} onClick={openCreate}>
            Add criterion
          </Button>
        )
      }
      footer={
        editing ? (
          <div className="ritual-form-actions">
            <Button onClick={cancelForm}>Cancel</Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>
              {view.mode === 'edit' ? 'Save changes' : 'Add criterion'}
            </Button>
          </div>
        ) : undefined
      }
    >
      {editing ? (
        <CriterionFormFields
          form={form}
          criterion={view.mode === 'edit' ? view.criterion : null}
          defaultKind={filter}
          error={formError}
          onDirtyChange={setDirty}
          onSubmit={submit}
        />
      ) : (
        <>
          <Typography.Text type="secondary" className="ritual-settings-note">
            {entryCount} entry and {exitCount} exit {entryCount + exitCount === 1 ? 'criterion' : 'criteria'}. Backtest logs choose from this list.
            Removing one keeps the past logs that used it.
          </Typography.Text>
          <Segmented<CriterionKind>
            block
            aria-label="Show criteria of kind"
            value={filter}
            onChange={setFilter}
            options={[
              { label: `Entry (${entryCount})`, value: 'entry' },
              { label: `Exit (${exitCount})`, value: 'exit' },
            ]}
            style={{ marginBottom: 16 }}
          />
          {listError && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={listError} />}

          {isLoading ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : shown.length === 0 ? (
            <Empty
              description={
                filter === 'entry'
                  ? 'No entry criteria yet. Add the conditions you check before a trade.'
                  : 'No exit criteria yet. Add the exits you plan to follow.'
              }
            >
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                Add criterion
              </Button>
            </Empty>
          ) : (
            shown.map((criterion) => (
              <div className="ritual-row" key={criterion.id}>
                <button type="button" className="ritual-row-main" disabled={busy} onClick={() => openEdit(criterion)}>
                  <span className="ritual-row-title">{criterion.text}</span>
                </button>
                <div className="ritual-row-actions">
                  <Tooltip title="Edit">
                    <Button
                      type="text"
                      icon={<EditOutlined />}
                      aria-label={`Edit ${criterion.text}`}
                      disabled={busy}
                      onClick={() => openEdit(criterion)}
                    />
                  </Tooltip>
                  <Popconfirm
                    title="Remove this criterion from the list?"
                    description="Past logs keep the text they used."
                    okText="Remove"
                    okButtonProps={{ danger: true }}
                    cancelText="Keep"
                    onConfirm={() =>
                      mutations.remove.mutate(criterion.id, {
                        onSuccess: () => message.success('Removed criterion'),
                      })
                    }
                  >
                    <Tooltip title="Remove">
                      <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${criterion.text}`} disabled={busy} />
                    </Tooltip>
                  </Popconfirm>
                </div>
              </div>
            ))
          )}
        </>
      )}
    </Drawer>
  )
}

interface CriterionFormFieldsProps {
  form: FormInstance<FormValues>
  /** `null` adds a criterion; a value edits it. */
  criterion: Criterion | null
  /** The kind a new criterion starts with: the kind the list is showing. */
  defaultKind: CriterionKind
  error?: string
  onDirtyChange: (dirty: boolean) => void
  onSubmit: (input: CriterionInput) => void
}

/** The kind and the wording. Submitted from the drawer footer, and by Enter in a field. */
function CriterionFormFields({ form, criterion, defaultKind, error, onDirtyChange, onSubmit }: CriterionFormFieldsProps) {
  useEffect(() => {
    form.setFieldsValue({ kind: criterion?.kind ?? defaultKind, text: criterion?.text ?? '' })
  }, [criterion, defaultKind, form])

  const finish = (values: FormValues) => {
    // The same rule as the backend: single spaces between words.
    onSubmit({ kind: values.kind, text: values.text.trim().replace(/\s+/g, ' ') })
  }

  return (
    <div>
      <Typography.Paragraph type="secondary">
        Write each criterion as the rule reads, for example "Weapon candle closed above the 5 EMA". Backtest logs pick it from this list.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={error} />}
      <Form form={form} layout="vertical" requiredMark="optional" onFinish={finish} onValuesChange={() => onDirtyChange(form.isFieldsTouched())}>
        <Form.Item name="kind" label="Used for" rules={[{ required: true, message: 'Choose entry or exit.' }]}>
          <Segmented<CriterionKind>
            block
            options={[
              { label: 'Entry', value: 'entry' },
              { label: 'Exit', value: 'exit' },
            ]}
          />
        </Form.Item>
        <Form.Item
          name="text"
          label="Criterion"
          rules={[
            { required: true, whitespace: true, message: 'Write the criterion.' },
            { max: 500, message: 'Keep the criterion to 500 characters or fewer.' },
          ]}
        >
          <Input.TextArea aria-label="Criterion" autoSize={{ minRows: 2, maxRows: 6 }} maxLength={500} autoFocus />
        </Form.Item>
      </Form>
    </div>
  )
}
