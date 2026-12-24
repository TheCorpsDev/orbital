/** Busta standard delle risposte dell'API Orbital. */
export interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

/** Errore di validazione (422) restituito dall'API. */
export interface ApiValidationError {
  success: false
  message: string
  errors?: Record<string, string[]>
}

/** Colori disponibili per gli insiemi (enum GroupColor del backend). */
export type GroupColor = 'blue' | 'violet' | 'green' | 'orange' | 'pink' | 'teal' | 'yellow' | 'gray'

export const GROUP_COLORS: GroupColor[] = ['blue', 'violet', 'green', 'orange', 'pink', 'teal', 'yellow', 'gray']

/** Utente autenticato. */
export interface User {
  id: number
  name: string
  login: string | null
  email: string | null
  avatar_url: string | null
  onboarded: boolean
  two_factor_enabled: boolean
}

/** Stato della configurazione iniziale. */
export interface SetupState {
  has_installation: boolean
  followed_repositories_count: number
  groups_count: number
}

export interface CurrentUser {
  user: User
  setup: SetupState
}

export interface AuthToken {
  token: string | null
  two_factor_challenge: string | null
  user: User | null
}

/** Installazione della GitHub App su un account. */
export interface Installation {
  id: number
  github_id: number
  account_login: string
  account_type: 'User' | 'Organization'
  account_avatar_url: string | null
  repository_selection: 'all' | 'selected'
  suspended: boolean
  repositories_count?: number
  repositories_synced_at: string | null
}

export interface GitHubAppStatus {
  configured: boolean
  install_url: string | null
  installations: Installation[]
}

/** Insieme in forma compatta, incluso nei repository. */
/** Icone selezionabili per ruoli e tag (stesso elenco del backend, enum LabelIcon). */
export const LABEL_ICONS = ['layers', 'terminal', 'rocket', 'copy', 'server', 'globe', 'box', 'shield', 'tag', 'folder', 'bug', 'zap', 'key', 'star', 'users', 'mail', 'cal', 'image', 'flag', 'spark', 'phone', 'monitor', 'bot', 'play', 'board', 'merge', 'branch', 'lock', 'archive', 'hash', 'eye', 'bell'] as const
export type LabelIconName = (typeof LABEL_ICONS)[number]

export interface GroupSummary {
  id: number
  name: string
  color: GroupColor
  icon: LabelIconName
}

export interface Group extends GroupSummary {
  position: number
  /** Nota facoltativa: si vede solo nella gestione dei tag. */
  description?: string | null
}

/** Ruolo di un repository dentro il suo progetto (gestito dall'utente in Impostazioni › Ruoli). */
export interface RepositoryRole {
  id: number
  name: string
  color: GroupColor
  icon: LabelIconName
  description: string | null
  /** Ruolo principale: il suo repository fa da riferimento del progetto. */
  is_main: boolean
  repositories_count?: number
}

export interface Repository {
  id: number
  owner: string
  name: string
  full_name: string
  /** Progetto a cui appartiene (solo i repository seguiti ne hanno uno) e ruolo al suo interno. */
  project_id: number | null
  role: string | null
  role_id: number | null
  project?: { id: number; name: string } | null
  /** Colore del progetto; null = colore del primo insieme. */
  color: GroupColor | null
  /** Logo del progetto (link firmato), al posto della tessera con l'iniziale. */
  logo_url: string | null
  description: string | null
  is_private: boolean
  is_archived: boolean
  language: string | null
  default_branch: string
  html_url: string
  pushed_at: string | null
  is_followed: boolean
  groups: GroupSummary[]
}

/** Esito sintetico di CI ed esecuzioni. */
export type Outcome = 'ok' | 'fail' | 'run' | 'skip'
export type ProjectCi = 'ok' | 'fail' | 'run' | 'none'
export type CiStatus = 'success' | 'failure' | 'pending' | 'none'
export type UpdateType = 'patch' | 'minor' | 'major'
export type MergeMethod = 'squash' | 'merge' | 'rebase'
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done' | 'released'
export type TaskPriority = 'high' | 'medium' | 'low'
/** Tipo di task: correzione o nuova funzionalità (predefinito: fix). */
export type TaskType = 'fix' | 'feature'

export const TASK_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'review', 'done', 'released']

/** Fatto e Rilasciato rendono il task completato. */
export function isCompleted(status: TaskStatus): boolean {
  return status === 'done' || status === 'released'
}
export const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high']
export const TASK_TYPES: TaskType[] = ['fix', 'feature']

/** Scheda di un progetto in Panoramica. */
export interface ProjectSummary {
  id: number
  /** Posizione nell'ordine personale (Riordina). */
  position: number
  name: string
  full_name: string
  /** Repository del progetto, quello di codice per primo. */
  repositories: { id: number; name: string; role: string | null; role_id: number | null; is_private: boolean }[]
  color: GroupColor | null
  logo_url: string | null
  groups: GroupSummary[]
  updated_at: string | null
  open_prs: number
  dependabot_prs: number
  ready_prs: number
  major_prs: number
  open_issues: number
  /** Task non ancora chiusi. */
  open_tasks: number
  ci: ProjectCi
  workflow: string | null
  failed_run_id: number | null
  history: Outcome[]
}

export interface Overview {
  last_synced_at: string | null
  kpis: { ready_prs: number; failed_workflows: number; major_prs: number; tasks_in_progress: number }
  counters: { updates: number; failed_runs: number; unread_notifications: number }
  projects: ProjectSummary[]
}

export interface RepositorySummary {
  id: number
  name: string
  full_name: string
  project_id?: number
  role?: string | null
  role_id?: number | null
  project?: { id: number; name: string } | null
  color?: GroupColor | null
  logo_url?: string | null
  groups?: GroupSummary[]
}

export interface LinkedTask {
  id: number
  title: string
  status: TaskStatus
}

export interface PullRequest {
  id: number
  number: number
  title: string
  author: string | null
  is_dependabot: boolean
  is_draft: boolean
  state: 'open' | 'closed' | 'merged'
  head_ref: string
  base_ref: string
  html_url: string
  dependency: string | null
  from: string | null
  to: string | null
  update_type: UpdateType | null
  ecosystem: string | null
  ci_status: CiStatus
  mergeable_state: string | null
  ready_to_merge: boolean
  additions: number | null
  deletions: number | null
  changed_files: number | null
  comments_count: number
  labels: string[]
  auto_merge_enabled: boolean
  opened_at: string | null
  updated_at: string | null
  merged_at: string | null
  task?: LinkedTask | null
  repository?: RepositorySummary
}

export interface PullRequestCheck {
  name: string
  app: string | null
  status: string
  conclusion: string | null
  duration_seconds: number | null
  html_url: string | null
  run_id: number | null
}

export interface PullRequestDetail extends PullRequest {
  body: string | null
  merge_method: MergeMethod
  checks: PullRequestCheck[]
  files: { filename: string; status: string; additions: number; deletions: number }[]
  comments: { id: number; author: string | null; body: string; created_at: string | null }[]
  release_notes: { version: string; items: string[] }[]
  compatibility_badge: string | null
  same_update: PullRequest[]
}

export interface WorkflowRun {
  id: number
  github_id: number
  workflow: string
  run_number: number
  run_attempt: number
  event: string
  status: string
  conclusion: string | null
  outcome: Outcome
  branch: string | null
  sha: string
  title: string
  actor: string | null
  html_url: string
  pull_request_number: number | null
  started_at: string | null
  duration_seconds: number | null
  repository?: RepositorySummary
}

export interface RunStep {
  number: number
  name: string
  outcome: Outcome
  duration_seconds: number | null
}

export interface RunJob {
  id: number
  name: string
  status: string
  conclusion: string | null
  outcome: Outcome
  duration_seconds: number | null
  html_url: string | null
  steps: RunStep[]
}

export interface RunDetail extends WorkflowRun {
  jobs: RunJob[]
  artifacts: { id: number; name: string; size_bytes: number; expired: boolean }[]
}

export interface StepLog {
  number: number
  name: string
  outcome: Outcome
  lines: { n: number; text: string }[]
}

export interface WorkflowHealth {
  repository_id: number
  repository: string
  workflow: string
  outcome: Outcome
  latest_run_id: number
  success_rate: number | null
}

export interface Issue {
  id: number
  number: number
  title: string
  state: 'open' | 'closed'
  author: string | null
  labels: string[]
  comments_count: number
  html_url: string
  opened_at: string | null
  updated_at: string | null
  task?: LinkedTask | null
  repository?: RepositorySummary
}

export interface Task {
  id: number
  title: string
  description: string | null
  status: TaskStatus
  board_column_id: number | null
  priority: TaskPriority
  type: TaskType
  position: number
  completed_at: string | null
  created_at: string
  project?: { id: number; name: string; color: GroupColor | null; logo_url: string | null; groups?: GroupSummary[] } | null
  area_id?: number | null
  area?: { id: number; name: string; color: GroupColor | null } | null
  /** Posizione nel gruppo multiprogetto ("1 di 6") e copie completate. */
  group?: { id: number; index: number; total: number; done: number }
  group_tasks?: GroupCopy[]
  pull_request?: { id: number; number: number; title: string; state?: 'open' | 'closed' | 'merged'; ci_status?: CiStatus } | null
  issue?: { id: number; number: number; title: string } | null
  checklist_total: number
  checklist_done: number
  checklist?: { id: number; text: string; done: boolean }[]
  activities?: { id: number; type: string; text: string; created_at: string | null }[]
  attachments?: TaskAttachment[]
}

export interface ProjectSettings {
  auto_merge: boolean
  telegram_alerts: boolean
  group_dependabot: boolean
  follow_deploy: boolean
  merge_method: MergeMethod
  deploy_workflow: string | null
  archived: boolean
  followed: boolean
}

/** Repository di un progetto, con CI e impostazioni proprie. */
export interface ProjectRepository {
  id: number
  name: string
  full_name: string
  role: string | null
  role_id: number | null
  is_private: boolean
  is_followed: boolean
  language: string | null
  default_branch: string
  html_url: string
  latest_release: string | null
  ci: ProjectCi
  synced_at: string | null
  settings: ProjectSettings
}

/** Progetto in Impostazioni › Progetti. */
export interface ManagedProject {
  id: number
  name: string
  description: string | null
  color: GroupColor | null
  logo_url: string | null
  groups: GroupSummary[]
  tasks_count: number
  repositories: { id: number; name: string; full_name: string; role: string | null; role_id: number | null; is_private: boolean; is_followed: boolean; language: string | null }[]
}

export interface ProjectDetail {
  id: number
  name: string
  owner: string
  full_name: string
  color: GroupColor | null
  logo_url: string | null
  description: string | null
  is_private: boolean
  language: string | null
  default_branch: string
  html_url: string
  latest_release: string | null
  synced_at: string | null
  groups: GroupSummary[]
  ci: ProjectCi
  last_deploy_at: string | null
  workflows: string[]
  counts: { pull_requests: number; runs: number; issues: number; tasks: number }
  repositories: ProjectRepository[]
  buckets: { others: PullRequest[]; ready: PullRequest[]; major: PullRequest[]; pending: PullRequest[]; failing: PullRequest[] }
  tasks: Task[]
  recent_runs: WorkflowRun[]
  stats: { success_rate: number | null; avg_duration_seconds: number | null; security_alerts: number | null; language: string | null }
}

export interface InboxNotification {
  id: number
  type: 'ci' | 'dep' | 'major' | 'merge' | 'issue' | 'service'
  event: string
  title: string
  repository: string | null
  url: string | null
  channels: string[]
  read: boolean
  created_at: string
}

export type NotificationEventKey = 'ci_failed_main' | 'ci_failed_pr' | 'new_major' | 'prs_ready' | 'new_issue' | 'service_down'
export type ChannelKey = 'telegram' | 'push' | 'email'

export interface NotificationSettings {
  telegram: { configured: boolean; connected: boolean; chat_id: string | null; bot_username: string | null; link_code: string | null; deep_link: string | null; link_expires_at: string | null }
  push: { configured: boolean; public_key: string | null; devices: string[] }
  email: { configured: boolean; provider: string; from: string | null; to: string | null }
  matrix: Record<NotificationEventKey, Record<ChannelKey, boolean>>
  quiet_enabled: boolean
  quiet_from: string
  quiet_to: string
  digest: 'never' | 'daily' | 'weekly'
  muted_until: string | null
  quiet_now: boolean
}

export interface Session {
  id: number
  device: string
  last_used_at: string | null
  current: boolean
}

export interface SearchItem {
  id: number
  title: string
  meta: string
  url: string
  update_type?: UpdateType | null
  outcome?: Outcome
}

export interface SearchResults {
  projects: SearchItem[]
  pull_requests: SearchItem[]
  tasks: SearchItem[]
  runs: SearchItem[]
  issues: SearchItem[]
}

/** Colonna della board: il significato (category) è lo stato dei suoi task. */
export interface BoardColumn {
  id: number
  name: string
  category: TaskStatus
  /** Colore scelto; null = colore del significato. */
  color: GroupColor | null
  position: number
  tasks_count: number
}

export interface Boards {
  general: { name: string; columns: BoardColumn[]; inheriting_projects: number; projects_count: number }
  projects: { project_id: number; project: string; name: string | null; own_columns: boolean; columns: BoardColumn[] | null }[]
  areas: BoardArea[]
}

/** Area: board senza repository (es. VPS) che contiene solo task. */
export interface BoardArea {
  area_id: number
  name: string
  color: GroupColor | null
  /** «Idee e attività»: l'area generica, sempre presente. */
  is_default: boolean
  tasks_count: number
  own_columns: boolean
  columns: BoardColumn[] | null
}

/** Copia di un task creato per più progetti, nel dettaglio del gruppo. */
export interface GroupCopy {
  id: number
  project: { id: number; name: string; color: GroupColor | null; logo_url: string | null } | null
  status: TaskStatus
  column: string | null
  column_color: GroupColor | null
}

/** Colonna della Kanban con il totale e la pagina di task caricata. */
export interface BoardColumnTasks {
  id: number
  name: string
  category: TaskStatus
  color: GroupColor | null
  total: number
  tasks: Task[]
}

/** Riepilogo dei task per la Panoramica: i conteggi sono su tutti i task, le righe solo le prime di ogni stato. */
export interface TaskSummary {
  counts: Record<TaskStatus, number>
  tasks: Record<TaskStatus, Task[]>
  /** Task da fare, dal più urgente. */
  next: Task[]
}

/** File allegato a un task; url è un link firmato a tempo (anteprima o download senza token). */
export interface TaskAttachment {
  id: number
  name: string
  mime: string
  size: number
  is_image: boolean
  url: string
  created_at: string
}

/** Scheda Info di un progetto: dati letti da GitHub (in cache sul server). */
export interface ProjectInfo {
  available: boolean
  description: string | null
  homepage: string | null
  topics: string[]
  license: string | null
  license_name: string | null
  stars: number
  forks: number
  watchers: number
  open_issues: number
  size_kb: number
  default_branch: string
  visibility: string
  is_fork: boolean
  is_template: boolean
  archived: boolean
  created_at: string | null
  pushed_at: string | null
  html_url: string
  owner_avatar_url: string | null
  languages: { name: string; percent: number }[]
  contributors_count: number
  contributors: { login: string; avatar_url: string | null; html_url: string | null; contributions: number }[]
  release: { tag: string; name: string | null; published_at: string | null; html_url: string | null } | null
  fetched_at: string
}

/** Impostazioni AI dell'utente: la chiave Groq non arriva mai, solo se c'è e le ultime 4 cifre. */
export interface AiSettings {
  voice: { enabled: boolean; in_app: boolean; in_telegram: boolean; language: 'it' | 'en' }
  groq: { configured: boolean; last4: string | null; verified_at: string | null }
}

/** Campi di un task ricavati dalla dettatura. */
export interface DraftFields {
  project_id: number | null
  area_id: number | null
  project_ids: number[]
  board_column_id: number | null
  priority: TaskPriority
  title: string
  description: string | null
  checklist: string[]
}

/** Perché l'AI non ha compilato la bozza (il testo è nella descrizione). */
export type AiUnavailableReason = 'no_key' | 'disabled' | 'rate_limited' | 'error'

/** Bozza compilata dalla dettatura nell'app. */
export interface TaskDraftResult {
  ai: boolean
  reason: AiUnavailableReason | null
  transcript: string
  draft: DraftFields
}

/** Bozza salvata dal bot Telegram, da completare nel modulo. */
export interface StoredTaskDraft {
  id: string
  source: 'app' | 'telegram'
  transcript: string
  draft: DraftFields
  expires_at: string
}

/** Chiave di un agente MCP: mai in chiaro, solo prefisso e ultime quattro cifre. */
export interface AgentToken {
  id: number
  name: string
  hint: string
  can_manage_tasks: boolean
  last_used_at: string | null
  created_at: string
}

/** Impostazioni › Agenti: indirizzo del server MCP e chiavi dell'utente. */
export interface AgentTokens {
  mcp_url: string
  tokens: AgentToken[]
}

/** Chiave appena creata: `plain_token` arriva solo ora. */
export interface CreatedAgentToken {
  token: AgentToken
  plain_token: string
  mcp_url: string
}

/** Argomento di un aggiornamento in tempo reale (quali dati ricaricare). */
export type RealtimeTopic = 'tasks' | 'boards' | 'projects' | 'uptime'

/** Parametri del tempo reale (WebSocket Reverb) restituiti da GET /realtime. */
export interface RealtimeConfig {
  enabled: boolean
  key: string | null
  path: string
  channel: string
  event: string
}

/** Stato di un monitor di Uptime Kuma. */
export type UptimeStatus = 'up' | 'down' | 'pending' | 'maintenance'

/** Collegamento con Uptime Kuma (Impostazioni › Uptime Kuma); la chiave non esce mai dal server. */
export interface UptimeKuma {
  configured: boolean
  url: string | null
  key_last4: string | null
  interval_minutes: number
  intervals: number[]
  checked_at: string | null
  error: { code: 'unreachable' | 'unauthorized' | 'invalid_response'; message: string; since: string | null } | null
  monitors_count: number
  linked_count: number
}

/** Monitor di Uptime Kuma con l'uptime calcolato da Orbital e gli ultimi controlli (dal più vecchio). */
export interface UptimeMonitor {
  id: number
  name: string
  type: string
  url: string | null
  hostname: string | null
  port: number | null
  status: UptimeStatus
  status_changed_at: string | null
  response_ms: number | null
  cert_days: number | null
  uptime_24h: number | null
  uptime_30d: number | null
  heartbeats: UptimeStatus[]
  project_id: number | null
  /** Non compare più in Uptime Kuma (in pausa o eliminato). */
  missing: boolean
}
