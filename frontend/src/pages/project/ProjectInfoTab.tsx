import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useProjectInfo, useRefreshProjectInfo } from '@/api/projects'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Chip'
import { Icon, type IconName } from '@/components/ui/Icon'
import { Badge } from '@/components/ui/Bits'
import { Skeleton } from '@/components/ui/States'
import { fileSize, when } from '@/lib/format'
import { GROUP_COLORS, type ProjectDetail } from '@/types/api'
import { cn } from '@/lib/utils'

/** Data breve: "10 gen 2025". */
function day(iso: string | null, lang: string): string {
  return iso ? new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)) : '—'
}

/** Riquadro della scheda. */
function Card({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="card pad-l col" style={{ gap: 12 }}>
      <div className="row between">
        <h3 className="md">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  )
}

/** Scheda Info del Dettaglio progetto: descrizione, linguaggi, contributori e dettagli letti da GitHub. */
export function ProjectInfoTab({ project }: { project: ProjectDetail }) {
  const { t, i18n } = useTranslation()
  const [repoId, setRepoId] = useState<number | null>(null)
  const info = useProjectInfo(project.id, repoId, true)
  const refresh = useRefreshProjectInfo(project.id, repoId)
  const selector = project.repositories.length > 1 && (
    <Segmented
      full={false}
      value={String(repoId ?? project.repositories[0].id)}
      onChange={(v) => setRepoId(Number(v) === project.repositories[0].id ? null : Number(v))}
      options={project.repositories.map((r) => ({ value: String(r.id), label: `${r.name} · ${r.role ?? '—'}` }))}
    />
  )

  if (info.isPending) {
    return (
      <div className="two">
        <Skeleton className="h-[320px] rounded-2xl" />
        <Skeleton className="h-[320px] rounded-2xl" />
      </div>
    )
  }
  const d = info.data
  if (!d) return null

  const facts: [string, ReactNode][] = [
    [t('projectInfo.visibility'), d.visibility === 'public' ? t('project.public') : t('project.private')],
    [t('projectInfo.license'), d.license_name ?? t('projectInfo.noLicense')],
    [t('projectInfo.branch'), <span key="branch" className="mono">{d.default_branch}</span>],
    [t('projectInfo.created'), day(d.created_at, i18n.language)],
    [t('projectInfo.pushed'), when(d.pushed_at)],
    [t('projectInfo.size'), d.size_kb ? fileSize(d.size_kb * 1024) : '—'],
    [t('projectInfo.release'), d.release ? (
      <a key="release" href={d.release.html_url ?? d.html_url} target="_blank" rel="noreferrer" className="mono b acc" style={{ textDecoration: 'none' }}>
        {d.release.tag} <span className="muted" style={{ fontWeight: 400 }}>· {day(d.release.published_at, i18n.language)}</span>
      </a>
    ) : t('projectInfo.noRelease')],
  ]
  const numbers: [string, number, IconName][] = [
    [t('projectInfo.stars'), d.stars, 'star'],
    [t('projectInfo.forks'), d.forks, 'fork'],
    [t('projectInfo.watchers'), d.watchers, 'eye'],
    [t('projectInfo.openIssues'), d.open_issues, 'issue'],
  ]

  return (
    <div className="col" style={{ gap: 18 }}>
      {selector}
      {!d.available && (
        <div className="banner" style={{ background: 'var(--warn-bg)', color: 'var(--warn-fg)' }}>
          <Icon name="alert" size="s" />
          <span className="grow">{t('projectInfo.unavailable')}</span>
        </div>
      )}
      <div className="two">
        <div className="col" style={{ gap: 18 }}>
          <Card title={t('projectInfo.about')} right={<span className="muted xs">{t('projectInfo.fetched', { when: when(d.fetched_at) })}</span>}>
            <p className={cn('t2', !d.description && 'muted')} style={{ lineHeight: 1.6, margin: 0 }}>{d.description ?? t('projectInfo.noDescription')}</p>
            {d.homepage && /^https?:\/\//i.test(d.homepage) && (
              <a href={d.homepage} target="_blank" rel="noreferrer" className="row acc b" style={{ gap: 6, width: 'fit-content', textDecoration: 'none' }}>
                <Icon name="link" size="s" />
                {d.homepage.replace(/^https?:\/\//, '')}
              </a>
            )}
            {d.topics.length > 0 && (
              <div className="row wrap" style={{ gap: 6 }}>
                {d.topics.map((topic) => <Badge key={topic} tone="b-acc">{topic}</Badge>)}
              </div>
            )}
            <div className="row wrap" style={{ gap: 16 }}>
              {numbers.map(([label, value, icon]) => (
                <span key={label} className="row t2" style={{ gap: 6 }}>
                  <Icon name={icon} size="s" />
                  <b className="num">{value}</b> {label}
                </span>
              ))}
            </div>
          </Card>

          <Card title={t('projectInfo.languages')}>
            {d.languages.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>{t('projectInfo.noLanguages')}</p>
            ) : (
              <>
                <div className="langbar" aria-hidden="true">
                  {d.languages.map((l, i) => <span key={l.name} title={`${l.name} ${l.percent}%`} style={{ width: `${l.percent}%`, background: `var(--g-${GROUP_COLORS[i % GROUP_COLORS.length]})` }} />)}
                </div>
                <div className="row wrap" style={{ gap: 14 }}>
                  {d.languages.map((l, i) => (
                    <span key={l.name} className="row sm" style={{ gap: 6 }}>
                      <span className="dot" style={{ background: `var(--g-${GROUP_COLORS[i % GROUP_COLORS.length]})` }} />
                      {l.name} <span className="muted mono">{l.percent.toLocaleString(i18n.language)}%</span>
                    </span>
                  ))}
                </div>
              </>
            )}
          </Card>

          <Card title={t('projectInfo.contributors', { count: d.contributors_count })}>
            {d.contributors.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>{t('projectInfo.noContributors')}</p>
            ) : (
              d.contributors.map((c) => (
                <a key={c.login} href={c.html_url ?? undefined} target="_blank" rel="noreferrer" className="row" style={{ color: 'inherit', textDecoration: 'none' }}>
                  {c.avatar_url ? <img src={c.avatar_url} alt="" style={{ width: 28, height: 28, borderRadius: '50%' }} loading="lazy" /> : <span className={cn('av', c.login === 'dependabot[bot]' && 'bot')} style={{ width: 28, height: 28, fontSize: 11 }}>{c.login.slice(0, 2).toUpperCase()}</span>}
                  <span className="grow b">{c.login}</span>
                  <span className="muted mono sm">{c.contributions}</span>
                </a>
              ))
            )}
          </Card>
        </div>

        <div className="col" style={{ gap: 18 }}>
          <div className="card list gi">
            {facts.map(([label, value]) => (
              <div key={label} className="item tight" style={{ cursor: 'default' }}>
                <span className="grow muted">{label}</span>
                <span className="b" style={{ textAlign: 'right' }}>{value}</span>
              </div>
            ))}
          </div>
          {(d.archived || d.is_fork || d.is_template) && (
            <div className="row wrap" style={{ gap: 6 }}>
              {d.archived && <Badge tone="b-warn">{t('projectInfo.archived')}</Badge>}
              {d.is_fork && <Badge>{t('projectInfo.fork')}</Badge>}
              {d.is_template && <Badge>{t('projectInfo.template')}</Badge>}
            </div>
          )}
          <div className="row wrap" style={{ gap: 8 }}>
            <a className="btn grow" href={d.html_url} target="_blank" rel="noreferrer">
              <Icon name="ext" size="s" />
              {t('projectInfo.openGitHub')}
            </a>
            <Button
              className={cn(refresh.isPending && 'syncing')}
              onClick={() => refresh.mutate(undefined, { onSuccess: () => toast.success(t('projectInfo.refreshed')), onError: (e) => toast.error(errorMessage(e, t('common.genericError'))) })}
              disabled={refresh.isPending}
              aria-label={t('projectInfo.refresh')}
            >
              <Icon name="sync" size="s" />
              {t('projectInfo.refresh')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
