import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useIssues } from '@/api/issues'
import { useOverview } from '@/api/projects'
import { IssueRows } from '@/components/issues/IssueRows'
import { Screen } from '@/components/layout/Screen'
import { Segmented } from '@/components/ui/Chip'
import { DropdownButton } from '@/components/ui/Menu'
import { Pagination } from '@/components/ui/Pagination'
import { RowsSkeleton } from '@/components/ui/States'
import { LIST_PAGE_SIZE as PAGE_SIZE } from '@/lib/pagination'
import { useFilters } from '@/stores/filters'
import type { Issue } from '@/types/api'

type Sort = 'recent' | 'commented' | 'oldest'

/** Issue aperte di tutti i progetti, con filtri per progetto, senza task e ordinamento. */
export function IssuesPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const groupIds = useFilters((s) => s.groupIds)
  const [freeOnly, setFreeOnly] = useState(false)
  const [projectId, setProjectId] = useState<number>(params.get('progetto') ? Number(params.get('progetto')) : 0)
  const [sort, setSort] = useState<Sort>('recent')
  const [page, setPage] = useState(1)
  const issues = useIssues({ groupId: groupIds.length === 1 ? groupIds[0] : undefined, projectId: projectId || undefined })
  const overview = useOverview()

  const all = issues.data ?? []
  const free = all.filter((i) => !i.task)
  const sorted = (list: Issue[]) =>
    [...list].sort((a, b) =>
      sort === 'commented' ? b.comments_count - a.comments_count : sort === 'oldest' ? (a.opened_at ?? '').localeCompare(b.opened_at ?? '') : (b.updated_at ?? '').localeCompare(a.updated_at ?? ''),
    )
  const visible = sorted(freeOnly ? free : all)
  const current = Math.min(page, Math.max(1, Math.ceil(visible.length / PAGE_SIZE)))
  const pageItems = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const projects = overview.data?.projects ?? []
  const sorts: [Sort, string][] = [['recent', t('issues.recent')], ['commented', t('issues.commented')], ['oldest', t('issues.oldest')]]

  return (
    <Screen
      title={t('issues.title')}
      sub={t('issues.subtitle', { count: all.length, unlinked: free.length })}
      backTo="/"
      backLabel={t('nav.today')}
      actions={
        <>
          <Segmented
            full={false}
            value={freeOnly ? 'free' : 'all'}
            onChange={(v) => {
              setFreeOnly(v === 'free')
              setPage(1)
            }}
            options={[
              { value: 'all', label: t('issues.all'), count: all.length },
              { value: 'free', label: t('issues.withoutTask'), count: free.length },
            ]}
          />
          <DropdownButton
            chip={false}
            label={projectId ? `${t('issues.project')}: ${projects.find((p) => p.id === projectId)?.name ?? ''}` : t('issues.projectAll')}
            items={[{ label: t('issues.allF'), on: !projectId, onSelect: () => { setProjectId(0); setPage(1) } }, ...projects.map((p) => ({ label: p.name, on: projectId === p.id, onSelect: () => { setProjectId(p.id); setPage(1) } }))]}
          />
          <DropdownButton chip={false} icon="sort" label={sorts.find((s) => s[0] === sort)![1]} items={sorts.map(([v, l]) => ({ label: l, on: sort === v, onSelect: () => setSort(v) }))} />
        </>
      }
    >
      {issues.isPending ? (
        <div className="card gi"><RowsSkeleton rows={6} /></div>
      ) : (
        <IssueRows issues={pageItems} />
      )}
      <Pagination total={visible.length} page={current} pageSize={PAGE_SIZE} onPage={setPage} />
    </Screen>
  )
}
