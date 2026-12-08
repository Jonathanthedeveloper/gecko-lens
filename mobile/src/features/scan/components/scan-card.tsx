import { Ionicons } from '@expo/vector-icons'
import { Button, Card, Input, useThemeColor } from 'heroui-native'
import { useNotify } from '@/hooks/notify'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { useScanLauncher } from '../hooks'

export function ScanCard() {
  const [text, setText] = useState('')
  const launch = useScanLauncher()
  const toast = useNotify()
  const [accentForeground, accent] = useThemeColor(['accent-foreground', 'accent'])

  return (
    <Card className="gap-3 p-4">
      <Text className="font-display-semibold text-base text-foreground">Check a token</Text>
      <Input
        placeholder="Contract address, link or $TICKER"
        value={text}
        onChangeText={setText}
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={() => launch.fromText(text)}
        returnKeyType="search"
      />
      <Button size="lg" isDisabled={!text.trim()} onPress={() => launch.fromText(text)}>
        <Ionicons name="scan" size={18} color={accentForeground} />
        <Button.Label>Check token</Button.Label>
      </Button>
      <View className="flex-row gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          onPress={async () => {
            if (!(await launch.fromClipboard()))
              toast.show({
                variant: 'warning',
                label: 'Clipboard is empty',
                description: 'Copy a contract address or link first.',
              })
          }}
        >
          <Ionicons name="clipboard-outline" size={18} color={accent} />
          <Button.Label>Paste</Button.Label>
        </Button>
        <Button variant="secondary" className="flex-1" onPress={launch.fromScreenshot}>
          <Ionicons name="image-outline" size={18} color={accent} />
          <Button.Label>Screenshot</Button.Label>
        </Button>
      </View>
    </Card>
  )
}
