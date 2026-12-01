import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { Alert, Button, Drawer, Form, Input, message, Modal, Popconfirm, Segmented, Skeleton, Tooltip, Typography, type FormInstance } from 'antd'
import { useEffect, useState } from 'react'

import type { EmotionalStateItem, EmotionalStateItemInput } from '../../api/client'
import { EMOTION_PHASES, PHASE_LABEL, SHORT_PHASE_LABEL, type EmotionPhase } from '../../domain/emotionalState'
import { useEmotionalStateMutations, useEmotionalStates } from './useEmotionalStates'

interface EmotionalStateDrawerProps {
  open: boolean
  onClose: () => void
}

interface FormValues {
  phase: EmotionPhase
  text: string
}

/** The drawer shows the grouped list, or one item's form. */
type View = { mode: 'list' } | { mode: 'create' } | { mode: 'edit'; item: EmotionalStateItem }

function messageOf(error: unknown): string | undefined {
  return error instanceof Error ? error.message : undefined
}

export default function EmotionalStateDrawer({ open, onClose }: EmotionalStateDrawerProps) {
  const { data: items = [], isLoading, error: loadError } = useEmotionalStates(open)
  const mutations = useEmotionalStateMutations()
  const [form] = Form.useForm<FormValues>()
  const [view, setView] = useState<View>({ mode: 'list' })
  const [dirty, setDirty] = useState(false)

  const editing = view.mode !== 'list'
  const saving = mutations.create.isPending || mutations.update.isPending
  const busy = saving || mutations.remove.isPending
  const formError =
    view.mode === 'create' ? messageOf(mutations.create.error) : view.mode === 'edit' ? messageOf(mutations.update.error) : undefined
  const listError = messageOf(mutations.remove.error) ?? messageOf(loadError)
  const title = view.mode === 'create' ? 'Add emotional state' : view.mode === 'edit' ? 'Edit emotional state' : 'Emotional State'

  const openCreate = () => {
    mutations.create.reset()
    setDirty(false)
    setView({ mode: 'create' })
  }
  const openEdit = (item: EmotionalStateItem) => {
    mutations.update.reset()
    setDirty(false)
    setView({ mode: 'edit', item })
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
      content: 'The item keeps the wording and phase it had before you started editing.',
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

  const submit = (input: EmotionalStateItemInput) => {
    if (view.mode === 'edit') {
      const { item } = view
      mutations.update.mutate(
        { id: item.id, input },
        {
          onSuccess: () => {
            backToList()
            message.success('Saved emotional state')
          },
        },
      )
    } else {
      mutations.create.mutate(input, {
        onSuccess: () => {
          backToList()
          message.success('Added emotional state')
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
            Add emotional state
          </Button>
        )
      }
      footer={
        editing ? (
          <div className="ritual-form-actions">
            <Button onClick={cancelForm}>Cancel</Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>
              {view.mode === 'edit' ? 'Save changes' : 'Add emotional state'}
            </Button>
          </div>
        ) : undefined
      }
    >
      {editing ? (
        <EmotionalStateFormFields
          form={form}
          item={view.mode === 'edit' ? view.item : null}
          error={formError}
          onDirtyChange={setDirty}
          onSubmit={submit}
        />
      ) : (
        <>
          <Typography.Text type="secondary" className="ritual-settings-note">
            {items.length} {items.length === 1 ? 'item' : 'items'}, grouped by when they were felt. Backtest logs choose from these
            groups. Removing one keeps the past logs that used it.
          </Typography.Text>
          {listError && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={listError} />}

          {isLoading ? (
            <Skeleton active paragraph={{ rows: 6 }} />
          ) : (
            EMOTION_PHASES.map((phase) => {
              const group = items.filter((item) => item.phase === phase)
              return (
                <section key={phase}>
                  <Typography.Title level={5}>{PHASE_LABEL[phase]}</Typography.Title>
                  {group.length === 0 ? (
                    <Typography.Text type="secondary">No items yet.</Typography.Text>
                  ) : (
                    group.map((item) => (
                      <div className="ritual-row" key={item.id}>
                        <button type="button" className="ritual-row-main" disabled={busy} onClick={() => openEdit(item)}>
                          <span className="ritual-row-title">{item.text}</span>
                        </button>
                        <div className="ritual-row-actions">
                          <Tooltip title="Edit">
                            <Button
                              type="text"
                              icon={<EditOutlined />}
                              aria-label={`Edit ${item.text}`}
                              disabled={busy}
                              onClick={() => openEdit(item)}
                            />
                          </Tooltip>
                          <Popconfirm
                            title="Remove this item from the list?"
                            description="Past logs keep the text they used."
                            okText="Remove"
                            okButtonProps={{ danger: true }}
                            cancelText="Keep"
                            onConfirm={() =>
                              mutations.remove.mutate(item.id, {
                                onSuccess: () => message.success('Removed emotional state'),
                              })
                            }
                          >
                            <Tooltip title="Remove">
                              <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${item.text}`} disabled={busy} />
                            </Tooltip>
                          </Popconfirm>
                        </div>
                      </div>
                    ))
                  )}
                </section>
              )
            })
          )}
        </>
      )}
    </Drawer>
  )
}

interface EmotionalStateFormFieldsProps {
  form: FormInstance<FormValues>
  /** `null` adds an item; a value edits it. */
  item: EmotionalStateItem | null
  error?: string
  onDirtyChange: (dirty: boolean) => void
  onSubmit: (input: EmotionalStateItemInput) => void
}

/** The phase and wording. Submitted from the drawer footer, and by Enter in the field. */
function EmotionalStateFormFields({ form, item, error, onDirtyChange, onSubmit }: EmotionalStateFormFieldsProps) {
  useEffect(() => {
    form.setFieldsValue({ phase: item?.phase ?? 'before', text: item?.text ?? '' })
  }, [item, form])

  const finish = (values: FormValues) => {
    // The same rule as the backend: single spaces between words.
    onSubmit({ phase: values.phase, text: values.text.trim().replace(/\s+/g, ' ') })
  }

  return (
    <div>
      <Typography.Paragraph type="secondary">
        Pick the phase of the trade the feeling belongs to, then write it as you will name it in a log.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={error} />}
      <Form form={form} layout="vertical" requiredMark="optional" onFinish={finish} onValuesChange={() => onDirtyChange(form.isFieldsTouched())}>
        <Form.Item name="phase" label="Trade phase" rules={[{ required: true }]}>
          <Segmented
            block
            options={EMOTION_PHASES.map((phase) => ({ label: SHORT_PHASE_LABEL[phase], value: phase }))}
          />
        </Form.Item>
        <Form.Item
          name="text"
          label="Emotional state"
          rules={[
            { required: true, whitespace: true, message: 'Write the emotional state.' },
            { max: 500, message: 'Keep the emotional state to 500 characters or fewer.' },
          ]}
        >
          <Input.TextArea aria-label="Emotional state" autoSize={{ minRows: 2, maxRows: 4 }} maxLength={500} autoFocus />
        </Form.Item>
      </Form>
    </div>
  )
}
