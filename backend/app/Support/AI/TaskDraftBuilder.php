<?php

namespace App\Support\AI;

use Throwable;
use App\Models\Area;
use App\Models\Project;
use App\Models\AiSetting;
use App\Enums\TaskPriority;
use App\Models\BoardColumn;
use Illuminate\Support\Str;
use App\Support\Tasks\Boards;
use App\Support\BusinessRules;
use App\Support\Tasks\BoardOwner;
use App\Enums\AiUnavailableReason;
use App\Exceptions\AI\InvalidGroqKeyException;
use App\Exceptions\AI\GroqRateLimitedException;

/**
 * Trasforma un testo dettato in una bozza di task: l'AI (Groq) riscrive e compila i campi, poi ogni valore
 * viene controllato contro i dati reali. Niente PR e issue: si collegano a mano dopo. Se l'AI non è disponibile il testo finisce nella descrizione.
 */
class TaskDraftBuilder
{
    /** Caratteri massimi del titolo ricavato senza AI. */
    private const int FALLBACK_TITLE_LENGTH = 90;

    /**
     * Crea una nuova istanza.
     *
     * @param GroqClient $groq Client di Groq.
     */
    public function __construct(
        private GroqClient $groq,
    ) {}

    /**
     * Costruisce la bozza.
     *
     * @param AiSetting $settings Impostazioni AI dell'utente.
     * @param string $text Testo dettato o scritto.
     *
     * @return array{ai: bool, reason: string|null, transcript: string, draft: array{project_id: int|null, area_id: int|null, project_ids: list<int>, board_column_id: int|null, priority: string, title: string, description: string|null, checklist: list<string>}}
     */
    public function build(AiSetting $settings, string $text): array
    {
        $text = trim($text);
        $reason = match (true) {
            ! $settings->voice_enabled => AiUnavailableReason::Disabled,
            ! $settings->hasKey() => AiUnavailableReason::NoKey,
            default => null,
        };

        if ($reason === null) {
            try {
                $answer = $this->groq->json((string) $settings->groq_api_key, $this->system($settings->voice_language), $text);

                return ['ai' => true, 'reason' => null, 'transcript' => $text, 'draft' => $this->normalize($answer, $text)];
            } catch (GroqRateLimitedException) {
                $reason = AiUnavailableReason::RateLimited;
            } catch (InvalidGroqKeyException) {
                $reason = AiUnavailableReason::NoKey;
            } catch (Throwable $e) {
                report($e);
                $reason = AiUnavailableReason::Error;
            }
        }

        return ['ai' => false, 'reason' => $reason->value, 'transcript' => $text, 'draft' => $this->fallback($text)];
    }

    /**
     * Istruzioni con aree, progetti e colonne delle loro board (le PR e le issue si collegano a mano).
     *
     * @param string $language Lingua dei campi.
     *
     * @return string
     */
    private function system(string $language): string
    {
        $projects = Project::visible()->with('groups:id,name', 'repositories:id,project_id,name')->orderBy('name')->get();

        $context = [
            'areas' => Area::query()->orderBy('position')->orderBy('id')->get()->map(fn (Area $a) => [
                'id' => $a->id,
                'name' => $a->name,
                'columns' => Boards::columns(BoardOwner::area($a->id))->map(fn (BoardColumn $c) => ['id' => $c->id, 'name' => $c->name, 'meaning' => $c->category->value])->all(),
            ])->all(),
            'projects' => $projects->map(fn (Project $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'repositories' => $p->repositories->pluck('name')->all(),
                'groups' => $p->groups->pluck('name')->all(),
                'columns' => Boards::columns($p->id)->map(fn (BoardColumn $c) => ['id' => $c->id, 'name' => $c->name, 'meaning' => $c->category->value])->all(),
            ])->all(),
        ];

        return strtr((string) file_get_contents(resource_path('prompts/task-draft.md')), [
            '{{language}}' => $language === 'en' ? 'English' : 'Italian',
            '{{context}}' => (string) json_encode($context, JSON_UNESCAPED_UNICODE),
        ]);
    }

    /**
     * Controlla ogni campo restituito dall'AI: id inesistenti o di altri progetti diventano null.
     *
     * @param array<string, mixed> $answer Risposta dell'AI.
     * @param string $text Testo originale (per il titolo di riserva).
     *
     * @return array{project_id: int|null, area_id: int|null, project_ids: list<int>, board_column_id: int|null, priority: string, title: string, description: string|null, checklist: list<string>}
     */
    private function normalize(array $answer, string $text): array
    {
        $followed = Project::visible()->pluck('id');

        // Più progetti (almeno due validi) hanno la precedenza; poi l'area; poi il singolo progetto.
        $projectIds = collect((array) ($answer['project_ids'] ?? []))
            ->map(fn ($id) => $this->intOrNull($id))
            ->filter(fn (?int $id) => $id !== null && $followed->contains($id))
            ->unique()->values()->all();
        if (count($projectIds) < 2) {
            $projectIds = [];
        }

        $areaId = $projectIds === [] ? $this->intOrNull($answer['area_id'] ?? null) : null;
        if ($areaId !== null && ! Area::query()->whereKey($areaId)->exists()) {
            $areaId = null;
        }

        $projectId = $projectIds === [] && $areaId === null ? $this->intOrNull($answer['project_id'] ?? null) : null;
        if ($projectId !== null && ! $followed->contains($projectId)) {
            $projectId = null;
        }

        // La colonna deve stare sulla board scelta; per più progetti vale solo una colonna generale.
        $owner = match (true) {
            $areaId !== null => BoardOwner::area($areaId),
            $projectId !== null => BoardOwner::project($projectId),
            default => BoardOwner::general(),
        };
        $columnId = $this->intOrNull($answer['column_id'] ?? null);
        $hasBoard = $projectIds !== [] || ! $owner->isGeneral();
        if ($columnId !== null && (! $hasBoard || ! Boards::columns($owner)->contains('id', $columnId))) {
            $columnId = null;
        }

        $title = Str::limit(trim((string) ($answer['title'] ?? '')), BusinessRules::TASK_TITLE_MAX_LENGTH, '');
        $description = trim((string) ($answer['description'] ?? ''));

        return [
            'project_id' => $projectId,
            'area_id' => $areaId,
            'project_ids' => $projectIds,
            'board_column_id' => $columnId,
            'priority' => (TaskPriority::tryFrom((string) ($answer['priority'] ?? '')) ?? TaskPriority::Medium)->value,
            'title' => $title !== '' ? $title : $this->fallback($text)['title'],
            'description' => $description !== '' ? Str::limit($description, BusinessRules::TASK_DESCRIPTION_MAX_LENGTH, '') : null,
            'checklist' => collect((array) ($answer['checklist'] ?? []))
                ->filter(fn ($item) => is_string($item) && trim($item) !== '')
                ->map(fn (string $item) => Str::limit(trim($item), BusinessRules::TASK_TITLE_MAX_LENGTH, ''))
                ->take(BusinessRules::CHECKLIST_MAX_ITEMS)
                ->values()
                ->all(),
        ];
    }

    /**
     * Bozza senza AI: la prima frase come titolo, tutto il testo nella descrizione.
     *
     * @param string $text Testo dettato.
     *
     * @return array{project_id: null, area_id: null, project_ids: list<int>, board_column_id: null, priority: string, title: string, description: string|null, checklist: list<string>}
     */
    private function fallback(string $text): array
    {
        $first = (string) preg_split('/(?<=[.!?])\s+|\n/', $text, 2)[0];

        return [
            'project_id' => null,
            'area_id' => null,
            'project_ids' => [],
            'board_column_id' => null,
            'priority' => TaskPriority::Medium->value,
            'title' => Str::ucfirst(Str::limit(trim($first), self::FALLBACK_TITLE_LENGTH)),
            'description' => $text !== '' ? Str::ucfirst($text) : null,
            'checklist' => [],
        ];
    }

    /**
     * Intero positivo o null.
     *
     * @param mixed $value Valore dell'AI.
     *
     * @return int|null
     */
    private function intOrNull(mixed $value): ?int
    {
        return is_numeric($value) && (int) $value > 0 ? (int) $value : null;
    }
}
