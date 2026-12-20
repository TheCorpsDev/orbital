<?php

namespace App\Support\AI;

use Throwable;
use App\Models\Area;
use App\Models\Task;
use App\Models\User;
use App\Models\Project;
use App\Enums\TaskStatus;
use App\Models\AiSetting;
use App\Models\TaskDraft;
use App\Enums\TaskPriority;
use App\Models\BoardColumn;
use App\Support\Tasks\Boards;
use App\Enums\TaskDraftSource;
use App\Enums\TaskDraftStatus;
use App\Support\BusinessRules;
use App\Support\Tasks\BoardOwner;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Support\Notifications\TelegramClient;
use App\Exceptions\AI\InvalidGroqKeyException;
use App\Exceptions\AI\GroqRateLimitedException;
use App\Support\Notifications\NotificationSettings;
use App\CQRS\Domains\Tasks\Commands\CreateTask\CreateTaskCommand;
use App\CQRS\Domains\Tasks\Commands\CreateTaskGroup\CreateTaskGroupCommand;

/**
 * Assistente sul bot Telegram: un vocale o un messaggio scritto diventa una bozza di task con riepilogo e bottoni;
 * il task viene creato solo quando l'utente preme ✅. Risponde solo alla chat collegata in Impostazioni.
 */
class TelegramAssistant
{
    /** Prefisso dei dati dei bottoni: draft:{id}:{azione}. */
    private const string CALLBACK_PREFIX = 'draft';

    /**
     * Crea una nuova istanza.
     *
     * @param TelegramClient $telegram Client del bot.
     * @param GroqClient $groq Client di Groq.
     * @param TaskDraftBuilder $builder Compilazione della bozza.
     */
    public function __construct(
        private TelegramClient $telegram,
        private GroqClient $groq,
        private TaskDraftBuilder $builder,
    ) {}

    /**
     * Gestisce un aggiornamento della Bot API.
     *
     * @param array<string, mixed> $update Aggiornamento ricevuto.
     *
     * @return void
     */
    public function handle(array $update): void
    {
        if (is_array($update['callback_query'] ?? null)) {
            $this->onButton($update['callback_query']);
        } elseif (is_array($update['message'] ?? null)) {
            $this->onMessage($update['message']);
        }
    }

    /**
     * Messaggio in arrivo: codice di collegamento, comando, vocale o testo.
     *
     * @param array<string, mixed> $message Messaggio.
     *
     * @return void
     */
    private function onMessage(array $message): void
    {
        $chatId = (string) ($message['chat']['id'] ?? '');
        $text = trim((string) ($message['text'] ?? $message['caption'] ?? ''));
        $settings = NotificationSettings::get();

        if ($chatId === '' || $settings['telegram_chat_id'] !== $chatId) {
            // Solo il codice mostrato in Impostazioni collega una nuova chat; il resto viene ignorato.
            $code = NotificationSettings::activeLinkCode();
            if ($code !== null && str_contains($text, $code)) {
                NotificationSettings::update(['telegram_chat_id' => $chatId, 'telegram_link_code' => null, 'telegram_link_expires_at' => null]);
                $this->telegram->send($chatId, trans('notifications.telegram_connected'));
            }

            return;
        }

        $user = $this->owner($settings['telegram_user_id']);
        if ($user === null) {
            return;
        }

        $ai = AiSetting::forUser($user->id);
        $locale = $ai->voice_language;

        if (str_starts_with($text, '/')) {
            $this->telegram->send($chatId, trans('ai.telegram.help', [], $locale));

            return;
        }

        if (! $ai->voice_enabled || ! $ai->voice_in_telegram) {
            $this->telegram->send($chatId, trans('ai.telegram.disabled', [], $locale));

            return;
        }

        $audio = $message['voice'] ?? $message['audio'] ?? null;
        $transcript = is_array($audio) ? $this->transcribe($chatId, $ai, (string) ($audio['file_id'] ?? '')) : $text;

        if ($transcript === null || $transcript === '') {
            return;
        }

        $this->telegram->typing($chatId);
        $result = $this->builder->build($ai, mb_substr($transcript, 0, BusinessRules::DICTATION_MAX_LENGTH));

        $draft = TaskDraft::create([
            'user_id' => $user->id,
            'source' => TaskDraftSource::Telegram,
            'status' => TaskDraftStatus::Pending,
            'transcript' => $result['transcript'],
            'payload' => $result['draft'],
            'telegram_chat_id' => $chatId,
            'expires_at' => now()->addHours(BusinessRules::TASK_DRAFT_TTL_HOURS),
        ]);

        $messageId = $this->telegram->sendWithKeyboard($chatId, $this->summary($result, $locale), $this->keyboard($draft, $locale));
        $draft->update(['telegram_message_id' => $messageId]);
    }

    /**
     * Scarica e trascrive un vocale; null (con un messaggio all'utente) se non si può.
     *
     * @param string $chatId Chat.
     * @param AiSetting $ai Impostazioni AI.
     * @param string $fileId File del vocale.
     *
     * @return string|null
     */
    private function transcribe(string $chatId, AiSetting $ai, string $fileId): ?string
    {
        $locale = $ai->voice_language;

        if (! $ai->hasKey()) {
            $this->telegram->send($chatId, trans('ai.telegram.no_key', [], $locale));

            return null;
        }

        $this->telegram->typing($chatId);
        $file = $fileId !== '' ? $this->telegram->download($fileId) : null;

        if ($file === null) {
            $this->telegram->send($chatId, trans('ai.telegram.download_failed', [], $locale));

            return null;
        }

        try {
            $text = $this->groq->transcribe((string) $ai->groq_api_key, $file['contents'], $file['name'], $locale, Vocabulary::whisperPrompt());
        } catch (GroqRateLimitedException) {
            $this->telegram->send($chatId, trans('ai.telegram.rate_limited', [], $locale));

            return null;
        } catch (InvalidGroqKeyException) {
            $this->telegram->send($chatId, trans('ai.telegram.no_key', [], $locale));

            return null;
        } catch (Throwable $e) {
            report($e);
            $this->telegram->send($chatId, trans('ai.unreachable', [], $locale));

            return null;
        }

        if ($text === '') {
            $this->telegram->send($chatId, trans('ai.not_understood', [], $locale));
        }

        return $text;
    }

    /**
     * Tocco di un bottone sotto il riepilogo: crea o annulla.
     *
     * @param array<string, mixed> $callback Callback query.
     *
     * @return void
     */
    private function onButton(array $callback): void
    {
        $callbackId = (string) ($callback['id'] ?? '');
        $chatId = (string) ($callback['message']['chat']['id'] ?? '');
        [$prefix, $draftId, $action] = array_pad(explode(':', (string) ($callback['data'] ?? '')), 3, '');
        $settings = NotificationSettings::get();

        if ($prefix !== self::CALLBACK_PREFIX || $chatId === '' || $settings['telegram_chat_id'] !== $chatId) {
            $this->telegram->answerCallback($callbackId);

            return;
        }

        $draft = TaskDraft::query()->where('telegram_chat_id', $chatId)->find($draftId);
        $locale = $draft !== null ? AiSetting::forUser($draft->user_id)->voice_language : (string) config('app.locale');

        if ($draft === null || ! $draft->isOpen()) {
            $this->telegram->answerCallback($callbackId, trans('ai.telegram.expired', [], $locale));

            return;
        }

        if ($action === 'cancel') {
            $draft->update(['status' => TaskDraftStatus::Cancelled]);
            $this->telegram->answerCallback($callbackId);
            $this->telegram->edit($chatId, (int) $draft->telegram_message_id, trans('ai.telegram.cancelled', [], $locale));

            return;
        }

        if ($action !== 'create' || ! $this->hasTarget($draft->payload)) {
            $this->telegram->answerCallback($callbackId);

            return;
        }

        try {
            $created = CommandBus::dispatch($this->createCommand($draft));
            $task = is_array($created) ? $created[0] : $created;
        } catch (Throwable $e) {
            report($e);
            $this->telegram->answerCallback($callbackId, trans('ai.telegram.failed', [], $locale));

            return;
        }

        $draft->update(['status' => TaskDraftStatus::Created, 'task_id' => $task->id]);
        $this->telegram->answerCallback($callbackId);
        $this->announceCreated($draft);
    }

    /**
     * Sostituisce il riepilogo su Telegram con "Task creato" e il link al task (anche se creato dall'app).
     *
     * @param TaskDraft $draft Bozza con il task creato.
     *
     * @return void
     */
    public function announceCreated(TaskDraft $draft): void
    {
        if ($draft->telegram_chat_id === null || $draft->telegram_message_id === null || $draft->task_id === null) {
            return;
        }

        $locale = AiSetting::forUser($draft->user_id)->voice_language;
        $this->telegram->edit(
            $draft->telegram_chat_id,
            $draft->telegram_message_id,
            $this->createdText($draft, $locale),
            $this->linkRow(trans('ai.telegram.open', [], $locale), '/board?task=' . $draft->task_id),
        );
    }

    /**
     * Comando di creazione dai campi della bozza.
     *
     * @param TaskDraft $draft Bozza confermata.
     *
     * @return CreateTaskCommand|CreateTaskGroupCommand
     */
    private function createCommand(TaskDraft $draft): CreateTaskCommand|CreateTaskGroupCommand
    {
        $p = $draft->payload;
        $projectIds = array_values(array_map('intval', (array) ($p['project_ids'] ?? [])));

        if (count($projectIds) >= 2) {
            return new CreateTaskGroupCommand(
                projectIds: $projectIds,
                title: (string) $p['title'],
                description: $p['description'] ?? null,
                priority: TaskPriority::tryFrom((string) ($p['priority'] ?? '')) ?? TaskPriority::Medium,
                checklist: array_values((array) ($p['checklist'] ?? [])),
                boardColumnId: $p['board_column_id'] ?? null,
            );
        }

        return new CreateTaskCommand(
            projectId: isset($p['project_id']) ? (int) $p['project_id'] : null,
            areaId: isset($p['area_id']) ? (int) $p['area_id'] : null,
            title: (string) $p['title'],
            description: $p['description'] ?? null,
            status: TaskStatus::Todo,
            priority: TaskPriority::tryFrom((string) ($p['priority'] ?? '')) ?? TaskPriority::Medium,
            checklist: array_values((array) ($p['checklist'] ?? [])),
            boardColumnId: $p['board_column_id'] ?? null,
        );
    }

    /**
     * Testo del riepilogo (HTML della Bot API).
     *
     * @param array{ai: bool, reason: string|null, transcript: string, draft: array<string, mixed>} $result Bozza compilata.
     * @param string $locale Lingua.
     *
     * @return string
     */
    private function summary(array $result, string $locale): string
    {
        $d = $result['draft'];
        $lines = [];

        if ($result['reason'] !== null) {
            $lines[] = '⚠️ ' . e(trans('ai.reasons.' . $result['reason'], [], $locale));
            $lines[] = '';
        }

        $lines[] = trans($this->hasTarget($d) ? 'ai.telegram.summary_title' : 'ai.telegram.summary_no_project', [], $locale);
        $lines[] = '';

        $projectIds = (array) ($d['project_ids'] ?? []);
        $owner = BoardOwner::from($d['project_id'] ?? null, $d['area_id'] ?? null);
        if (count($projectIds) >= 2) {
            $names = Project::query()->whereKey($projectIds)->orderBy('name')->pluck('name')->map(fn (string $n) => e($n))->implode(', ');
            $lines[] = trans('ai.telegram.projects', ['count' => count($projectIds), 'projects' => $names, 'column' => e($this->columnName(BoardOwner::general(), $d['board_column_id']))], $locale);
        } elseif (! $owner->isGeneral()) {
            $name = $owner->areaId !== null ? Area::find($owner->areaId)?->name : Project::find($owner->projectId)?->name;
            $lines[] = trans($owner->areaId !== null ? 'ai.telegram.area' : 'ai.telegram.project', ['project' => e((string) $name), 'column' => e($this->columnName($owner, $d['board_column_id']))], $locale);
        }
        $priority = TaskPriority::from($d['priority']);
        $lines[] = trans('ai.telegram.priority', ['icon' => $this->priorityIcon($priority), 'priority' => mb_strtolower(trans('enums.task_priority.' . $priority->value, [], $locale))], $locale);

        $lines[] = '';
        $lines[] = '<b>' . e($d['title']) . '</b>';
        if ($d['description'] !== null) {
            $lines[] = e($d['description']);
        }

        if ($d['checklist'] !== []) {
            $lines[] = '';
            $lines[] = trans('ai.telegram.checklist', [], $locale);
            foreach ($d['checklist'] as $item) {
                $lines[] = '• ' . e($item);
            }
        }

        return implode("\n", $lines);
    }

    /**
     * Testo dopo la creazione.
     *
     * @param TaskDraft $draft Bozza creata.
     * @param string $locale Lingua.
     *
     * @return string
     */
    private function createdText(TaskDraft $draft, string $locale): string
    {
        $task = $draft->task()->with('project', 'area', 'column')->first();
        $p = $draft->payload;

        return implode("\n", [
            $task?->task_group_id !== null
                ? trans('ai.telegram.created_group', ['count' => Task::query()->where('task_group_id', $task->task_group_id)->count(), 'column' => e((string) $task->column?->name)], $locale)
                : trans('ai.telegram.created', ['project' => e((string) ($task?->project?->name ?? $task?->area?->name)), 'column' => e((string) $task?->column?->name)], $locale),
            '<b>' . e((string) $p['title']) . '</b>',
            trans('ai.telegram.created_meta', [
                'priority' => trans('enums.task_priority.' . $p['priority'], [], $locale),
                'checklist' => count((array) $p['checklist']),
            ], $locale),
        ]);
    }

    /**
     * Bottoni sotto il riepilogo; senza progetto non si può creare da qui.
     *
     * @param TaskDraft $draft Bozza.
     * @param string $locale Lingua.
     *
     * @return list<list<array<string, string>>>
     */
    private function keyboard(TaskDraft $draft, string $locale): array
    {
        $data = fn (string $action) => self::CALLBACK_PREFIX . ':' . $draft->id . ':' . $action;
        $hasProject = $this->hasTarget($draft->payload);
        $rows = [];

        $first = $hasProject ? [['text' => trans('ai.telegram.create', [], $locale), 'callback_data' => $data('create')]] : [];
        $edit = $this->linkRow(trans($hasProject ? 'ai.telegram.edit' : 'ai.telegram.complete', [], $locale), '/board?bozza=' . $draft->id);
        $rows[] = array_merge($first, $edit[0] ?? []);
        $rows[] = [['text' => trans('ai.telegram.cancel', [], $locale), 'callback_data' => $data('cancel')]];

        return array_values(array_filter($rows));
    }

    /**
     * Riga con un bottone che apre Orbital; Telegram accetta solo indirizzi https, quindi in locale non c'è.
     *
     * @param string $text Testo del bottone.
     * @param string $path Percorso nell'app.
     *
     * @return list<list<array<string, string>>>
     */
    private function linkRow(string $text, string $path): array
    {
        $url = rtrim((string) config('app.frontend_url'), '/') . $path;

        return str_starts_with($url, 'https://') ? [[['text' => $text, 'url' => $url]]] : [];
    }

    /**
     * Nome della colonna in cui finirà il task.
     *
     * @param BoardOwner $owner Progetto, area o board generale (più progetti).
     * @param int|null $columnId Colonna scelta, o null per la prima "da fare".
     *
     * @return string
     */
    private function columnName(BoardOwner $owner, ?int $columnId): string
    {
        $column = $columnId !== null ? BoardColumn::find($columnId) : Boards::columnFor($owner, TaskStatus::Todo);

        return (string) $column?->name;
    }

    /**
     * La bozza sa dove creare il task (progetto, area o più progetti)?
     *
     * @param array<string, mixed> $draft Campi della bozza.
     *
     * @return bool
     */
    private function hasTarget(array $draft): bool
    {
        return ($draft['project_id'] ?? null) !== null || ($draft['area_id'] ?? null) !== null || count((array) ($draft['project_ids'] ?? [])) >= 2;
    }

    /**
     * Pallino colorato della priorità, come il semaforo dell'app.
     *
     * @param TaskPriority $priority Priorità.
     *
     * @return string
     */
    private function priorityIcon(TaskPriority $priority): string
    {
        return match ($priority) {
            TaskPriority::High => '🔴',
            TaskPriority::Medium => '🟡',
            TaskPriority::Low => '🟢',
        };
    }

    /**
     * Utente che ha collegato la chat (in mancanza, l'unico account).
     *
     * @param int|null $userId Utente salvato al collegamento.
     *
     * @return User|null
     */
    private function owner(?int $userId): ?User
    {
        return ($userId !== null ? User::find($userId) : null) ?? User::query()->orderBy('id')->first();
    }
}
