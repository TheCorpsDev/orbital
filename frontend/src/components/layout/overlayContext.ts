import { createContext, useContext } from 'react'

export const OverlayContext = createContext<HTMLElement | null>(null)

/**
 * Elemento dentro `.app` dove vanno montati menu, finestre e fogli (portali Radix):
 * così ereditano token, caratteri e selettori del design come il resto dell'app.
 */
export function useOverlayContainer(): HTMLElement | undefined {
  return useContext(OverlayContext) ?? undefined
}
