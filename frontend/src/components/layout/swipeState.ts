/** Istante dell'ultimo cambio pagina fatto con il gesto (0 = mai). */
let markedAt = 0

/** Segna che la prossima pagina nasce da un gesto: sul telefono entra senza animazioni. */
export function markSwipeNavigation(): void {
  markedAt = performance.now()
}

/** Vero se la pagina si apre subito dopo un gesto: lo scorrimento ha già dato il movimento, niente animazioni. */
export function isSwipeNavigation(): boolean {
  return markedAt > 0 && performance.now() - markedAt < 900
}
