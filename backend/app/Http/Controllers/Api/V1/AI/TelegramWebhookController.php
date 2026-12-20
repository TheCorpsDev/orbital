<?php

namespace App\Http\Controllers\Api\V1\AI;

use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\CQRS\Domains\AI\Commands\QueueTelegramUpdate\QueueTelegramUpdateCommand;

/**
 * Webhook del bot Telegram: mette in coda l'aggiornamento e risponde subito.
 */
class TelegramWebhookController extends Controller
{
    use ApiResponse;

    /**
     * Riceve un aggiornamento.
     *
     * @param Request $request Aggiornamento della Bot API.
     *
     * @return JsonResponse
     */
    public function __invoke(Request $request): JsonResponse
    {
        CommandBus::dispatch(new QueueTelegramUpdateCommand(update: (array) $request->json()->all()));

        return $this->success();
    }
}
