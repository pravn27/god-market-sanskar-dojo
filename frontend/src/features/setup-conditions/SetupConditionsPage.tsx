import { Card, Table, Typography, type TableColumnsType } from 'antd'

import {
  SETUP_CONDITIONS,
  type ChecklistStep,
  type Condition,
  type SetupChecklist,
} from '../../domain/setupConditions'

export default function SetupConditionsPage() {
  return (
    <div>
      <Typography.Title level={3}>Setup Conditions</Typography.Title>
      <Typography.Paragraph type="secondary">
        Each setup, with the conditions to meet in the order to check them. Read-only reference.
      </Typography.Paragraph>
      {SETUP_CONDITIONS.map((setup) => (
        <SetupCard key={setup.id} setup={setup} />
      ))}
    </div>
  )
}

function SetupCard({ setup }: { setup: SetupChecklist }) {
  return (
    <Card title={setup.name} style={{ marginBottom: 16 }}>
      {setup.intro && <Typography.Paragraph strong>{setup.intro}</Typography.Paragraph>}
      {setup.steps.map((step) => (
        <StepView key={step.number} step={step} />
      ))}
      {setup.notes.length > 0 && (
        <section>
          <Typography.Title level={5}>Observation / Note</Typography.Title>
          <ol>
            {setup.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ol>
        </section>
      )}
    </Card>
  )
}

function StepView({ step }: { step: ChecklistStep }) {
  if (step.kind === 'group') {
    return (
      <section>
        <Typography.Title level={5}>
          {step.number}. {step.heading}
        </Typography.Title>
        <ol>
          {step.conditions.map((condition) => (
            <li key={condition.text}>
              <ConditionView condition={condition} />
            </li>
          ))}
        </ol>
      </section>
    )
  }

  if (step.kind === 'table') {
    const columns: TableColumnsType<string[]> = step.headers.map((header, index) => ({
      title: header,
      key: String(index),
      render: (_: unknown, row: string[]) => row[index] || '—',
    }))
    return (
      <section>
        <Typography.Title level={5}>
          {step.number}. {step.heading}
        </Typography.Title>
        <Table<string[]>
          size="small"
          pagination={false}
          columns={columns}
          dataSource={step.rows}
          rowKey={(row) => row.join('|')}
        />
      </section>
    )
  }

  return (
    <section>
      <Typography.Title level={5}>
        {step.number}. {step.condition.text}
      </Typography.Title>
      <ConditionDetails condition={step.condition} />
    </section>
  )
}

function ConditionView({ condition }: { condition: Condition }) {
  return (
    <>
      <span>{condition.text}</span>
      <ConditionDetails condition={condition} />
    </>
  )
}

/** Sub-points and the owner's notes, shown under a condition. */
function ConditionDetails({ condition }: { condition: Condition }) {
  return (
    <>
      {condition.details && condition.details.length > 0 && (
        <ul>
          {condition.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
      {condition.note && (
        <div>
          <Typography.Text type="warning">{condition.note}</Typography.Text>
        </div>
      )}
    </>
  )
}
