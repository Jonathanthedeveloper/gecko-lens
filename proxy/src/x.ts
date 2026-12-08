// Shared X (Twitter) post links → post text, via X's public oEmbed endpoint (no key needed).
// Links inside the post come back as t.co short links; we expand a few, because the contract
// address is often only in a pump.fun / DexScreener URL.

export const X_STATUS_URL = /https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/status(?:es)?\/(\d{1,20})/i
const TCO = /https:\/\/t\.co\/[A-Za-z0-9]+/g
const MAX_LINKS = 3

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&mdash;': '—', '&nbsp;': ' ' }

/** Pulls the post body out of oEmbed HTML: the first <p>…</p>, with tags stripped and entities decoded. */
export function oembedHtmlToText(html: string): { text: string; links: string[] } {
  const p = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ''
  const links = [...p.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => h.startsWith('https://t.co/'))
  const text = p
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<a[^>]*>([\s\S]*?)<\/a>/gi, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|mdash|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .trim()
  return { text, links: [...new Set([...links, ...(text.match(TCO) ?? [])])] }
}

async function expand(short: string): Promise<string | null> {
  try {
    const res = await fetch(short, { method: 'HEAD', redirect: 'manual' })
    return res.headers.get('location')
  } catch {
    return null
  }
}

export async function xPostText(url: string): Promise<{ text: string; author: string | null } | null> {
  const match = url.match(X_STATUS_URL)
  if (!match) return null
  const canonical = `https://x.com/i/status/${match[1]}`
  const res = await fetch(`https://publish.twitter.com/oembed?omit_script=true&dnt=true&url=${encodeURIComponent(canonical)}`, {
    redirect: 'follow',
  })
  if (!res.ok) return null
  const body = (await res.json()) as { html?: string; author_name?: string }
  const { text, links } = oembedHtmlToText(body.html ?? '')
  const expanded = (await Promise.all(links.slice(0, MAX_LINKS).map(expand))).filter((l): l is string => !!l)
  return { text: [text, ...expanded].join('\n'), author: body.author_name ?? null }
}
