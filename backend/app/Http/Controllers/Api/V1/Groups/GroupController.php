<?php

namespace App\Http\Controllers\Api\V1\Groups;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Resources\Api\V1\Groups\GroupResource;
use App\Http\Requests\Api\V1\Groups\StoreGroupRequest;
use App\Http\Requests\Api\V1\Groups\UpdateGroupRequest;
use App\Http\Requests\Api\V1\Groups\ReorderGroupsRequest;
use App\CQRS\Domains\Groups\Queries\ListGroups\ListGroupsQuery;
use App\CQRS\Domains\Groups\Commands\CreateGroup\CreateGroupCommand;
use App\CQRS\Domains\Groups\Commands\DeleteGroup\DeleteGroupCommand;
use App\CQRS\Domains\Groups\Commands\UpdateGroup\UpdateGroupCommand;
use App\CQRS\Domains\Groups\Commands\ReorderGroups\ReorderGroupsCommand;

/**
 * Insiemi di progetti: elenco, creazione, modifica, eliminazione e ordine.
 */
class GroupController extends Controller
{
    use ApiResponse;

    /**
     * Elenco degli insiemi in ordine.
     *
     * @return JsonResponse
     */
    public function index(): JsonResponse
    {
        return $this->success(data: GroupResource::collection(QueryBus::dispatch(new ListGroupsQuery)));
    }

    /**
     * Crea un insieme.
     *
     * @param StoreGroupRequest $request Dati dell'insieme.
     *
     * @return JsonResponse
     */
    public function store(StoreGroupRequest $request): JsonResponse
    {
        $group = CommandBus::dispatch(new CreateGroupCommand(
            name: trim((string) $request->validated('name')),
            color: GroupColor::from((string) $request->validated('color')),
            icon: LabelIcon::tryFrom((string) $request->validated('icon', LabelIcon::Tag->value)) ?? LabelIcon::Tag,
            description: $this->description($request->validated('description')),
        ));

        return $this->created(data: new GroupResource($group), message: trans('groups.created'));
    }

    /**
     * Modifica un insieme.
     *
     * @param UpdateGroupRequest $request Modifiche.
     * @param int $group Identificativo dell'insieme.
     *
     * @return JsonResponse
     */
    public function update(UpdateGroupRequest $request, int $group): JsonResponse
    {
        $name = $request->validated('name');
        $color = $request->validated('color');
        $icon = $request->validated('icon');

        $updated = CommandBus::dispatch(new UpdateGroupCommand(
            groupId: $group,
            name: is_string($name) ? trim($name) : null,
            color: is_string($color) ? GroupColor::from($color) : null,
            icon: is_string($icon) ? LabelIcon::from($icon) : null,
            changeDescription: array_key_exists('description', $request->validated()),
            description: $this->description($request->validated('description')),
        ));

        return $this->success(data: new GroupResource($updated), message: trans('groups.updated'));
    }

    /**
     * Elimina un insieme.
     *
     * @param int $group Identificativo dell'insieme.
     *
     * @return JsonResponse
     */
    public function destroy(int $group): JsonResponse
    {
        CommandBus::dispatch(new DeleteGroupCommand(groupId: $group));

        return $this->success(message: trans('groups.deleted'));
    }

    /**
     * Salva il nuovo ordine degli insiemi.
     *
     * @param ReorderGroupsRequest $request Nuovo ordine.
     *
     * @return JsonResponse
     */
    public function reorder(ReorderGroupsRequest $request): JsonResponse
    {
        CommandBus::dispatch(new ReorderGroupsCommand(groupIds: array_map('intval', $request->validated('group_ids'))));

        return $this->success(message: trans('groups.reordered'));
    }

    /**
     * Descrizione ripulita: vuota diventa assente.
     *
     * @param mixed $value Valore ricevuto.
     *
     * @return string|null
     */
    private function description(mixed $value): ?string
    {
        $text = is_string($value) ? trim($value) : '';

        return $text !== '' ? $text : null;
    }
}
