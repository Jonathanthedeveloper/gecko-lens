import { FieldError, InputGroup, TagGroup } from 'heroui-native'
import { useState } from 'react'
import { Text, View } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'

export const BUY_AMOUNTS = [0.01, 0.05, 0.1, 0.25, 0.5]
export const MAX_BUY_SOL = 1000
const CUSTOM = 'custom'

/** Parses what someone typed ("0,3", ".5", "2") into SOL, or null if it isn't a usable amount. */
export function parseSol(text: string): number | null {
  const n = Number(text.replace(',', '.').trim())
  if (!text.trim() || !Number.isFinite(n) || n <= 0 || n > MAX_BUY_SOL) return null
  return Math.round(n * 1e9) / 1e9
}

/** Preset SOL amounts plus a "Custom" option that opens a SOL input. */
export function AmountPicker({ value, onChange }: { value: number | null; onChange: (sol: number | null) => void }) {
  const [custom, setCustom] = useState(value != null && !BUY_AMOUNTS.includes(value))
  const [text, setText] = useState(custom && value != null ? String(value) : '')
  const invalid = custom && text.trim().length > 0 && parseSol(text) == null
  const selected = custom ? CUSTOM : value != null ? String(value) : undefined

  return (
    <View className="gap-3">
      <TagGroup
        selectionMode="single"
        size="lg"
        selectedKeys={selected ? new Set([selected]) : new Set()}
        onSelectionChange={(keys) => {
          const key = [...keys][0]
          if (key == null) return
          if (key === CUSTOM) {
            setCustom(true)
            onChange(parseSol(text))
          } else {
            setCustom(false)
            onChange(Number(key))
          }
        }}
      >
        <TagGroup.List>
          {BUY_AMOUNTS.map((a) => (
            <TagGroup.Item key={a} id={String(a)}>
              {`${a} SOL`}
            </TagGroup.Item>
          ))}
          <TagGroup.Item id={CUSTOM}>Custom</TagGroup.Item>
        </TagGroup.List>
      </TagGroup>

      {custom ? (
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} className="gap-1">
          <InputGroup>
            <InputGroup.Input
              autoFocus
              value={text}
              placeholder="0.00"
              keyboardType="decimal-pad"
              inputMode="decimal"
              returnKeyType="done"
              isInvalid={invalid}
              accessibilityLabel="Custom amount in SOL"
              className="font-display-semibold text-lg"
              onChangeText={(t) => {
                setText(t)
                onChange(parseSol(t))
              }}
            />
            <InputGroup.Suffix isDecorative>
              <Text className="pr-1 font-display-semibold text-base text-muted">SOL</Text>
            </InputGroup.Suffix>
          </InputGroup>
          <FieldError isInvalid={invalid}>Enter an amount above 0 and up to {MAX_BUY_SOL} SOL.</FieldError>
        </Animated.View>
      ) : null}
    </View>
  )
}
