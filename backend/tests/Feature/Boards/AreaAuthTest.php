<?php

it('richiede l\'accesso per le aree', function () {
    $this->postJson('/api/v1/boards/areas', ['name' => 'VPS'])->assertUnauthorized();
    $this->deleteJson('/api/v1/boards/areas/1')->assertUnauthorized();
});
