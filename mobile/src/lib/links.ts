// Pure helpers for links that open Gecko Lens (no React Native imports, so they can be unit tested).

const MINT = '[1-9A-HJ-NP-Za-km-z]{32,44}'
const SHARED_TOKEN = new RegExp(`^(?:https?://[^/]+)?/t/(${MINT})/?(?:[?#].*)?$`)

/** `https://<worker>/t/<mint>` (a shared verdict link) or `/t/<mint>` → the in-app route `/token/<mint>`, else null. */
export function tokenRouteFromLink(path: string): string | null {
  const m = path.trim().match(SHARED_TOKEN)
  return m ? `/token/${m[1]}` : null
}

/** The public link to a token's verdict page, for sharing. */
export function shareLink(apiUrl: string, mint: string): string {
  return `${apiUrl.replace(/\/$/, '')}/t/${mint}`
}
