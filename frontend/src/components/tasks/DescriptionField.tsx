import { useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { splitLinks } from '@/lib/url'
import { LinkedText } from './LinkedText'

/**
 * Descrizione del task. Un campo di testo non può avere parti cliccabili: quando non si sta scrivendo e c'è almeno
 * un link, lo stesso riquadro mostra il testo con i link apribili; un clic sul resto torna alla modifica.
 */
export function DescriptionField({ id, label, value, placeholder, onChange }: { id: string; label: string; value: string; placeholder: string; onChange: (value: string) => void }) {
  const [editing, setEditing] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)
  const hasLinks = splitLinks(value).some((p) => p.href)

  /** Passa alla modifica col cursore e lo scorrimento dov'erano. Il focus va dato nello stesso gesto, o iOS non apre la tastiera. */
  const edit = (caret: number, scrollTop: number) => {
    flushSync(() => setEditing(true))
    area.current?.focus()
    area.current?.setSelectionRange(caret, caret)
    if (area.current) area.current.scrollTop = scrollTop
  }

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget
    const selection = window.getSelection()
    // Il link si apre; chi sta selezionando del testo per copiarlo resta in lettura.
    if ((e.target as Element).closest('a') || (selection && !selection.isCollapsed)) return
    let caret = value.length
    if (selection?.anchorNode && box.contains(selection.anchorNode)) {
      const before = document.createRange()
      before.setStart(box, 0)
      before.setEnd(selection.anchorNode, selection.anchorOffset)
      caret = before.toString().length
    }
    edit(caret, box.scrollTop)
  }

  if (!editing && hasLinks) {
    return (
      <div
        id={id}
        role="group"
        aria-label={label}
        tabIndex={0}
        className="field richdesc"
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.target !== e.currentTarget) return
          e.preventDefault()
          edit(value.length, e.currentTarget.scrollTop)
        }}
      >
        <LinkedText text={value} />
      </div>
    )
  }

  return (
    <textarea
      ref={area}
      id={id}
      className="field"
      rows={4}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onFocus={() => setEditing(true)}
      // Si decide a focus spostato: togliere il campo durante l'uscita farebbe perdere il Tab alla finestra.
      // Cambiando scheda il campo resta quello attivo, e al ritorno si continua a scrivere.
      onBlur={() => setTimeout(() => setEditing(document.activeElement === area.current))}
    />
  )
}
