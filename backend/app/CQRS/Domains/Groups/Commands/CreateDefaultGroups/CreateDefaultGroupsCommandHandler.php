<?php

namespace App\CQRS\Domains\Groups\Commands\CreateDefaultGroups;

use App\Models\Group;
use App\Enums\GroupColor;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Crea Personali, Clienti, Open source e Infrastruttura al primo accesso.
 */
class CreateDefaultGroupsCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea gli insiemi predefiniti solo se la tabella è vuota.
     *
     * @param CreateDefaultGroupsCommand $command Comando senza parametri.
     *
     * @return void
     */
    public function handle(CreateDefaultGroupsCommand $command): void
    {
        if (Group::query()->exists()) {
            return;
        }

        $defaults = [
            ['personal', GroupColor::Blue],
            ['clients', GroupColor::Violet],
            ['open_source', GroupColor::Green],
            ['infrastructure', GroupColor::Orange],
        ];

        foreach ($defaults as $position => [$key, $color]) {
            Group::create([
                'name' => trans('groups.defaults.' . $key),
                'color' => $color,
                'position' => $position,
            ]);
        }
    }
}
