import { useEffect, useState } from 'react'

/** Millisecondi da adesso alla prossima mezzanotte locale. */
function msToMidnight(): number {
  const now = new Date()
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return midnight.getTime() - now.getTime()
}

/**
 * Data di oggi (`Date.toDateString()`), letta fuori dal render e aggiornata a mezzanotte:
 * i conteggi «di oggi» restano giusti anche con la pagina aperta oltre la fine della giornata.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => new Date().toDateString())

  useEffect(() => {
    const timer = window.setTimeout(() => setToday(new Date().toDateString()), msToMidnight() + 1000)
    return () => window.clearTimeout(timer)
  }, [today])

  return today
}
