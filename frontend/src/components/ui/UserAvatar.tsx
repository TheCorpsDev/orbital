import { useState } from 'react'
import { initialOf } from '@/lib/utils'
import type { User } from '@/types/api'

/**
 * Contenuto del cerchio `.av` dell'utente: la foto del profilo GitHub e, se manca o non si carica, l'iniziale.
 * Il cerchio (dimensioni e gradiente di riserva) resta all'elemento che lo contiene.
 */
export function UserAvatar({ user }: { user: User | null | undefined }) {
  const [failed, setFailed] = useState<string | null>(null)
  const src = user?.avatar_url ?? null
  if (src && failed !== src) {
    return <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(src)} />
  }
  return <>{initialOf(user?.login ?? user?.name)}</>
}
