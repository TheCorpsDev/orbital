<?php

namespace App\Http\Controllers\Api\V1\Sync;

use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\CQRS\Domains\Sync\Commands\HandleGitHubWebhook\HandleGitHubWebhookCommand;

/**
 * Riceve i webhook della GitHub App (firma già verificata dal middleware).
 */
class GitHubWebhookController extends Controller
{
    use ApiResponse;

    /**
     * Applica l'evento.
     *
     * @param Request $request Richiesta firmata da GitHub.
     *
     * @return JsonResponse
     */
    public function __invoke(Request $request): JsonResponse
    {
        $result = CommandBus::dispatch(new HandleGitHubWebhookCommand(
            event: (string) $request->header('X-GitHub-Event'),
            payload: (array) $request->json()->all(),
        ));

        return $this->success(data: ['result' => $result]);
    }
}
