import { useNavigate } from 'react-router-dom'

/** Torna alla pagina precedente; se la pagina è stata aperta da un link diretto, va alla destinazione di riserva. */
export function useBack(fallback = '/') {
  const navigate = useNavigate()
  return () => {
    if ((window.history.state as { idx?: number } | null)?.idx) navigate(-1)
    else navigate(fallback)
  }
}
