import type { Level, Verdict } from './types'

export type Tone = 'danger' | 'warning' | 'success' | 'default'

export const VERDICT: Record<
  Verdict,
  { label: string; headline: string; line: string; tone: Tone; icon: 'skull' | 'warning' | 'shield-checkmark' }
> = {
  avoid: {
    label: 'Avoid',
    headline: 'High rug risk',
    line: 'Serious red flags. Most people should stay away.',
    tone: 'danger',
    icon: 'skull',
  },
  caution: {
    label: 'Caution',
    headline: 'Proceed carefully',
    line: 'Some warning signs. Only risk what you can lose.',
    tone: 'warning',
    icon: 'warning',
  },
  ok: {
    label: 'Looks OK',
    headline: 'No major red flags',
    line: 'Nothing alarming in the on-chain data right now.',
    tone: 'success',
    icon: 'shield-checkmark',
  },
}

export const LEVEL: Record<
  Level,
  { tone: Tone; icon: 'close-circle' | 'alert-circle' | 'checkmark-circle' | 'help-circle'; group: string }
> = {
  red: { tone: 'danger', icon: 'close-circle', group: 'Red flags' },
  amber: { tone: 'warning', icon: 'alert-circle', group: 'Warnings' },
  green: { tone: 'success', icon: 'checkmark-circle', group: 'Good signs' },
  unknown: { tone: 'default', icon: 'help-circle', group: 'Not enough data' },
}
