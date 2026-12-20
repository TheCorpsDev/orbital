import { splitLinks } from '@/lib/url'

/** Testo libero con i link evidenziati, che si aprono in una nuova scheda. */
export function LinkedText({ text }: { text: string | null }) {
  return splitLinks(text ?? '').map((p, i) => (p.href ? <a key={i} className="tlink" href={p.href} target="_blank" rel="noopener noreferrer">{p.text}</a> : p.text))
}
