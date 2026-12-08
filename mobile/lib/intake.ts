import { extractTextFromImage, isSupported } from 'expo-text-extractor'
import { api } from './api'
import { extractCandidates, normaliseOcr } from './extract'
import type { Candidate } from './types'

export interface IntakeInput {
  text?: string | null
  imageUri?: string | null
}

export interface IntakeResult {
  candidates: Candidate[]
  sourceText: string
  usedOcr: boolean
}

/** Shared text / link / screenshot → token candidates (best liquidity first). */
export async function runIntake({ text, imageUri }: IntakeInput): Promise<IntakeResult> {
  let sourceText = text ?? ''
  let usedOcr = false
  if (imageUri) {
    if (!isSupported) throw new Error('Text recognition is not available on this device.')
    const uri = imageUri.startsWith('file://') || imageUri.startsWith('content://') ? imageUri : `file://${imageUri}`
    const lines = await extractTextFromImage(uri)
    sourceText = [sourceText, normaliseOcr(lines)].filter(Boolean).join('\n')
    usedOcr = true
  }
  const { addresses, cashtags } = extractCandidates(sourceText)
  if (!addresses.length && !cashtags.length) {
    return { candidates: [], sourceText, usedOcr }
  }
  const candidates = await api.resolve(addresses, addresses.length ? undefined : cashtags[0])
  return { candidates, sourceText, usedOcr }
}
