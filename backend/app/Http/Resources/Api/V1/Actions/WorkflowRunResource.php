<?php

namespace App\Http\Resources\Api\V1\Actions;

use App\Models\WorkflowRun;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Api\V1\Projects\RepositorySummaryResource;

/**
 * Esecuzione di un workflow con esito sintetico (ok, fail, run, skip).
 *
 * @mixin WorkflowRun
 */
class WorkflowRunResource extends JsonResource
{
    /**
     * Trasforma l'esecuzione in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'github_id' => $this->github_id,
            'workflow' => $this->workflow_name,
            'run_number' => $this->run_number,
            'run_attempt' => $this->run_attempt,
            'event' => $this->event,
            'status' => $this->status,
            'conclusion' => $this->conclusion,
            'outcome' => $this->outcome(),
            'branch' => $this->head_branch,
            'sha' => $this->head_sha,
            'title' => $this->display_title,
            'actor' => $this->actor_login,
            'html_url' => $this->html_url,
            'pull_request_number' => $this->pull_request_number,
            'started_at' => $this->run_started_at?->toIso8601String(),
            'duration_seconds' => $this->duration_seconds,
            'repository' => new RepositorySummaryResource($this->whenLoaded('repository')),
        ];
    }
}
