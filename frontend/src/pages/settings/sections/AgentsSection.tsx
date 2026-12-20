import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useAgentTokens, useCreateAgentToken, useRevokeAgentToken } from '@/api/agents'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Bits'
import { Section } from '@/components/layout/Screen'
import { Icon } from '@/components/ui/Icon'
import { EmptyState, RowsSkeleton, Skeleton } from '@/components/ui/States'
import { when } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { AgentToken, CreatedAgentToken } from '@/types/api'

/** Copia negli appunti con un avviso. */
function useCopy() {
  const { t } = useTranslation()
  return (text: string) =>
    void navigator.clipboard.writeText(text).then(
      () => toast.success(t('agents.copied')),
      () => toast.error(t('common.genericError')),
    )
}

/** Comandi pronti per collegare Claude Code e Codex. */
function setupCommands(url: string, token: string) {
  return {
    claude: `claude mcp add --transport http orbital ${url} --header "Authorization: Bearer ${token}"`,
    codexEnv: `export ORBITAL_MCP_TOKEN=${token}`,
    codexToml: `[mcp_servers.orbital]\nurl = "${url}"\nbearer_token_env_var = "ORBITAL_MCP_TOKEN"`,
  }
}

/** Comando da copiare: titolo con «Copia» e riquadro di codice. */
function Snippet({ label, value }: { label: string; value: string }) {
  const { t } = useTranslation()
  const copy = useCopy()
  return (
    <div className="col" style={{ gap: 6 }}>
      <div className="row between">
        <span className="b sm">{label}</span>
        <Button size="sm" variant="ghost" onClick={() => copy(value)} aria-label={t('agents.copyOf', { what: label })}>
          <Icon name="copy" size="s" />
          {t('agents.copy')}
        </Button>
      </div>
      <div className="code" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{value}</div>
    </div>
  )
}

/** Finestre «Nuova chiave» (nome e permesso) e «Chiave creata» (chiave in chiaro, una volta sola, con i comandi pronti). */
function NewTokenDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation()
  const copy = useCopy()
  const create = useCreateAgentToken()
  const [name, setName] = useState('')
  const [canManageTasks, setCanManageTasks] = useState(true)
  const [created, setCreated] = useState<CreatedAgentToken | null>(null)

  const close = (next: boolean) => {
    onOpenChange(next)
    if (!next) {
      setName('')
      setCanManageTasks(true)
      setCreated(null)
    }
  }
  const submit = () => {
    if (!name.trim()) return
    create.mutate({ name: name.trim(), can_manage_tasks: canManageTasks }, { onSuccess: setCreated, onError: (err) => toast.error(errorMessage(err, t('common.genericError'))) })
  }
  const commands = created ? setupCommands(created.mcp_url, created.plain_token) : null
  const choice = (value: boolean, title: string, hint: string) => (
    <button key={String(value)} type="button" className="item" role="radio" aria-checked={canManageTasks === value} onClick={() => setCanManageTasks(value)}>
      <span className={cn('check round', canManageTasks === value && 'on')}>{canManageTasks === value ? <Icon name="check" size="s" /> : null}</span>
      <div className="col grow">
        <span className="b">{title}</span>
        <span className="muted sm">{hint}</span>
      </div>
    </button>
  )

  if (commands && created) {
    return (
      <Modal open={open} onOpenChange={close} title={t('agents.createdTitle', { name: created.token.name })} icon="key" wide={640} footer={<Button size="lg" variant="primary" onClick={() => close(false)}>{t('agents.done')}</Button>}>
        <div className="banner" style={{ background: 'var(--warn-bg)', color: 'var(--warn-fg)' }}>
          <Icon name="alert" size="s" />
          <span className="grow">{t('agents.onceWarning')}</span>
        </div>
        <div className="col" style={{ gap: 6 }}>
          <div className="row between">
            <span className="label" style={{ margin: 0 }}>{t('agents.key')}</span>
            <Button size="sm" onClick={() => copy(created.plain_token)}>
              <Icon name="copy" size="s" />
              {t('agents.copy')}
            </Button>
          </div>
          <div className="code" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{created.plain_token}</div>
        </div>
        <Snippet label={t('agents.claudeCode')} value={commands.claude} />
        <Snippet label={t('agents.codexEnv')} value={commands.codexEnv} />
        <Snippet label={t('agents.codexToml')} value={commands.codexToml} />
      </Modal>
    )
  }

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title={t('agents.newTitle')}
      icon="key"
      footer={
        <>
          <Button size="lg" onClick={() => close(false)}>{t('common.cancel')}</Button>
          <Button size="lg" variant="primary" disabled={!name.trim() || create.isPending} onClick={submit}>{t('agents.create')}</Button>
        </>
      }
    >
      <p className="muted sm" style={{ margin: 0 }}>{t('agents.newHint')}</p>
      <div className="col" style={{ gap: 6 }}>
        <label className="label" htmlFor="ak-name" style={{ margin: 0 }}>{t('agents.name')}</label>
        <input id="ak-name" className="field" autoFocus value={name} maxLength={60} placeholder={t('agents.namePlaceholder')} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="label" style={{ margin: 0 }}>{t('agents.permission')}</span>
        <div className="card list gi" role="radiogroup">
          {choice(true, t('agents.permTasks'), t('agents.permTasksHint'))}
          {choice(false, t('agents.permRead'), t('agents.permReadHint'))}
        </div>
      </div>
    </Modal>
  )
}

/** Impostazioni › Agenti: chiavi con cui Claude Code, Codex e gli altri agenti usano il server MCP di Orbital. */
export function AgentsSection() {
  const { t } = useTranslation()
  const data = useAgentTokens()
  const revoke = useRevokeAgentToken()
  const copy = useCopy()
  const [creating, setCreating] = useState(false)
  const [toRevoke, setToRevoke] = useState<AgentToken | null>(null)

  if (!data.data) return <Skeleton className="h-[320px] rounded-2xl" />
  const commands = setupCommands(data.data.mcp_url, 'orb_…')

  return (
    <>
      <p className="t2" style={{ lineHeight: 1.55, margin: 0 }}>{t('agents.intro')}</p>
      <div className="card pad row wrap" style={{ gap: 10 }}>
        <div className="col grow" style={{ minWidth: 200 }}>
          <span className="muted sm">{t('agents.url')}</span>
          <span className="mono b" style={{ wordBreak: 'break-all' }}>{data.data.mcp_url}</span>
        </div>
        <Button size="sm" onClick={() => copy(data.data!.mcp_url)}>
          <Icon name="copy" size="s" />
          {t('agents.copy')}
        </Button>
      </div>

      <Section
        title={t('agents.keys')}
        action={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Icon name="plus" size="s" />
            {t('agents.new')}
          </Button>
        }
      >
        {data.isFetching && data.data.tokens.length === 0 ? (
          <div className="card gi"><RowsSkeleton rows={2} /></div>
        ) : data.data.tokens.length === 0 ? (
          <div className="card">
            <EmptyState icon="key" title={t('agents.emptyTitle')} body={t('agents.empty')} />
          </div>
        ) : (
          <div className="card list gi">
            {data.data.tokens.map((token) => (
              <div key={token.id} className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
                <Icon name="key" className="acc" />
                <div className="col grow" style={{ minWidth: 180 }}>
                  <span className="b">{token.name}</span>
                  <span className="muted sm">
                    <span className="mono">{token.hint}</span> · {token.last_used_at ? t('agents.lastUsed', { when: when(token.last_used_at) }) : t('agents.neverUsed')}
                  </span>
                </div>
                <Badge tone={token.can_manage_tasks ? 'b-acc' : ''}>{token.can_manage_tasks ? t('agents.badgeTasks') : t('agents.badgeRead')}</Badge>
                <Button size="sm" variant="dangerSoft" onClick={() => setToRevoke(token)}>{t('agents.revoke')}</Button>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title={t('agents.howTitle')}>
        <span className="muted sm">{t('agents.howHint')}</span>
        <Snippet label={t('agents.claudeCode')} value={commands.claude} />
        <Snippet label={t('agents.codexEnv')} value={commands.codexEnv} />
        <Snippet label={t('agents.codexToml')} value={commands.codexToml} />
        <span className="muted sm">{t('agents.limits')}</span>
      </Section>

      <NewTokenDialog open={creating} onOpenChange={setCreating} />

      <ConfirmDialog
        open={toRevoke !== null}
        onOpenChange={(open) => !open && setToRevoke(null)}
        title={t('agents.revokeTitle', { name: toRevoke?.name ?? '' })}
        body={t('agents.revokeBody')}
        confirmLabel={t('agents.revoke')}
        confirmVariant="danger"
        pending={revoke.isPending}
        onConfirm={() =>
          toRevoke &&
          revoke.mutate(toRevoke.id, {
            onSuccess: () => {
              setToRevoke(null)
              toast.success(t('agents.revoked'))
            },
            onError: (e) => toast.error(errorMessage(e, t('common.genericError'))),
          })
        }
      />
    </>
  )
}
