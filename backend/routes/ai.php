<?php

use Laravel\Mcp\Facades\Mcp;
use App\Mcp\Servers\OrbitalServer;
use App\Http\Middleware\AuthenticateAgent;

/*
|--------------------------------------------------------------------------
| Server MCP
|--------------------------------------------------------------------------
|
| Claude Code, Codex e gli altri agenti si collegano qui con una chiave creata in
| Impostazioni › Agenti (intestazione Authorization: Bearer orb_…).
|
*/

Mcp::web('/api/mcp', OrbitalServer::class)->middleware([AuthenticateAgent::class, 'throttle:mcp']);
