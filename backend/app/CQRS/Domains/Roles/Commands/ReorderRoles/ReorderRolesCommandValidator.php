<?php

namespace App\CQRS\Domains\Roles\Commands\ReorderRoles;

use App\Models\RepositoryRole;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il nuovo ordine deve contenere tutti i ruoli esattamente una volta.
 */
class ReorderRolesCommandValidator implements ValidatesCommandInterface
{
    /**
     * Confronta gli identificativi ricevuti con quelli esistenti.
     *
     * @param object $command Comando ReorderRolesCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var ReorderRolesCommand $command */
        $existing = RepositoryRole::query()->pluck('id')->sort()->values()->all();
        $received = collect($command->roleIds)->sort()->values()->all();

        if ($existing !== $received) {
            throw ValidationException::withMessages(['role_ids' => trans('roles.order_mismatch')]);
        }
    }
}
