<?php

namespace App\CQRS\Domains\Groups\Commands\ReorderGroups;

use App\Models\Group;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il nuovo ordine deve contenere tutti gli insiemi esattamente una volta.
 */
class ReorderGroupsCommandValidator implements ValidatesCommandInterface
{
    /**
     * Confronta gli identificativi ricevuti con quelli esistenti.
     *
     * @param object $command Comando ReorderGroupsCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var ReorderGroupsCommand $command */
        $existing = Group::query()->pluck('id')->sort()->values()->all();
        $received = collect($command->groupIds)->sort()->values()->all();

        if ($existing !== $received) {
            throw ValidationException::withMessages(['group_ids' => trans('groups.order_mismatch')]);
        }
    }
}
