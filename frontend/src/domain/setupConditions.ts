/**
 * The setups and the conditions to meet before each one, in the order to check them.
 *
 * Source: the owner's setup sheets. Wording is kept as written, except for spelling fixes.
 * Rule changes that are already decided are marked in `note`, so the page never contradicts the rules the app enforces.
 */

/** One condition to meet. Sub-points belong to it and are shown under it. */
export interface Condition {
  text: string
  details?: string[]
  note?: string
}

export type ChecklistStep =
  /** A numbered step with its own conditions, such as "1 Wave TF". */
  | { kind: 'group'; number: number; heading: string; conditions: Condition[] }
  /** A numbered step shown as a table, where the rows pair up across the columns. */
  | { kind: 'table'; number: number; heading: string; headers: string[]; rows: string[][] }
  /** A numbered step that is a single condition. */
  | { kind: 'single'; number: number; condition: Condition }

export interface SetupChecklist {
  id: string
  name: string
  /** Heading shown above the first step, as on the sheet. */
  intro?: string
  steps: ChecklistStep[]
  /** Observations to read alongside the setup. */
  notes: string[]
}

export const SETUP_CONDITIONS: SetupChecklist[] = [
  {
    id: 'bullish-rd',
    name: 'Bullish RD checklist',
    intro: 'Analytical Skill & Opportunity Hunt. Follow the steps in this order.',
    steps: [
      {
        kind: 'group',
        number: 1,
        heading: 'Wave TF',
        conditions: [
          { text: 'Find MACD Peak point above Zero line which is Significant Top as 3rd wave' },
          { text: 'Mark Previous HL after finding MACD peak which is internal 4th of 3rd wave' },
          { text: 'MACD near / below / above the Zero line, making PCO as End of 4th wave' },
          { text: 'In which TF you see the Bullish RD, make that TF as your Wave TF' },
          { text: 'Bullish RD condition check, Price making HL, Indicators making LL' },
          { text: 'Fib Retracement should be healthy [up to 50% max] 23% or 38% or 50%' },
          {
            text: 'Price should be at the Significant Support level',
            details: [
              'Impact line - Resistance turning to Support.',
              'Long term EMAs like 26, 50, 100, 150, 200 [Any one]',
              'Support of Fib levels - 23%, 38%, 50%',
            ],
          },
          { text: 'PAPA BKP, RSI above 40, Stochastic POC from oversold region' },
        ],
      },
      {
        kind: 'group',
        number: 2,
        heading: 'Tide TF',
        conditions: [
          { text: 'Make sure you have good enough support from Higher TF' },
          { text: 'Price must be at upper half or near Median of the BB' },
          { text: 'RSI should be between 40 to 60, above 50 is good' },
        ],
      },
      {
        kind: 'group',
        number: 3,
        heading: 'Ripple TF',
        conditions: [
          { text: 'Normal Bullish Divergence, Check in RSI - 70 to 80 % time you will get it' },
          { text: 'Find Chart Pattern either SMM/PAPA Setup' },
        ],
      },
      {
        kind: 'table',
        number: 4,
        heading: 'Once checked with steps 1, 2 & 3',
        headers: ['#', 'Context in Tide / Wave TF', 'Concept / Setup in Wave TF', 'Confirmation / Weapon in Wave TF'],
        rows: [
          ['1', 'Up trend', 'Bullish RD', 'Bullish candlestick pattern'],
          ['2', 'Price is upper half or near Median of BB', 'Fake BD, generally with EMA support', 'Price closing above 5 / 13 EMA crossover'],
          ['3', 'Price is near Major support', '', 'Weapon candle close above 5 EMA'],
        ],
      },
      {
        kind: 'single',
        number: 5,
        condition: { text: 'MACD up tick, PCO & start moving above Zero line' },
      },
      {
        kind: 'single',
        number: 6,
        condition: {
          text: 'Check RR, min 2.5',
          note: 'Owner rule is 1:3, set on 22 Nov 2026. The sheet says 2.5, but the app checks 1:3.',
        },
      },
      {
        kind: 'single',
        number: 7,
        condition: {
          text: 'Check OI data analysis',
          details: ['Generally will use Credit strategy (Put Option Selling)'],
        },
      },
    ],
    notes: [
      'In Strong Bullish Momentum Up trend [3rd of 3rd is going on] --- Any dips or Sideways Trend there may be Bullish RD you can find.',
      'Find FBD setup in the Outperformer Stocks where Tide is in Uptrend or UHBB, Wave is going against to Tide and Ripple find FBD setup, Generally FBD observed near Major Support.',
    ],
  },
]
