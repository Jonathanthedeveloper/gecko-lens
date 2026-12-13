import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { Chip, useThemeColor } from 'heroui-native'
import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { cn } from '@/lib/utils'
import { usePreferencesStore } from '@/stores/preferences'
import type { Verdict } from '../types'

export type VerdictCounts = Record<Verdict, number>

const ORDER: Verdict[] = ['avoid', 'caution', 'ok']
const LABEL: Record<Verdict, string> = { avoid: 'avoid', caution: 'caution', ok: 'look OK' }
const COLOR: Record<Verdict, 'danger' | 'warning' | 'success'> = { avoid: 'danger', caution: 'warning', ok: 'success' }

/** Toggleable set of verdicts. An empty set means "show everything". */
export function useVerdictFilter() {
  const [selected, setSelected] = useState<Set<Verdict>>(new Set())
  const toggle = useCallback((v: Verdict) => {
    if (usePreferencesStore.getState().haptics) Haptics.selectionAsync().catch(() => {})
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(v)) next.delete(v)
      else next.add(v)
      return next
    })
  }, [])
  const clear = useCallback(() => setSelected(new Set()), [])
  return { selected, toggle, clear }
}

/**
 * The avoid / caution / look OK pills, tappable: tap one to show only that verdict, tap again to clear it.
 * Counts stay the totals for everything loaded, so you can see what the filter hides. A verdict with
 * nothing in it can't be picked (it could only ever show an empty list).
 */
export function VerdictFilter({
  counts,
  selected,
  onToggle,
  onClear,
}: {
  counts: VerdictCounts
  selected: Set<Verdict>
  onToggle: (v: Verdict) => void
  onClear?: () => void
}) {
  const muted = useThemeColor('muted')
  return (
    <View className="flex-row flex-wrap gap-2">
      {ORDER.map((v) => {
        const active = selected.has(v)
        const empty = counts[v] === 0 && !active
        const dimmed = (selected.size > 0 && !active) || empty
        return (
          <Chip
            key={v}
            size="md"
            variant={active ? 'primary' : 'soft'}
            color={COLOR[v]}
            className={cn(dimmed && 'opacity-40')}
            onPress={empty ? undefined : () => onToggle(v)}
            disabled={empty}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled: empty }}
            accessibilityLabel={`${active ? 'Stop filtering by' : 'Show only'} ${LABEL[v]}`}
          >
            <Chip.Label>{`${counts[v]} ${LABEL[v]}`}</Chip.Label>
          </Chip>
        )
      })}
      {selected.size > 0 && onClear ? (
        <Chip size="md" variant="tertiary" color="default" onPress={onClear} accessibilityRole="button" accessibilityLabel="Show all">
          <Ionicons name="close" size={14} color={muted} />
          <Chip.Label>Clear</Chip.Label>
        </Chip>
      ) : null}
    </View>
  )
}
