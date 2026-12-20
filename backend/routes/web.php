<?php

use Illuminate\Support\Facades\Route;

// Il backend espone solo API: la root rimanda al frontend React.
Route::get('/', fn () => redirect()->away(config('app.frontend_url')));
