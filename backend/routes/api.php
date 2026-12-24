<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\AI\AiController;
use App\Http\Middleware\VerifyTelegramWebhookSecret;
use App\Http\Controllers\Api\V1\Roles\RoleController;
use App\Http\Controllers\Api\V1\Tasks\TaskController;
use App\Http\Middleware\VerifyGitHubWebhookSignature;
use App\Http\Controllers\Api\V1\Auth\SessionController;
use App\Http\Controllers\Api\V1\Boards\BoardController;
use App\Http\Controllers\Api\V1\Groups\GroupController;
use App\Http\Controllers\Api\V1\Issues\IssueController;
use App\Http\Controllers\Api\V1\Search\SearchController;
use App\Http\Controllers\Api\V1\Auth\TwoFactorController;
use App\Http\Controllers\Api\V1\Auth\GitHubLoginController;
use App\Http\Controllers\Api\V1\GitHub\GitHubAppController;
use App\Http\Controllers\Api\V1\Projects\ProjectController;
use App\Http\Controllers\Api\V1\Agents\AgentTokenController;
use App\Http\Controllers\Api\V1\Realtime\RealtimeController;
use App\Http\Controllers\Api\V1\Settings\SettingsController;
use App\Http\Controllers\Api\V1\Uptime\UptimeKumaController;
use App\Http\Controllers\Api\V1\AI\TelegramWebhookController;
use App\Http\Controllers\Api\V1\Health\HealthCheckController;
use App\Http\Controllers\Api\V1\Sync\GitHubWebhookController;
use App\Http\Controllers\Api\V1\Actions\WorkflowRunController;
use App\Http\Controllers\Api\V1\Repositories\RepositoryController;
use App\Http\Controllers\Api\V1\PullRequests\PullRequestController;
use App\Http\Controllers\Api\V1\Notifications\NotificationController;

/*
|--------------------------------------------------------------------------
| API v1
|--------------------------------------------------------------------------
|
| Tutte le rotte dell'app sono sotto /api/v1. Le rotte protette usano
| auth:sanctum: Orbital ha un solo account autorizzato (allowlist GitHub).
|
*/

Route::prefix('v1')->group(function (): void {
    Route::get('health', HealthCheckController::class);

    // Allegati dei task: link firmati a tempo, senza token (anteprime <img> e apertura in una nuova scheda).
    Route::get('tasks/{task}/attachments/{attachment}', [TaskController::class, 'showAttachment'])
        ->whereNumber(['task', 'attachment'])
        ->middleware('signed:relative')
        ->name('tasks.attachments.show');
    Route::get('projects/{project}/logo', [ProjectController::class, 'logo'])
        ->whereNumber('project')
        ->middleware('signed:relative')
        ->name('projects.logo');

    // Accesso: GitHub OAuth (redirect → callback → scambio del codice monouso) o password di riserva.
    Route::prefix('auth')->group(function (): void {
        Route::get('github/redirect', [GitHubLoginController::class, 'redirect']);
        Route::get('github/callback', [GitHubLoginController::class, 'callback']);
        Route::post('github/exchange', [GitHubLoginController::class, 'exchange'])->middleware('throttle:login');
        Route::post('login', [SessionController::class, 'login'])->middleware('throttle:login');
        Route::post('two-factor/challenge', [TwoFactorController::class, 'challenge'])
            ->middleware('throttle:login')
            ->name('auth.two-factor.challenge');
    });

    // Webhook del bot Telegram: autenticato dal segreto registrato con orbital:telegram-webhook.
    Route::post('telegram/webhook', TelegramWebhookController::class)
        ->middleware(VerifyTelegramWebhookSecret::class)
        ->withoutMiddleware('throttle:api');

    // Webhook della GitHub App: autenticati dalla firma, senza limite di frequenza (arrivano a raffica).
    Route::post('github/webhook', GitHubWebhookController::class)
        ->middleware(VerifyGitHubWebhookSignature::class)
        ->withoutMiddleware('throttle:api');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('auth/logout', [SessionController::class, 'logout']);
        Route::post('auth/logout-everywhere', [SessionController::class, 'logoutEverywhere']);
        Route::get('auth/sessions', [SessionController::class, 'sessions']);
        Route::delete('auth/sessions/{session}', [SessionController::class, 'revokeSession'])->whereNumber('session');
        Route::post('auth/two-factor/setup', [TwoFactorController::class, 'setup']);
        Route::post('auth/two-factor/confirm', [TwoFactorController::class, 'confirm'])->middleware('throttle:login');
        Route::post('auth/two-factor/disable', [TwoFactorController::class, 'disable'])->middleware('throttle:login');
        Route::get('me', [SessionController::class, 'me']);
        Route::post('onboarding/complete', [SessionController::class, 'completeOnboarding']);

        Route::get('github/app', [GitHubAppController::class, 'show']);
        Route::post('github/installations', [GitHubAppController::class, 'connect']);
        Route::post('github/installations/{installation}/sync', [GitHubAppController::class, 'sync'])->whereNumber('installation');

        Route::get('repositories', [RepositoryController::class, 'index']);
        Route::put('repositories/selection', [RepositoryController::class, 'saveSelection']);
        Route::patch('repositories/{repository}', [RepositoryController::class, 'update'])->whereNumber('repository');
        Route::patch('repositories/{repository}/settings', [ProjectController::class, 'updateSettings'])->whereNumber('repository');

        Route::get('overview', [ProjectController::class, 'overview']);
        Route::post('sync', [ProjectController::class, 'syncAll']);
        Route::get('projects', [ProjectController::class, 'index']);
        Route::get('agents/tokens', [AgentTokenController::class, 'index']);
        Route::post('agents/tokens', [AgentTokenController::class, 'store']);
        Route::delete('agents/tokens/{token}', [AgentTokenController::class, 'destroy'])->whereNumber('token');
        Route::get('repository-roles', [RoleController::class, 'index']);
        Route::post('repository-roles', [RoleController::class, 'store']);
        Route::put('repository-roles/order', [RoleController::class, 'reorder']);
        Route::patch('repository-roles/{role}', [RoleController::class, 'update'])->whereNumber('role');
        Route::delete('repository-roles/{role}', [RoleController::class, 'destroy'])->whereNumber('role');
        Route::post('projects', [ProjectController::class, 'store']);
        Route::put('projects/order', [ProjectController::class, 'reorder']);
        Route::get('projects/{project}', [ProjectController::class, 'show'])->whereNumber('project');
        Route::patch('projects/{project}', [ProjectController::class, 'update'])->whereNumber('project');
        Route::delete('projects/{project}', [ProjectController::class, 'destroy'])->whereNumber('project');
        Route::post('projects/{project}/logo', [ProjectController::class, 'uploadLogo'])->whereNumber('project');
        Route::delete('projects/{project}/logo', [ProjectController::class, 'removeLogo'])->whereNumber('project');
        Route::get('projects/{project}/info', [ProjectController::class, 'info'])->whereNumber('project');
        Route::post('projects/{project}/sync', [ProjectController::class, 'sync'])->whereNumber('project');

        Route::get('pull-requests', [PullRequestController::class, 'index']);
        Route::post('pull-requests/merge', [PullRequestController::class, 'bulkMerge']);
        Route::post('pull-requests/rebase', [PullRequestController::class, 'rebase']);
        Route::post('pull-requests/ignore', [PullRequestController::class, 'ignore']);
        Route::get('pull-requests/{pullRequest}', [PullRequestController::class, 'show'])->whereNumber('pullRequest');
        Route::post('pull-requests/{pullRequest}/merge', [PullRequestController::class, 'merge'])->whereNumber('pullRequest');
        Route::post('pull-requests/{pullRequest}/auto-merge', [PullRequestController::class, 'autoMerge'])->whereNumber('pullRequest');
        Route::post('pull-requests/{pullRequest}/close', [PullRequestController::class, 'close'])->whereNumber('pullRequest');
        Route::post('pull-requests/{pullRequest}/comments', [PullRequestController::class, 'comment'])->whereNumber('pullRequest');
        Route::get('runs', [WorkflowRunController::class, 'index']);
        Route::get('runs/health', [WorkflowRunController::class, 'health']);
        Route::post('runs/rerun', [WorkflowRunController::class, 'rerun']);
        Route::get('runs/{run}', [WorkflowRunController::class, 'show'])->whereNumber('run');
        Route::get('runs/{run}/jobs/{job}/log', [WorkflowRunController::class, 'log'])->whereNumber(['run', 'job']);
        Route::post('runs/{run}/cancel', [WorkflowRunController::class, 'cancel'])->whereNumber('run');
        Route::get('issues', [IssueController::class, 'index']);

        Route::get('boards', [BoardController::class, 'index']);
        Route::patch('boards/name', [BoardController::class, 'rename']);
        Route::post('boards/columns', [BoardController::class, 'storeColumn']);
        Route::put('boards/columns/order', [BoardController::class, 'reorder']);
        Route::patch('boards/columns/{column}', [BoardController::class, 'updateColumn'])->whereNumber('column');
        Route::delete('boards/columns/{column}', [BoardController::class, 'destroyColumn'])->whereNumber('column');
        Route::post('boards/projects/{project}/customize', [BoardController::class, 'customize'])->whereNumber('project');
        Route::delete('boards/projects/{project}/customize', [BoardController::class, 'reset'])->whereNumber('project');
        Route::post('boards/areas', [BoardController::class, 'storeArea']);
        Route::patch('boards/areas/{area}', [BoardController::class, 'updateArea'])->whereNumber('area');
        Route::delete('boards/areas/{area}', [BoardController::class, 'destroyArea'])->whereNumber('area');
        Route::post('boards/areas/{area}/customize', [BoardController::class, 'customizeArea'])->whereNumber('area');
        Route::delete('boards/areas/{area}/customize', [BoardController::class, 'resetArea'])->whereNumber('area');

        Route::get('uptime-kuma', [UptimeKumaController::class, 'show']);
        Route::put('uptime-kuma', [UptimeKumaController::class, 'save'])->middleware('throttle:uptime-kuma');
        Route::delete('uptime-kuma', [UptimeKumaController::class, 'destroy']);
        Route::post('uptime-kuma/check', [UptimeKumaController::class, 'check'])->middleware('throttle:uptime-kuma');
        Route::get('uptime-monitors', [UptimeKumaController::class, 'monitors']);
        Route::patch('uptime-monitors/{monitor}', [UptimeKumaController::class, 'link'])->whereNumber('monitor');

        Route::get('ai/settings', [AiController::class, 'show']);
        Route::patch('ai/settings', [AiController::class, 'update']);
        Route::put('ai/groq-key', [AiController::class, 'saveKey'])->middleware('throttle:groq-key');
        Route::delete('ai/groq-key', [AiController::class, 'removeKey']);
        Route::post('ai/task-drafts', [AiController::class, 'draftFromText'])->middleware('throttle:dictation');
        Route::post('ai/task-drafts/audio', [AiController::class, 'draftFromAudio'])->middleware('throttle:dictation');
        Route::get('ai/task-drafts/{draft}', [AiController::class, 'showDraft'])->whereUlid('draft');
        Route::post('ai/task-drafts/{draft}/complete', [AiController::class, 'completeDraft'])->whereUlid('draft');

        Route::get('tasks', [TaskController::class, 'index']);
        Route::get('tasks/board', [TaskController::class, 'board']);
        Route::get('tasks/summary', [TaskController::class, 'summary']);
        Route::post('tasks', [TaskController::class, 'store']);
        Route::get('tasks/{task}', [TaskController::class, 'show'])->whereNumber('task');
        Route::patch('tasks/{task}', [TaskController::class, 'update'])->whereNumber('task');
        Route::delete('tasks/{task}', [TaskController::class, 'destroy'])->whereNumber('task');
        Route::post('tasks/{task}/move', [TaskController::class, 'move'])->whereNumber('task');
        Route::post('tasks/{task}/checklist', [TaskController::class, 'addChecklistItem'])->whereNumber('task');
        Route::put('tasks/{task}/checklist/order', [TaskController::class, 'reorderChecklist'])->whereNumber('task');
        Route::patch('tasks/{task}/checklist/{item}', [TaskController::class, 'updateChecklistItem'])->whereNumber(['task', 'item']);
        Route::delete('tasks/{task}/checklist/{item}', [TaskController::class, 'deleteChecklistItem'])->whereNumber(['task', 'item']);
        Route::post('tasks/{task}/attachments', [TaskController::class, 'addAttachment'])->whereNumber('task');
        Route::delete('tasks/{task}/attachments/{attachment}', [TaskController::class, 'deleteAttachment'])->whereNumber(['task', 'attachment']);

        Route::get('notifications', [NotificationController::class, 'index']);
        Route::post('notifications/read', [NotificationController::class, 'markRead']);
        Route::get('notifications/settings', [NotificationController::class, 'settings']);
        Route::patch('notifications/settings', [NotificationController::class, 'updateSettings']);
        Route::post('notifications/telegram/start', [NotificationController::class, 'startTelegram']);
        Route::post('notifications/telegram/confirm', [NotificationController::class, 'confirmTelegram']);
        Route::delete('notifications/telegram', [NotificationController::class, 'disconnectTelegram']);
        Route::post('notifications/test', [NotificationController::class, 'test']);
        Route::post('notifications/mute', [NotificationController::class, 'mute']);
        Route::post('notifications/push', [NotificationController::class, 'subscribePush']);
        Route::delete('notifications/push', [NotificationController::class, 'unsubscribePush']);

        Route::get('search', SearchController::class);

        // Tempo reale: chiave pubblica e percorso del WebSocket Reverb.
        Route::get('realtime', RealtimeController::class);

        Route::get('settings', [SettingsController::class, 'show']);
        Route::patch('settings', [SettingsController::class, 'update']);

        Route::get('groups', [GroupController::class, 'index']);
        Route::post('groups', [GroupController::class, 'store']);
        Route::put('groups/order', [GroupController::class, 'reorder']);
        Route::patch('groups/{group}', [GroupController::class, 'update'])->whereNumber('group');
        Route::delete('groups/{group}', [GroupController::class, 'destroy'])->whereNumber('group');
    });
});
