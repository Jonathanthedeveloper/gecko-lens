import { Chip } from 'heroui-native'
import { View } from 'react-native'

export const BUY_AMOUNTS = [0.01, 0.05, 0.1, 0.25, 0.5]

export function AmountPicker({ value, onChange }: { value: number; onChange: (sol: number) => void }) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {BUY_AMOUNTS.map((a) => (
        <Chip
          key={a}
          size="lg"
          variant={a === value ? 'primary' : 'secondary'}
          color={a === value ? 'accent' : 'default'}
          onPress={() => onChange(a)}
        >
          <Chip.Label>{a} SOL</Chip.Label>
        </Chip>
      ))}
    </View>
  )
}
