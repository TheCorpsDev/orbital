import { create } from 'zustand'

const STORAGE_KEY = 'orbital-token'

/** Legge il token: prima quello ricordato (localStorage), poi quello della sola sessione. */
function readToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

interface AuthState {
  /** Token Sanctum dell'utente, null se non autenticato. */
  token: string | null
  /**
   * Salva o cancella il token. Con `remember` false resta solo per la sessione del browser
   * (casella "Ricordami" non spuntata).
   */
  setToken: (token: string | null, remember?: boolean) => void
}

/** Token di accesso dell'unico account autorizzato. */
export const useAuth = create<AuthState>((set) => ({
  token: readToken(),
  setToken: (token, remember = true) => {
    try {
      localStorage.removeItem(STORAGE_KEY)
      sessionStorage.removeItem(STORAGE_KEY)
      if (token) (remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, token)
    } catch {
      // Senza storage il token vale solo finché la pagina resta aperta.
    }
    // Uscendo si svuota anche la cache offline delle risposte API: non deve restare nulla dell'account.
    if (!token && typeof caches !== 'undefined') void caches.delete('orbital-api').catch(() => undefined)
    set({ token })
  },
}))
