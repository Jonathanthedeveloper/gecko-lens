import { Ionicons } from '@expo/vector-icons'
import { Skeleton, Surface, useThemeColor } from 'heroui-native'
import { useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { ChipButton } from '@/components/ui/chip-button'
import { SolanaMark } from '@/components/ui/solana-mark'
import { TokenAvatar } from '@/components/ui/token-avatar'
import type { SpendableToken } from '@/features/wallet/types'
import { SOL_MINT } from '@/lib/config'
import { money, short } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  BUY_AMOUNTS,
  exactAmount,
  exceeds,
  formatTokenAmount,
  parseTokenAmount,
  payableRaw,
  rawToUsd,
  sellAmount,
  toRawAmount,
} from '../amounts'

const PCTS = [25, 50, 100]
/** Cap for a SOL amount when the wallet's balance isn't known (so a custom amount can still be typed). */
const MAX_SOL = 1000
const NUMBERS = { fontVariant: ['tabular-nums' as const] }
/** Chip rows run edge to edge of the card, so a row that scrolls fades off the card instead of being cut mid-chip. */
const CARD_PAD = 16
const BLEED = { marginHorizontal: -CARD_PAD }
const BLEED_CONTENT = { paddingHorizontal: CARD_PAD, gap: 8 }

/** Shown before the wallet's balances arrive, so the buy sheet is usable even when disconnected. */
export const SOL_FALLBACK: SpendableToken = {
  mint: SOL_MINT,
  symbol: 'SOL',
  name: 'Solana',
  imageUrl: null,
  decimals: 9,
  rawAmount: '0',
  amount: 0,
  priceUsd: null,
  valueUsd: null,
}

/** "SOL", or a short mint for a holding whose symbol CoinGecko doesn't know. */
export const symbolOf = (t: { symbol: string | null; mint: string }) => t.symbol?.replace(/^\$/, '') || short(t.mint)

/** The most that can be spent from `t`: its balance (SOL minus the fee reserve), or null when unknown. */
export function payableOf(t: SpendableToken, balanceKnown: boolean): string | null {
  return balanceKnown ? payableRaw(t.rawAmount, t.mint === SOL_MINT) : null
}

export interface PayHint {
  tone: 'muted' | 'warning' | 'danger'
  text: string
}

function PayAvatar({ token, size = 'sm' }: { token: SpendableToken; size?: 'sm' | 'md' }) {
  if (token.mint === SOL_MINT) {
    return (
      <View
        className={cn(
          'items-center justify-center rounded-full bg-surface-tertiary',
          size === 'sm' ? 'size-8' : 'size-10',
        )}
      >
        <SolanaMark size={size === 'sm' ? 16 : 20} />
      </View>
    )
  }
  return <TokenAvatar uri={token.imageUrl} symbol={symbolOf(token)} size={size} />
}

/**
 * "You pay" card for the buy sheet: a big amount, the token it's paid in, one row of quick amounts
 * (SOL sizes, or % of balance for other tokens) and a single hint line for anything that needs saying.
 * Hint and chips live in fixed slots so nothing jumps when the balance or a warning arrives.
 */
export function PayPicker({
  tokens,
  selected,
  onSelect,
  raw,
  onRaw,
  balanceKnown,
  loadingBalances,
  hint,
}: {
  tokens: SpendableToken[]
  selected: SpendableToken
  onSelect: (mint: string) => void
  raw: string | null
  onRaw: (raw: string | null) => void
  /** The wallet's balances have loaded, so `selected.rawAmount` is real (not the disconnected fallback). */
  balanceKnown: boolean
  loadingBalances: boolean
  hint: PayHint | null
}) {
  const [muted, warning, danger, accent, accentForeground, foreground] = useThemeColor([
    'muted',
    'warning',
    'danger',
    'accent',
    'accent-foreground',
    'foreground',
  ])
  const isSol = selected.mint === SOL_MINT
  const balanceRaw = selected.rawAmount
  const payable = payableOf(selected, balanceKnown)
  const matched = isSol
    ? BUY_AMOUNTS.find((a) => toRawAmount(a, 9) === raw)?.toString()
    : PCTS.find((p) => sellAmount(balanceRaw, p) === raw)?.toString()
  const [custom, setCustom] = useState(isSol ? raw != null && !matched : false)
  const [text, setText] = useState(() => (custom && raw ? exactAmount(raw, selected.decimals) : ''))
  const sym = symbolOf(selected)

  const maxRaw = payable ?? toRawAmount(MAX_SOL, 9)
  const invalid = custom && text.trim().length > 0 && raw == null
  const usdValue = raw != null ? rawToUsd(raw, selected.decimals, selected.priceUsd) : null
  const empty = balanceKnown && payable === '0'

  const isDisabled = (value: number) => {
    // With nothing to spend, every preset is equally out of reach: the hint says so, and greying the
    // whole row just makes the sheet look broken.
    if (empty || payable == null) return false
    return isSol ? exceeds(toRawAmount(value, 9), payable) : false
  }

  const choose = (value: number) => {
    setCustom(false)
    onRaw(isSol ? toRawAmount(value, 9) : sellAmount(balanceRaw, value))
  }

  const openCustom = () => {
    setCustom(true)
    if (!text && raw) setText(exactAmount(raw, selected.decimals))
  }

  const useMax = () => {
    if (payable == null || payable === '0') return
    setCustom(true)
    setText(exactAmount(payable, selected.decimals))
    onRaw(payable)
  }

  const amountText = raw != null ? formatTokenAmount(raw, selected.decimals) : '0'
  const hintColor = hint?.tone === 'danger' ? danger : hint?.tone === 'warning' ? warning : muted

  return (
    <Surface variant="default" className="gap-3 rounded-3xl" style={{ padding: CARD_PAD }}>
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-semibold uppercase tracking-[1.5px] text-muted">You pay</Text>
        {balanceKnown ? (
          <Pressable
            onPress={useMax}
            disabled={empty}
            accessibilityRole="button"
            accessibilityLabel={`Pay the most you can: ${formatTokenAmount(payable ?? '0', selected.decimals)} ${sym}`}
            hitSlop={8}
            className="flex-row items-center gap-1.5"
          >
            <Text className="text-xs text-muted" style={NUMBERS}>
              Balance {formatTokenAmount(balanceRaw, selected.decimals)} {sym}
            </Text>
            {!empty ? <Text className="text-xs font-bold text-link">MAX</Text> : null}
          </Pressable>
        ) : loadingBalances ? (
          <Skeleton className="h-3.5 w-28 rounded" />
        ) : null}
      </View>

      <View>
        <View className="flex-row items-center justify-between gap-3">
          {custom ? (
            <TextInput
              autoFocus
              value={text}
              placeholder="0"
              placeholderTextColor={muted}
              keyboardType="decimal-pad"
              inputMode="decimal"
              returnKeyType="done"
              accessibilityLabel={`Amount of ${sym} to pay`}
              selectionColor={accent}
              onChangeText={(t) => {
                setText(t)
                onRaw(parseTokenAmount(t, selected.decimals, maxRaw))
              }}
              className={cn(
                'h-12 min-w-0 flex-1 p-0 font-display text-[34px] leading-10',
                invalid ? 'text-danger' : 'text-foreground',
              )}
              style={NUMBERS}
            />
          ) : (
            <Pressable
              onPress={openCustom}
              accessibilityRole="button"
              accessibilityLabel={`Amount to pay: ${amountText} ${sym}. Tap to type a different amount`}
              className="min-w-0 flex-1"
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className={cn(
                  'h-12 font-display text-[34px] leading-12',
                  raw == null ? 'text-muted' : 'text-foreground',
                )}
                style={NUMBERS}
              >
                {amountText}
              </Text>
            </Pressable>
          )}
          <View
            className="shrink-0 flex-row items-center gap-2 rounded-full bg-surface-secondary"
            style={{ paddingVertical: 6, paddingLeft: 6, paddingRight: 16 }}
          >
            <PayAvatar token={selected} />
            <Text numberOfLines={1} className="font-display-semibold text-base text-foreground">
              {sym}
            </Text>
          </View>
        </View>

        <Text className="h-4 text-[13px] text-muted" style={NUMBERS}>
          {usdValue != null ? `≈ ${money(usdValue)}` : ''}
        </Text>
      </View>

      {tokens.length > 1 ? (
        <View className="gap-2">
          <Text className="text-xs text-muted">Pay with</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={BLEED}
            contentContainerStyle={BLEED_CONTENT}
          >
            {tokens.map((t) => (
              <ChipButton
                key={t.mint}
                label={symbolOf(t)}
                selected={t.mint === selected.mint}
                onPress={() => onSelect(t.mint)}
                accessibilityLabel={`Pay with ${symbolOf(t)}`}
                leading={t.mint === SOL_MINT ? <SolanaMark size={14} /> : undefined}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={BLEED} contentContainerStyle={BLEED_CONTENT}>
        {(isSol ? BUY_AMOUNTS : PCTS).map((v) => (
          <ChipButton
            key={v}
            label={isSol ? `${v}` : v === 100 ? 'All' : `${v}%`}
            selected={!custom && matched === String(v)}
            disabled={isDisabled(v)}
            onPress={() => choose(v)}
            accessibilityLabel={isSol ? `Pay ${v} SOL` : `Pay ${v}% of your ${sym}`}
          />
        ))}
        <ChipButton
          label="Type an amount"
          iconOnly
          selected={custom}
          leading={<Ionicons name="keypad-outline" size={17} color={custom ? accentForeground : foreground} />}
          onPress={openCustom}
        />
      </ScrollView>

      {hint || invalid ? (
        <View className="flex-row items-start gap-1.5">
          {hint ? (
            <>
              <Ionicons
                name={hint.tone === 'muted' ? 'information-circle-outline' : 'alert-circle'}
                size={15}
                color={hintColor}
                style={{ marginTop: 1 }}
              />
              <Text className="flex-1 text-[13px] leading-4.5" style={{ color: hintColor }}>
                {hint.text}
              </Text>
            </>
          ) : invalid ? (
            <Text className="text-[13px] leading-4.5 text-danger">Enter an amount above 0 up to your balance.</Text>
          ) : null}
        </View>
      ) : null}
    </Surface>
  )
}
