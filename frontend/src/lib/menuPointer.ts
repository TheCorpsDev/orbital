import type { PointerEvent } from 'react'

/**
 * Radix apre il menu alla pressione sul pulsante e, se il rilascio avviene sopra una voce, la clicca da solo:
 * nei filtri un semplice clic sul pulsante sceglieva (o toglieva) la voce finita sotto il puntatore.
 * Annullando il rilascio restano solo i clic veri, iniziati e finiti sulla voce.
 */
export const ignoreReleaseSelect = (event: PointerEvent) => event.preventDefault()
