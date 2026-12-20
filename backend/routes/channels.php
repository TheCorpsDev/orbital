<?php

use App\Models\User;
use App\Support\Realtime\Channels;
use Illuminate\Support\Facades\Broadcast;

/*
|--------------------------------------------------------------------------
| Canali del tempo reale
|--------------------------------------------------------------------------
|
| Orbital ha un solo account: chiunque superi auth:sanctum è il proprietario
| e può ascoltare lo spazio di lavoro. L'autorizzazione passa da
| POST /api/v1/broadcasting/auth con il token Bearer del frontend.
|
*/

Broadcast::channel(Channels::WORKSPACE, fn (User $user): bool => true);
