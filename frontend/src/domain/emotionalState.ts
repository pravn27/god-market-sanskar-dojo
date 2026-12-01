/** The three phases of a trade. Emotional state is recorded for each of them. */
export type EmotionPhase = 'before' | 'during' | 'after'

/** The emotional state chosen for one backtest log, by phase. */
export type EmotionalState = Record<EmotionPhase, string[]>

export const EMOTION_PHASES: readonly EmotionPhase[] = ['before', 'during', 'after']

/** Group names, as they are shown in the list and the drawer. */
export const PHASE_LABEL: Record<EmotionPhase, string> = {
  before: 'Before Trade',
  during: 'During Trade (Execution Phase)',
  after: 'After Trade',
}

/** Short names for the form's phase switch and the form fields. */
export const SHORT_PHASE_LABEL: Record<EmotionPhase, string> = {
  before: 'Before trade',
  during: 'During trade',
  after: 'After trade',
}

export function emptyEmotionalState(): EmotionalState {
  return { before: [], during: [], after: [] }
}
