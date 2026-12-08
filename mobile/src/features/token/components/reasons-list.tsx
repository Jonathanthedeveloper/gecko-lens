import { Ionicons } from '@expo/vector-icons'
import { Accordion, Card, useThemeColor } from 'heroui-native'
import { Text, View } from 'react-native'
import type { Level, Reason } from '../types'
import { LEVEL } from '../verdict'

const ORDER: Level[] = ['red', 'amber', 'unknown', 'green']

/** Signals grouped by severity. Tap a signal to see the numbers behind it. */
export function ReasonsList({ reasons }: { reasons: Reason[] }) {
  const [danger, warning, success, muted] = useThemeColor(['danger', 'warning', 'success', 'muted'])
  const color = { danger, warning, success, default: muted }
  const groups = ORDER.map((level) => ({ level, items: reasons.filter((r) => r.level === level) })).filter(
    (g) => g.items.length,
  )

  return (
    <View className="gap-4">
      {groups.map(({ level, items }) => (
        <View key={level} className="gap-2">
          <Text className="px-1 text-xs font-semibold uppercase tracking-[1.5px] text-muted">
            {LEVEL[level].group} · {items.length}
          </Text>
          <Card className="p-0">
            <Accordion selectionMode="multiple">
              {items.map((r) => (
                <Accordion.Item key={r.id} value={r.id}>
                  <Accordion.Trigger className="px-4 py-3.5">
                    <View className="flex-1 flex-row items-center gap-3">
                      <Ionicons name={LEVEL[r.level].icon} size={20} color={color[LEVEL[r.level].tone]} />
                      <Text className="flex-1 text-[15px] font-medium text-foreground">{r.title}</Text>
                    </View>
                    <Accordion.Indicator />
                  </Accordion.Trigger>
                  <Accordion.Content className="px-4 pb-4 pl-12">
                    <Text className="text-sm leading-5 text-muted">{r.detail}</Text>
                  </Accordion.Content>
                </Accordion.Item>
              ))}
            </Accordion>
          </Card>
        </View>
      ))}
    </View>
  )
}
