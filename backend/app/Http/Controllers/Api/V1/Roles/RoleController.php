<?php

namespace App\Http\Controllers\Api\V1\Roles;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Resources\Api\V1\Roles\RoleResource;
use App\Http\Requests\Api\V1\Roles\StoreRoleRequest;
use App\Http\Requests\Api\V1\Roles\DeleteRoleRequest;
use App\Http\Requests\Api\V1\Roles\ReorderRolesRequest;
use App\CQRS\Domains\Roles\Queries\ListRoles\ListRolesQuery;
use App\CQRS\Domains\Roles\Commands\CreateRole\CreateRoleCommand;
use App\CQRS\Domains\Roles\Commands\DeleteRole\DeleteRoleCommand;
use App\CQRS\Domains\Roles\Commands\UpdateRole\UpdateRoleCommand;
use App\CQRS\Domains\Roles\Commands\ReorderRoles\ReorderRolesCommand;

/**
 * Ruoli dei repository: elenco, creazione, modifica ed eliminazione.
 */
class RoleController extends Controller
{
    use ApiResponse;

    /**
     * Elenco dei ruoli.
     *
     * @return JsonResponse
     */
    public function index(): JsonResponse
    {
        return $this->success(data: RoleResource::collection(QueryBus::dispatch(new ListRolesQuery)));
    }

    /**
     * Crea un ruolo.
     *
     * @param StoreRoleRequest $request Dati del ruolo.
     *
     * @return JsonResponse
     */
    public function store(StoreRoleRequest $request): JsonResponse
    {
        $role = CommandBus::dispatch(new CreateRoleCommand(
            name: $request->validated('name'),
            color: GroupColor::tryFrom((string) $request->validated('color', GroupColor::Gray->value)) ?? GroupColor::Gray,
            icon: LabelIcon::tryFrom((string) $request->validated('icon', LabelIcon::Layers->value)) ?? LabelIcon::Layers,
            description: $this->description($request->validated('description')),
        ));

        return $this->created(data: new RoleResource($role), message: trans('roles.created'));
    }

    /**
     * Modifica nome, aspetto e descrizione di un ruolo o lo rende quello principale.
     *
     * @param StoreRoleRequest $request Modifiche.
     * @param int $role Identificativo del ruolo.
     *
     * @return JsonResponse
     */
    public function update(StoreRoleRequest $request, int $role): JsonResponse
    {
        $color = $request->validated('color');
        $icon = $request->validated('icon');

        $updated = CommandBus::dispatch(new UpdateRoleCommand(
            roleId: $role,
            name: $request->validated('name'),
            color: is_string($color) ? GroupColor::from($color) : null,
            icon: is_string($icon) ? LabelIcon::from($icon) : null,
            changeDescription: array_key_exists('description', $request->validated()),
            description: $this->description($request->validated('description')),
            makeMain: (bool) $request->validated('is_main', false),
        ));

        return $this->success(data: new RoleResource($updated), message: trans('roles.updated'));
    }

    /**
     * Salva il nuovo ordine dei ruoli.
     *
     * @param ReorderRolesRequest $request Nuovo ordine.
     *
     * @return JsonResponse
     */
    public function reorder(ReorderRolesRequest $request): JsonResponse
    {
        CommandBus::dispatch(new ReorderRolesCommand(roleIds: array_map('intval', $request->validated('role_ids'))));

        return $this->success(message: trans('roles.reordered'));
    }

    /**
     * Elimina un ruolo, spostando i suoi repository su un altro.
     *
     * @param DeleteRoleRequest $request Ruolo di destinazione.
     * @param int $role Identificativo del ruolo.
     *
     * @return JsonResponse
     */
    public function destroy(DeleteRoleRequest $request, int $role): JsonResponse
    {
        $moveTo = $request->validated('move_to');

        CommandBus::dispatch(new DeleteRoleCommand(roleId: $role, moveTo: $moveTo !== null ? (int) $moveTo : null));

        return $this->success(message: trans('roles.deleted'));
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
