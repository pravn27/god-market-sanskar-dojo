import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import SetupConditionsPage from './SetupConditionsPage'

describe('SetupConditionsPage', () => {
  it('lists the Bullish RD steps in the order to check them', () => {
    render(<SetupConditionsPage />)

    expect(screen.getByText('Bullish RD checklist')).toBeInTheDocument()
    const headings = screen.getAllByRole('heading', { level: 5 }).map((heading) => heading.textContent)
    expect(headings).toEqual([
      '1. Wave TF',
      '2. Tide TF',
      '3. Ripple TF',
      '4. Once checked with steps 1, 2 & 3',
      '5. MACD up tick, PCO & start moving above Zero line',
      '6. Check RR, min 2.5',
      '7. Check OI data analysis',
      'Observation / Note',
    ])
  })

  it('numbers the conditions inside step 1 and keeps the sub-points under condition 7', () => {
    render(<SetupConditionsPage />)

    const wave = screen.getByRole('heading', { name: '1. Wave TF' }).closest('section') as HTMLElement
    expect(within(wave).getAllByRole('listitem')).toHaveLength(8 + 3)
    expect(within(wave).getByText('Impact line - Resistance turning to Support.')).toBeInTheDocument()
    expect(within(wave).getByText('Support of Fib levels - 23%, 38%, 50%')).toBeInTheDocument()
  })

  it('shows step 4 as a table that pairs context, concept and confirmation', () => {
    render(<SetupConditionsPage />)

    const table = screen.getByRole('table')
    const headers = within(table).getAllByRole('columnheader').map((header) => header.textContent)
    expect(headers).toEqual(['#', 'Context in Tide / Wave TF', 'Concept / Setup in Wave TF', 'Confirmation / Weapon in Wave TF'])
    expect(within(table).getByText('Weapon candle close above 5 EMA')).toBeInTheDocument()
    expect(within(table).getByText('Bullish RD')).toBeInTheDocument()
  })

  it('marks the RR step with the owner rule the app enforces', () => {
    render(<SetupConditionsPage />)

    expect(screen.getByText('Owner rule is 1:3, set on 22 Nov 2026. The sheet says 2.5, but the app checks 1:3.')).toBeInTheDocument()
  })

  it('shows the observation notes at the end', () => {
    render(<SetupConditionsPage />)

    expect(screen.getByText(/Find FBD setup in the Outperformer Stocks/)).toBeInTheDocument()
  })
})
