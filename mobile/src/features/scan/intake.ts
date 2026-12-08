import { extractTextFromImage, isSupported } from 'expo-text-extractor'
import { api } from '@/lib/api'
import { extractCandidates, normaliseOcr } from './extract'

import type { IntakeInput, IntakeResult } from './types'

const X_STATUS_URL = /https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/status(?:es)?\/\d{1,20}/i

/** Shared text / link / screenshot → token candidates (best liquidity first). */
export async function runIntake({ text, imageUri }: IntakeInput): Promise<IntakeResult> {
  let sourceText = text ?? ''
  let usedOcr = false
  if (imageUri) {
    if (!isSupported) throw new Error('Text recognition is not available on this device.')
    const uri = imageUri.startsWith('file://') || imageUri.startsWith('content://') ? imageUri : `file://${imageUri}`
    let lines: string[]
    try {
      lines = await extractTextFromImage(uri)
    } catch (e) {
      throw new Error(
        `Couldn't read text from that image (${(e as Error).message || 'OCR failed'}). Try a sharper screenshot or paste the address.`,
      )
    }
    sourceText = [sourceText, normaliseOcr(lines)].filter(Boolean).join('\n')
    usedOcr = true
  }
  // A shared X post is usually just a link: fetch the post text (and its expanded links) first.
  const xLink = sourceText.match(X_STATUS_URL)?.[0]
  if (xLink) {
    const post = await api.xPost(xLink).catch(() => null)
    if (post) sourceText = `${sourceText}\n${post.text}`
  }
  const { addresses, cashtags } = extractCandidates(sourceText)
  if (!addresses.length && !cashtags.length) {
    return { candidates: [], sourceText, usedOcr }
  }
  const candidates = await api.resolve(addresses, addresses.length ? undefined : cashtags[0])
  return { candidates, sourceText, usedOcr }
}
