import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useCompleteOnboarding } from '@/api/auth'
import { useConnectInstallation, useGitHubApp } from '@/api/github'
import { useGroups } from '@/api/groups'
import { useRepositories, useSaveSelection } from '@/api/repositories'
import { OrbitalTile } from '@/components/brand/OrbitalMark'
import { GroupEditor } from '@/components/groups/GroupEditor'
import { GroupsManager } from '@/components/groups/GroupsManager'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { buttonVariants } from '@/components/ui/buttonVariants'
import { Icon } from '@/components/ui/Icon'
import { SelectMenu } from '@/components/ui/SelectMenu'
import { Banner, RowsSkeleton } from '@/components/ui/States'
import type { Repository } from '@/types/api'
import { relativeTime } from '@/lib/time'
import { cn } from '@/lib/utils'

type Choice = { on: boolean; groups: number[] }

const ONE_YEAR_MS = 365 * 24 * 3600 * 1000

/** Scelta iniziale: si seguono i repository attivi nell'ultimo anno e non archiviati. */
function defaultChoice(repo: Repository, anyFollowed: boolean): Choice {
  const recent = repo.pushed_at ? Date.now() - new Date(repo.pushed_at).getTime() < ONE_YEAR_MS : false
  return {
    on: anyFollowed ? repo.is_followed : recent && !repo.is_archived,
    groups: repo.groups.map((g) => g.id),
  }
}

/** Indicatore dei quattro passaggi del primo avvio. */
function Steps({ current }: { current: number }) {
  const { t } = useTranslation()
  const steps = [
    [t('onboarding.stepGitHub'), current > 0 ? t('onboarding.stepGitHubDone') : t('onboarding.stepGitHubHint')],
    [t('onboarding.stepRepos'), t('onboarding.stepReposHint')],
    [t('onboarding.stepGroups'), t('onboarding.stepGroupsHint')],
    [t('onboarding.stepNotifications'), t('onboarding.stepNotificationsHint')],
  ]
  return (
    <ol aria-label={t('onboarding.steps')} className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2.5 p-0">
      {steps.map(([label, hint], i) => {
        const state = i < current ? 'done' : i === current ? 'now' : 'next'
        return (
          <li
            key={label}
            aria-current={state === 'now' ? 'step' : undefined}
            className={cn(
              'flex items-center gap-2.5 rounded-xl border px-3.5 py-3',
              state === 'now' ? 'border-accent bg-accent-soft' : 'border-line bg-surface',
            )}
          >
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold',
                state === 'done' && 'bg-ok text-white',
                state === 'now' && 'bg-accent text-white',
                state === 'next' && 'bg-inset text-muted',
              )}
            >
              {state === 'done' ? '✓' : i + 1}
            </span>
            <span className="flex flex-col">
              <span className="font-extrabold">{label}</span>
              <span className="text-xs text-muted">{hint}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** Passaggio 1: installazione della GitHub App. */
function ConnectStep({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation()
  const app = useGitHubApp()
  const installation = app.data?.installations[0]

  return (
    <section className="flex flex-col gap-[18px] rounded-2xl border border-line bg-surface p-6">
      <div>
        <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.01em]">{t('onboarding.connectTitle')}</h1>
        <p className="mt-1.5 mb-0 text-muted">{t('onboarding.connectBody')}</p>
      </div>
      {app.data && !app.data.configured && <Banner tone="fail">{t('onboarding.notConfigured')}</Banner>}
      {installation ? (
        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-inset p-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-ok-bg text-ok-fg">
            <Icon name="riuscita" size={22} weight={2.2} />
          </span>
          <span className="flex-[1_1_280px]">
            <span className="block text-base font-extrabold">{t('settings.appConnected')}</span>
            <span className="text-muted">
              {t('settings.appConnectedBody', {
                account: installation.account_login,
                count: installation.repositories_count ?? 0,
              })}
            </span>
          </span>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
        {app.data?.install_url && (
          <a
            href={app.data.install_url}
            className={buttonVariants({ variant: installation ? 'secondary' : 'primary' })}
          >
            <Icon name="github" size={18} />
            {installation ? t('settings.manageOnGitHub') : t('onboarding.connectButton')}
          </a>
        )}
        {installation && (
          <Button variant="primary" onClick={onNext}>
            {t('common.continue')}
          </Button>
        )}
      </div>
    </section>
  )
}

/** Passaggio 2: scelta dei repository e del loro insieme (canvas: Desktop › Primo avvio). */
function RepositoriesStep({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const { t } = useTranslation()
  const repos = useRepositories()
  const groups = useGroups()
  const save = useSaveSelection()
  const [search, setSearch] = useState('')
  const [overrides, setOverrides] = useState<Record<number, Choice>>({})
  const [newGroupFor, setNewGroupFor] = useState<number | null>(null)

  const all = useMemo(() => repos.data ?? [], [repos.data])
  // Scelta effettiva: quella dell'utente se l'ha cambiata, altrimenti il default.
  const choices = useMemo(() => {
    const anyFollowed = all.some((r) => r.is_followed)
    return Object.fromEntries(all.map((r) => [r.id, overrides[r.id] ?? defaultChoice(r, anyFollowed)]))
  }, [all, overrides])
  const visible = useMemo(
    () => all.filter((r) => r.full_name.toLowerCase().includes(search.trim().toLowerCase())),
    [all, search],
  )
  const count = all.filter((r) => choices[r.id]?.on).length
  const allOn = all.length > 0 && count === all.length

  const set = (id: number, patch: Partial<Choice>) =>
    setOverrides((o) => ({ ...o, [id]: { ...(choices[id] ?? { on: false, groups: [] }), ...patch } }))

  const groupOptions = [
    { value: 0, label: t('common.none') },
    ...(groups.data ?? []).map((g) => ({ value: g.id, label: g.name })),
  ]

  const submit = () => {
    if (count === 0) {
      toast.error(t('onboarding.needOne'))
      return
    }
    save.mutate(
      all.map((r) => ({ id: r.id, is_followed: !!choices[r.id]?.on, group_ids: choices[r.id]?.groups ?? [] })),
      { onSuccess: onNext, onError: (e) => toast.error(errorMessage(e, t('common.genericError'))) },
    )
  }

  return (
    <section className="flex flex-col gap-[18px] rounded-2xl border border-line bg-surface p-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-[1_1_320px]">
          <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.01em]">{t('onboarding.reposTitle')}</h1>
          <p className="mt-1.5 mb-0 text-muted">{t('onboarding.reposBody', { count: all.length })}</p>
        </div>
        <label className="flex h-11 flex-[0_1_280px] items-center gap-2 rounded-[10px] border border-line bg-inset px-3 text-muted">
          <Icon name="cerca" size={16} />
          <span className="sr-only">{t('onboarding.searchLabel')}</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('onboarding.searchPlaceholder')}
            className="min-w-0 flex-1 border-0 bg-transparent text-sm text-text outline-none"
          />
        </label>
        <Button
          onClick={() => setOverrides(Object.fromEntries(all.map((r) => [r.id, { ...choices[r.id], on: !allOn }])))}
        >
          {allOn ? t('onboarding.deselectAll') : t('onboarding.selectAll')}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-[40px_2fr_1fr_1fr_1.6fr] gap-3 bg-inset px-4 py-2.5 text-xs font-bold text-muted">
            <span />
            <span>{t('onboarding.colRepository')}</span>
            <span>{t('onboarding.colVisibility')}</span>
            <span>{t('onboarding.colPush')}</span>
            <span>{t('onboarding.colGroup')}</span>
          </div>
          {repos.isPending ? (
            <RowsSkeleton rows={6} />
          ) : visible.length === 0 ? (
            <p className="m-0 border-t border-line px-4 py-6 text-center text-muted">{t('onboarding.noRepos')}</p>
          ) : (
            visible.map((repo) => {
              const choice = choices[repo.id] ?? { on: false, groups: [] }
              const value = choice.groups.length === 1 ? choice.groups[0] : choice.groups.length === 0 ? 0 : -1
              const options =
                value === -1
                  ? [{ value: -1, label: t('onboarding.multipleGroups', { count: choice.groups.length }), disabled: true }, ...groupOptions]
                  : groupOptions
              return (
                <div
                  key={repo.id}
                  className={cn(
                    'grid grid-cols-[40px_2fr_1fr_1fr_1.6fr] items-center gap-3 border-t border-line px-4 py-3',
                    choice.on ? 'bg-surface' : 'bg-inset',
                  )}
                >
                  <label>
                    <span className="sr-only">{t('onboarding.follow', { name: repo.name })}</span>
                    <input
                      type="checkbox"
                      checked={choice.on}
                      onChange={() => set(repo.id, { on: !choice.on })}
                      className="size-[18px] accent-accent"
                    />
                  </label>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-mono font-semibold">{repo.name}</span>
                    <span className="text-xs text-muted">{repo.language ?? '—'}</span>
                  </span>
                  <span>
                    <span className="rounded-md bg-inset px-[9px] py-[3px] text-xs font-bold text-text2">
                      {repo.is_private ? t('common.private') : t('common.public')}
                    </span>
                  </span>
                  <span className="text-muted">{relativeTime(repo.pushed_at)}</span>
                  <SelectMenu
                    value={value}
                    options={options}
                    disabled={!choice.on}
                    label={t('onboarding.groupOf', { name: repo.name })}
                    onChange={(v) => set(repo.id, { groups: v > 0 ? [v] : [] })}
                    footer={{ label: t('onboarding.newGroup'), onSelect: () => setNewGroupFor(repo.id) }}
                  />
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <span className="font-bold">{t('onboarding.selected', { count })}</span>
        <span className="text-muted">{t('onboarding.selectedHint')}</span>
        <span className="flex-1" />
        <Button onClick={onBack}>{t('common.back')}</Button>
        <Button variant="primary" onClick={submit} disabled={save.isPending} className="px-[18px]">
          {t('common.continue')}
        </Button>
      </div>

      <Modal open={newGroupFor !== null} onOpenChange={(open) => !open && setNewGroupFor(null)} title={t('settings.newGroup')} wide={520} hideTitle noPad>
        <div style={{ padding: '4px 24px 22px' }}>
          <GroupEditor
            bare
            group={null}
            onCancel={() => setNewGroupFor(null)}
            onDone={(group) => {
              if (newGroupFor !== null) set(newGroupFor, { groups: [group.id] })
              setNewGroupFor(null)
            }}
          />
        </div>
      </Modal>
    </section>
  )
}

/**
 * Primo avvio: collega GitHub, scegli i repository, ordina gli insiemi, notifiche.
 * Gestisce anche il ritorno dall'installazione della GitHub App (?installation_id=…).
 */
export function OnboardingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const app = useGitHubApp()
  const connect = useConnectInstallation()
  const complete = useCompleteOnboarding()
  const [step, setStep] = useState(0)
  const handled = useRef(false)

  const installationId = Number(params.get('installation_id'))

  useEffect(() => {
    if (!installationId || handled.current) return
    handled.current = true
    connect.mutate(installationId, {
      onSuccess: () => {
        setParams({}, { replace: true })
        setStep(1)
      },
      onError: (error) => {
        setParams({}, { replace: true })
        toast.error(errorMessage(error, t('common.genericError')))
      },
    })
  }, [installationId, connect, setParams, t])

  // Con l'app già collegata si riparte dalla scelta dei repository.
  useEffect(() => {
    if (step === 0 && !installationId && app.data?.installations.length && !handled.current) {
      handled.current = true
      setStep(1)
    }
  }, [app.data, step, installationId])

  const finish = () =>
    complete.mutate(undefined, {
      onSuccess: () => navigate('/', { replace: true }),
      onError: (error) => toast.error(errorMessage(error, t('common.genericError'))),
    })

  return (
    <div className="min-h-full text-text">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex min-h-16 max-w-[1080px] items-center gap-2.5 px-6">
          <OrbitalTile size={30} radius={8} />
          <span className="text-[17px] font-extrabold">{t('app.name')}</span>
          <span className="ml-auto text-muted">{t('onboarding.header')}</span>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1080px] flex-col gap-6 px-4 pt-8 pb-12 sm:px-6">
        <Steps current={step} />

        {connect.isPending ? (
          <Banner tone="info">{t('onboarding.connecting')}</Banner>
        ) : step === 0 ? (
          <ConnectStep onNext={() => setStep(1)} />
        ) : step === 1 ? (
          <RepositoriesStep onBack={() => setStep(0)} onNext={() => setStep(2)} />
        ) : step === 2 ? (
          <>
            <div>
              <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.01em]">{t('onboarding.groupsTitle')}</h1>
              <p className="mt-1.5 mb-0 text-muted">{t('onboarding.groupsBody')}</p>
            </div>
            <GroupsManager />
            <div className="flex justify-end gap-3">
              <Button onClick={() => setStep(1)}>{t('common.back')}</Button>
              <Button variant="primary" onClick={() => setStep(3)}>
                {t('common.continue')}
              </Button>
            </div>
          </>
        ) : (
          <section className="flex flex-col gap-[18px] rounded-2xl border border-line bg-surface p-6">
            <div>
              <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.01em]">{t('onboarding.notificationsTitle')}</h1>
              <p className="mt-1.5 mb-0 text-muted">{t('onboarding.notificationsBody')}</p>
            </div>
            <div className="flex justify-end gap-3">
              <Button onClick={() => setStep(2)}>{t('common.back')}</Button>
              <Button variant="primary" onClick={finish} disabled={complete.isPending}>
                {t('common.finish')}
              </Button>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
