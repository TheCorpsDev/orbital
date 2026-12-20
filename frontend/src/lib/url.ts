/** Vero solo per indirizzi http(s) assoluti: gli altri sono percorsi interni dell'app o schemi non ammessi. */
export function isWebUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}

/** Pezzo di un testo: `href` c'è solo se il pezzo è un link. */
export interface TextPart {
  text: string
  href?: string
}

/** Toglie dalla coda del link la punteggiatura della frase e le parentesi che non si aprono dentro il link. */
function trimLink(link: string): string {
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' }
  let end = link.length
  while (end > 0) {
    const last = link[end - 1]
    const open = pairs[last]
    const body = link.slice(0, end)
    if (!/[.,;:!?*`»”’]/.test(last) && !(open && body.split(last).length > body.split(open).length)) break
    end -= 1
  }
  return link.slice(0, end)
}

/** Divide un testo libero in parti semplici e link (http, https o «www.»): riunite ridanno il testo di partenza. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = []
  let from = 0
  for (const match of text.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"]+/gi)) {
    const link = trimLink(match[0])
    const href = /^www\./i.test(link) ? `https://${link}` : link
    // Un prefisso senza indirizzo («https://» o «www.» da soli) resta testo.
    if (!isWebUrl(href) || /^(?:https?:\/\/|www)$/i.test(link)) continue
    if (match.index > from) parts.push({ text: text.slice(from, match.index) })
    parts.push({ text: link, href })
    from = match.index + link.length
  }
  if (from < text.length) parts.push({ text: text.slice(from) })
  return parts
}
