import { Chip } from 'heroui-native'
import type { Verdict } from '../types'
import { VERDICT } from '../verdict'

export function VerdictChip({ verdict, score }: { verdict: Verdict; score?: number }) {
  const v = VERDICT[verdict]
  return (
    <Chip size="sm" variant="soft" color={v.tone === 'default' ? 'default' : v.tone}>
      <Chip.Label>{score != null ? `${v.label} · ${score}` : v.label}</Chip.Label>
    </Chip>
  )
}
