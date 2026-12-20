import type { GroupSummary } from '@/types/api'
import { cn } from '@/lib/utils'

/** Tag di un progetto come pillole colorate (colore scelto in Impostazioni › Tag). */
export function TagPills({ tags, className, size = 'md' }: { tags: GroupSummary[] | undefined; className?: string; size?: 'sm' | 'md' }) {
  if (!tags || tags.length === 0) return null
  return (
    <ul className={cn('m-0 flex list-none flex-wrap gap-1.5 p-0', className)}>
      {tags.map((tag) => (
        <li
          key={tag.id}
          className={cn('rounded-full font-bold', size === 'sm' ? 'px-2 py-px text-[11px]' : 'px-2.5 py-0.5 text-xs')}
          style={{ background: `var(--g-${tag.color}-bg)`, color: `var(--g-${tag.color}-fg)`, border: `1.5px solid var(--g-${tag.color})` }}
        >
          {tag.name}
        </li>
      ))}
    </ul>
  )
}
