import type { IconName } from './Icon'
import type { Outcome, ProjectCi, TaskPriority } from '@/types/api'

/** Aspetto di ogni stato della CI: tono del badge, icona, pallino e colore del testo. */
export const CI_LOOK: Record<ProjectCi | Outcome, { tone: string; icon: IconName; dot: string; text: string }> = {
  ok: { tone: 'b-ok', icon: 'checkc', dot: 'd-ok', text: 'c-ok' },
  fail: { tone: 'b-fail', icon: 'xc', dot: 'd-fail', text: 'c-fail' },
  run: { tone: 'b-warn', icon: 'loader', dot: 'd-warn', text: 'c-warn' },
  skip: { tone: '', icon: 'skip', dot: '', text: 'muted' },
  none: { tone: '', icon: 'clock', dot: '', text: 'muted' },
}

/** Pallino del colore di una priorità. */
export const PRIO_DOT: Record<TaskPriority, string> = { high: 'd-fail', medium: 'd-warn', low: 'd-ok' }
