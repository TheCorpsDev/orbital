import { create } from 'zustand'

/** Preferenza di tema scelta in Impostazioni › Aspetto. */
export type ThemePreference = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'orbital-theme'

/** Sfondo della pagina (--bg) per tema: è anche il colore della status bar. */
const THEME_COLORS = { light: '#EEF1F6', dark: '#07090E' } as const
const media = window.matchMedia('(prefers-color-scheme: dark)')

function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  } catch {
    // localStorage può non essere disponibile (navigazione privata).
  }
  return 'system'
}

/** Applica la classe .dark su <html> e aggiorna il theme-color della PWA. */
function apply(preference: ThemePreference) {
  const dark = preference === 'dark' || (preference === 'system' && media.matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[dark ? 'dark' : 'light'])
}

interface ThemeState {
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
}

export const useTheme = create<ThemeState>((set) => ({
  preference: readPreference(),
  setPreference: (preference) => {
    try {
      localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      // Ignorato: il tema resta valido per la sessione corrente.
    }
    apply(preference)
    set({ preference })
  },
}))

// Con "Come il sistema" il tema segue il cambio giorno/notte del dispositivo.
media.addEventListener('change', () => apply(useTheme.getState().preference))
apply(useTheme.getState().preference)
