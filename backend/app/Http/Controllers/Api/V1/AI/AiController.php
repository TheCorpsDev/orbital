<?php

namespace App\Http\Controllers\Api\V1\AI;

use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Requests\Api\V1\AI\SaveGroqKeyRequest;
use App\Http\Resources\Api\V1\AI\TaskDraftResource;
use App\Http\Resources\Api\V1\AI\AiSettingsResource;
use App\Http\Requests\Api\V1\AI\TaskDraftTextRequest;
use App\Http\Requests\Api\V1\AI\TaskDraftAudioRequest;
use App\Http\Requests\Api\V1\AI\UpdateAiSettingsRequest;
use App\Http\Requests\Api\V1\AI\CompleteTaskDraftRequest;
use App\CQRS\Domains\AI\Queries\GetTaskDraft\GetTaskDraftQuery;
use App\CQRS\Domains\AI\Commands\SaveGroqKey\SaveGroqKeyCommand;
use App\CQRS\Domains\AI\Queries\GetAiSettings\GetAiSettingsQuery;
use App\CQRS\Domains\AI\Commands\RemoveGroqKey\RemoveGroqKeyCommand;
use App\CQRS\Domains\AI\Queries\DraftTaskFromText\DraftTaskFromTextQuery;
use App\CQRS\Domains\AI\Commands\UpdateAiSettings\UpdateAiSettingsCommand;
use App\CQRS\Domains\AI\Queries\DraftTaskFromAudio\DraftTaskFromAudioQuery;
use App\CQRS\Domains\AI\Commands\CompleteTaskDraft\CompleteTaskDraftCommand;

/**
 * Intelligenza artificiale: impostazioni dell'assistente vocale, chiave Groq e bozze di task dettate.
 */
class AiController extends Controller
{
    use ApiResponse;

    /**
     * Impostazioni AI dell'utente.
     *
     * @param Request $request Richiesta.
     *
     * @return JsonResponse
     */
    public function show(Request $request): JsonResponse
    {
        return $this->success(data: new AiSettingsResource(QueryBus::dispatch(new GetAiSettingsQuery(userId: $this->userId($request)))));
    }

    /**
     * Cambia le preferenze dell'assistente vocale.
     *
     * @param UpdateAiSettingsRequest $request Modifiche.
     *
     * @return JsonResponse
     */
    public function update(UpdateAiSettingsRequest $request): JsonResponse
    {
        $settings = CommandBus::dispatch(new UpdateAiSettingsCommand(userId: $this->userId($request), changes: $request->validated()));

        return $this->success(data: new AiSettingsResource($settings), message: trans('ai.settings_saved'));
    }

    /**
     * Verifica e salva la chiave Groq.
     *
     * @param SaveGroqKeyRequest $request Chiave.
     *
     * @return JsonResponse
     */
    public function saveKey(SaveGroqKeyRequest $request): JsonResponse
    {
        $settings = CommandBus::dispatch(new SaveGroqKeyCommand(userId: $this->userId($request), key: (string) $request->validated('key')));

        return $this->success(data: new AiSettingsResource($settings), message: trans('ai.key_saved'));
    }

    /**
     * Toglie la chiave Groq.
     *
     * @param Request $request Richiesta.
     *
     * @return JsonResponse
     */
    public function removeKey(Request $request): JsonResponse
    {
        $settings = CommandBus::dispatch(new RemoveGroqKeyCommand(userId: $this->userId($request)));

        return $this->success(data: new AiSettingsResource($settings), message: trans('ai.key_removed'));
    }

    /**
     * Bozza di task da un testo dettato nell'app (non salva nulla).
     *
     * @param TaskDraftTextRequest $request Testo.
     *
     * @return JsonResponse
     */
    public function draftFromText(TaskDraftTextRequest $request): JsonResponse
    {
        return $this->success(data: QueryBus::dispatch(new DraftTaskFromTextQuery(userId: $this->userId($request), text: (string) $request->validated('text'))));
    }

    /**
     * Bozza di task da una registrazione (browser senza dettatura).
     *
     * @param TaskDraftAudioRequest $request Audio.
     *
     * @return JsonResponse
     */
    public function draftFromAudio(TaskDraftAudioRequest $request): JsonResponse
    {
        /** @var UploadedFile $audio */
        $audio = $request->file('audio');

        return $this->success(data: QueryBus::dispatch(new DraftTaskFromAudioQuery(userId: $this->userId($request), audio: $audio, hint: $request->validated('hint'))));
    }

    /**
     * Bozza dettata su Telegram, da completare nel modulo.
     *
     * @param Request $request Richiesta.
     * @param string $draft Identificativo della bozza.
     *
     * @return JsonResponse
     */
    public function showDraft(Request $request, string $draft): JsonResponse
    {
        return $this->success(data: new TaskDraftResource(QueryBus::dispatch(new GetTaskDraftQuery(userId: $this->userId($request), draftId: $draft))));
    }

    /**
     * Segna la bozza come creata dall'app.
     *
     * @param CompleteTaskDraftRequest $request Task creato.
     * @param string $draft Identificativo della bozza.
     *
     * @return JsonResponse
     */
    public function completeDraft(CompleteTaskDraftRequest $request, string $draft): JsonResponse
    {
        CommandBus::dispatch(new CompleteTaskDraftCommand(userId: $this->userId($request), draftId: $draft, taskId: (int) $request->validated('task_id')));

        return $this->noContent();
    }

    /**
     * Utente autenticato.
     *
     * @param Request $request Richiesta.
     *
     * @return int
     */
    private function userId(Request $request): int
    {
        return (int) $request->user()?->getAuthIdentifier();
    }
}
