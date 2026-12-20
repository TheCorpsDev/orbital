import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useOverview } from '@/api/projects'
import { useLinkUptimeMonitor, useUptimeKuma, useUptimeMonitors } from '@/api/uptime'
import { Section } from '@/components/layout/Screen'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { DropdownButton, type MenuItem } from '@/components/ui/Menu'
import { ServiceRow } from '@/components/uptime/Uptime'
import { UPTIME_LOOK, uptimeTarget } from '@/components/uptime/uptimeUtils'
import { cn } from '@/lib/utils'
import { when } from '@/lib/format'
import type { ProjectDetail, UptimeMonitor } from '@/types/api'

/** Lettere e cifre minuscole, per confrontare nomi di progetti, monitor e indirizzi. */
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Il monitor sembra del progetto? Il nome del progetto compare nel nome o nell'indirizzo del monitor. */
function looksLike(m: UptimeMonitor, project: ProjectDetail): boolean {
  const name = slug(project.name)
  return name.length >= 3 && (slug(m.name).includes(name) || slug(m.url ?? m.hostname ?? '').includes(name))
}

/** Riquadro «Servizi» nella Panoramica del progetto (solo con Uptime Kuma collegato). */
export function ServicesCard({ project, onManage }: { project: ProjectDetail; onManage: () => void }) {
  const { t } = useTranslation()
  const kuma = useUptimeKuma()
  const monitors = useUptimeMonitors(project.id)
  if (!kuma.data?.configured) return null
  const list = monitors.data ?? []
  return (
    <div className="card col gi">
      <div className="row between" style={{ padding: '14px 16px 8px', gap: 10, flexWrap: 'wrap' }}>
        <div className="row" style={{ gap: 10, minWidth: 0 }}>
          <h3 className="md">{t('uptime.services')}</h3>
          <span className="muted sm ellipsis">{t('uptime.readAt', { when: when(kuma.data.checked_at) })}</span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {list.length ? <Button size="sm" variant="ghost" className="acc" onClick={onManage}>{t('uptime.manage')}</Button> : null}
          {kuma.data.url ? (
            <a className="btn btn-sm" href={kuma.data.url} target="_blank" rel="noreferrer">
              <Icon name="ext" size="s" />
              Uptime Kuma
            </a>
          ) : null}
        </div>
      </div>
      <div className="list" style={{ borderTop: '1px solid var(--line)' }}>
        {list.length ? (
          list.map((m) => <ServiceRow key={m.id} m={m} />)
        ) : (
          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap', gap: 12 }}>
            <span className="badge" style={{ width: 34, height: 34, padding: 0, justifyContent: 'center', borderRadius: 10, flex: 'none' }}>
              <Icon name="globe" />
            </span>
            <div className="col grow" style={{ minWidth: 200 }}>
              <span className="b">{t('uptime.noServices')}</span>
              <span className="muted sm">{t('uptime.noServicesHint')}</span>
            </div>
            <Button size="sm" onClick={onManage}>
              <Icon name="link" size="s" />
              {t('uptime.linkMonitor')}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Sezione «Servizi monitorati» nelle impostazioni del progetto: monitor collegati e menu per collegarne altri. */
export function ServicesSettings({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const kuma = useUptimeKuma()
  const all = useUptimeMonitors()
  const overview = useOverview()
  const link = useLinkUptimeMonitor()
  if (!kuma.data?.configured) return null

  const monitors = all.data ?? []
  const mine = monitors.filter((m) => m.project_id === project.id)
  const projectName = (id: number | null) => overview.data?.projects.find((p) => p.id === id)?.name
  const free = monitors.filter((m) => m.project_id === null).sort((a, b) => Number(looksLike(b, project)) - Number(looksLike(a, project)))
  const others = monitors.filter((m) => m.project_id !== null && m.project_id !== project.id && !m.missing)
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const setProject = (m: UptimeMonitor, projectId: number | null) =>
    link.mutate({ id: m.id, projectId }, { onSuccess: () => toast.success(projectId ? t('uptime.linked', { name: m.name }) : t('uptime.unlinked', { name: m.name })), onError })

  const items: MenuItem[] = [
    ...(free.length ? [{ header: t('uptime.notLinked') }] : []),
    ...free.map((m) => ({ label: m.name, hint: looksLike(m, project) ? `${uptimeTarget(m, true)} · ${t('uptime.suggestedShort')}` : uptimeTarget(m, true), dot: UPTIME_LOOK[m.status].dot, onSelect: () => setProject(m, project.id) })),
    ...(others.length ? (['-', { header: t('uptime.linkedElsewhere') }] as MenuItem[]) : []),
    ...others.map((m) => ({ label: m.name, hint: t('uptime.inProject', { project: projectName(m.project_id) ?? '—' }), dot: UPTIME_LOOK[m.status].dot, onSelect: () => setProject(m, project.id) })),
  ]
  const suggested = free.find((m) => looksLike(m, project))

  return (
    <Section title={t('uptime.monitoredServices')} action={<Button size="sm" variant="ghost" className="acc" onClick={() => navigate('/impostazioni/uptime')}>Uptime Kuma</Button>}>
      <div className="card list gi">
        {mine.map((m) => (
          <div key={m.id} className="item" style={{ cursor: 'default' }}>
            <span className={cn('dot', UPTIME_LOOK[m.status].dot)} />
            <div className="col grow" style={{ minWidth: 0 }}>
              <span className="b ellipsis">{m.name}</span>
              <span className="muted sm mono ellipsis">{m.missing ? t('uptime.missing') : uptimeTarget(m, true)}</span>
            </div>
            <Button size="sm" variant="ghost" disabled={link.isPending} onClick={() => setProject(m, null)}>{t('uptime.unlink')}</Button>
          </div>
        ))}
        {suggested && !mine.length ? (
          <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
            <Icon name="spark" className="acc" />
            <div className="col grow" style={{ minWidth: 180 }}>
              <span className="b">{t('uptime.suggested', { name: suggested.name })}</span>
              <span className="muted sm mono ellipsis">{uptimeTarget(suggested, true)}</span>
            </div>
            <Button size="sm" variant="primary" disabled={link.isPending} onClick={() => setProject(suggested, project.id)}>{t('uptime.link')}</Button>
          </div>
        ) : null}
        <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
          <div className="col grow" style={{ minWidth: 180 }}>
            <span className="b">{mine.length ? t('uptime.linkAnother') : t('uptime.linkMonitor')}</span>
            <span className="muted sm">{t('uptime.linkHint')}</span>
          </div>
          {items.length ? <DropdownButton label={t('uptime.choose')} icon="link" align="end" width={300} items={items} /> : <span className="muted sm">{t('uptime.noFreeMonitors')}</span>}
        </div>
      </div>
    </Section>
  )
}
