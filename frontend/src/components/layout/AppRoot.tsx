import { useState, type ReactNode } from 'react'
import { OverlayContext } from './overlayContext'
import { useLayout, useNarrow } from '@/hooks/useLayout'
import { usePreferences } from '@/stores/preferences'
import { cn } from '@/lib/utils'

/**
 * Radice visiva di ogni schermata: sfondo "parete" con i riflessi colorati, classi di layout
 * (`lay-phone`, `lay-tablet`, `lay-desktop`, `lay-narrow`) e preferenze (densità, meno vetro).
 */
export function AppRoot({ children, className }: { children: ReactNode; className?: string }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const layout = useLayout()
  const narrow = useNarrow()
  const density = usePreferences((s) => s.density)
  const reduceGlass = usePreferences((s) => s.reduceGlass)
  return (
    <OverlayContext.Provider value={el}>
      <div ref={setEl} className={cn('app oa', `lay-${layout}`, narrow && 'lay-narrow', density === 'compact' && 'dense', reduceGlass && 'noglass', className)}>
        <div className="wall" aria-hidden="true" />
        {children}
      </div>
    </OverlayContext.Provider>
  )
}
