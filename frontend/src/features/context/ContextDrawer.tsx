import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { Alert, Button, Drawer, Empty, Form, Input, message, Modal, Popconfirm, Skeleton, Tooltip, Typography, type FormInstance } from 'antd'
import { useEffect, useState } from 'react'

import type { ContextItem, ContextItemInput } from '../../api/client'
import { useContextMutations, useContexts } from './useContexts'

interface ContextDrawerProps {
  open: boolean
  onClose: () => void
}

interface FormValues {
  text: string
}

/** The drawer shows the list, or one item's form. */
type View = { mode: 'list' } | { mode: 'create' } | { mode: 'edit'; item: ContextItem }

function messageOf(error: unknown): string | undefined {
  return error instanceof Error ? error.message : undefined
}

export default function ContextDrawer({ open, onClose }: ContextDrawerProps) {
  const { data: items = [], isLoading, error: loadError } = useContexts(open)
  const mutations = useContextMutations()
  const [form] = Form.useForm<FormValues>()
  const [view, setView] = useState<View>({ mode: 'list' })
  const [dirty, setDirty] = useState(false)

  const editing = view.mode !== 'list'
  const saving = mutations.create.isPending || mutations.update.isPending
  const busy = saving || mutations.remove.isPending
  const formError =
    view.mode === 'create' ? messageOf(mutations.create.error) : view.mode === 'edit' ? messageOf(mutations.update.error) : undefined
  const listError = messageOf(mutations.remove.error) ?? messageOf(loadError)
  const title = view.mode === 'create' ? 'Add context' : view.mode === 'edit' ? 'Edit context' : 'Context'

  const openCreate = () => {
    mutations.create.reset()
    setDirty(false)
    setView({ mode: 'create' })
  }
  const openEdit = (item: ContextItem) => {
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
      content: 'The item keeps the wording it had before you started editing.',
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

  const submit = (input: ContextItemInput) => {
    if (view.mode === 'edit') {
      const { item } = view
      mutations.update.mutate(
        { id: item.id, input },
        {
          onSuccess: () => {
            backToList()
            message.success('Saved context')
          },
        },
      )
    } else {
      mutations.create.mutate(input, {
        onSuccess: () => {
          backToList()
          message.success('Added context')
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
            Add context
          </Button>
        )
      }
      footer={
        editing ? (
          <div className="ritual-form-actions">
            <Button onClick={cancelForm}>Cancel</Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>
              {view.mode === 'edit' ? 'Save changes' : 'Add context'}
            </Button>
          </div>
        ) : undefined
      }
    >
      {editing ? (
        <ContextFormFields
          form={form}
          item={view.mode === 'edit' ? view.item : null}
          error={formError}
          onDirtyChange={setDirty}
          onSubmit={submit}
        />
      ) : (
        <>
          <Typography.Text type="secondary" className="ritual-settings-note">
            {items.length} {items.length === 1 ? 'item' : 'items'}. Backtest logs choose from this list. Removing one keeps the past logs that used it.
          </Typography.Text>
          {listError && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={listError} />}

          {isLoading ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : items.length === 0 ? (
            <Empty description="No context yet. Add the items you tag a backtest with, such as Major Events.">
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                Add context
              </Button>
            </Empty>
          ) : (
            items.map((item) => (
              <div className="ritual-row" key={item.id}>
                <button type="button" className="ritual-row-main" disabled={busy} onClick={() => openEdit(item)}>
                  <span className="ritual-row-title">{item.text}</span>
                </button>
                <div className="ritual-row-actions">
                  <Tooltip title="Edit">
                    <Button type="text" icon={<EditOutlined />} aria-label={`Edit ${item.text}`} disabled={busy} onClick={() => openEdit(item)} />
                  </Tooltip>
                  <Popconfirm
                    title="Remove this item from the list?"
                    description="Past logs keep the text they used."
                    okText="Remove"
                    okButtonProps={{ danger: true }}
                    cancelText="Keep"
                    onConfirm={() =>
                      mutations.remove.mutate(item.id, {
                        onSuccess: () => message.success('Removed context'),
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
        </>
      )}
    </Drawer>
  )
}

interface ContextFormFieldsProps {
  form: FormInstance<FormValues>
  /** `null` adds an item; a value edits it. */
  item: ContextItem | null
  error?: string
  onDirtyChange: (dirty: boolean) => void
  onSubmit: (input: ContextItemInput) => void
}

/** The wording. Submitted from the drawer footer, and by Enter in the field. */
function ContextFormFields({ form, item, error, onDirtyChange, onSubmit }: ContextFormFieldsProps) {
  useEffect(() => {
    form.setFieldsValue({ text: item?.text ?? '' })
  }, [item, form])

  const finish = (values: FormValues) => {
    // The same rule as the backend: single spaces between words.
    onSubmit({ text: values.text.trim().replace(/\s+/g, ' ') })
  }

  return (
    <div>
      <Typography.Paragraph type="secondary">
        Write each item as you will read it on a chart, for example "Major Events". Backtest logs pick it from this list.
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon style={{ marginBottom: 16 }} message={error} />}
      <Form form={form} layout="vertical" requiredMark="optional" onFinish={finish} onValuesChange={() => onDirtyChange(form.isFieldsTouched())}>
        <Form.Item
          name="text"
          label="Context"
          rules={[
            { required: true, whitespace: true, message: 'Write the context.' },
            { max: 500, message: 'Keep the context to 500 characters or fewer.' },
          ]}
        >
          <Input.TextArea aria-label="Context" autoSize={{ minRows: 2, maxRows: 4 }} maxLength={500} autoFocus />
        </Form.Item>
      </Form>
    </div>
  )
}
