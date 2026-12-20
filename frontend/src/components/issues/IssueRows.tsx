import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { EmptyState } from '@/components/ui/States'
import { when } from '@/lib/format'
import { projectColor } from '@/lib/projectColor'
import { useTaskDialog } from '@/stores/taskDialog'
import type { Issue } from '@/types/api'

/** Elenco di issue: titolo, progetto, etichette e «Converti in task» o il task già collegato. */
export function IssueRows({ issues }: { issues: Issue[] }) {
  const { t } = useTranslation()
  const openNew = useTaskDialog((s) => s.openNew)
  const openTask = useTaskDialog((s) => s.openTask)
  if (!issues.length) {
    return (
      <div className="card">
        <EmptyState icon="issue" title={t('issues.empty')} />
      </div>
    )
  }
  return (
    <div className="card list gi">
      {issues.map((i) => (
        <div key={i.id} className="item" style={{ alignItems: 'flex-start', padding: '16px 18px', cursor: 'default', flexWrap: 'wrap' }}>
          <Icon name="issue" className="c-ok" style={{ marginTop: 2 }} />
          <div className="col grow" style={{ gap: 6, minWidth: 200 }}>
            <span className="md">{i.title}</span>
            <div className="row wrap muted sm" style={{ gap: 8 }}>
              {i.repository ? <ProjectTile name={i.repository.project?.name ?? i.repository.name} color={projectColor(i.repository)} logo={i.repository.logo_url} size={18} radius={5} /> : null}
              <span>
                {i.repository?.project?.name ?? i.repository?.name} · {t('issues.meta', { number: i.number, author: i.author ?? '—', when: when(i.opened_at), comments: i.comments_count })}
              </span>
              {i.labels.map((l) => (
                <Badge key={l} tone={l === 'bug' ? 'b-fail' : ''}>{l}</Badge>
              ))}
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {i.task ? (
              <button type="button" className="badge b-acc" style={{ border: 0, cursor: 'pointer', height: 30 }} onClick={() => openTask(i.task!.id)}>
                <Icon name="board" />
                {t('issues.task', { title: i.task.title })}
              </button>
            ) : (
              <Button size="sm" onClick={() => openNew({ project_id: i.repository?.project_id, issue_id: i.id, title: i.title, type: i.labels.includes('bug') ? 'fix' : 'feature' })}>
                <Icon name="plus" size="s" />
                {t('issues.toTask')}
              </Button>
            )}
            <a className="ibtn q" href={i.html_url} target="_blank" rel="noreferrer" aria-label={t('issues.openGitHub')}>
              <Icon name="ext" size="s" />
            </a>
          </div>
        </div>
      ))}
    </div>
  )
}
