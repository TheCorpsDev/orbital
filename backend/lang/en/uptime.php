<?php

return [
    'saved' => 'Uptime Kuma connected.',
    'disconnected' => 'Uptime Kuma disconnected.',
    'checked' => '{0} Connection successful: no monitors read.|{1} Connection successful: 1 monitor read.|[2,*] Connection successful: :count monitors read.',
    'linked' => 'Monitor linked to the project.',
    'unlinked' => 'Monitor unlinked.',
    'url_format' => 'Enter the full Uptime Kuma address, for example https://uptime.example.com.',
    'key_format' => 'The API key cannot contain spaces.',
    'key_required' => 'Paste the API key created in Uptime Kuma › Settings › API Keys.',
    'key_invalid' => 'Uptime Kuma rejected the API key: check that it is active.',
    'not_kuma' => 'Uptime Kuma does not answer at this address: check the address.',
    'unreachable' => 'Uptime Kuma does not respond at this address: try again shortly.',
    'project_not_found' => 'The project does not exist or you no longer follow it.',
    'errors' => [
        'unreachable' => 'Uptime Kuma does not respond: service status is not up to date.',
        'unauthorized' => 'Uptime Kuma rejected the API key: create a new one and replace it.',
        'invalid_response' => 'Uptime Kuma no longer answers at the saved address: check the address.',
    ],
    'alerts' => [
        'down' => 'Service down: :name',
        'recovered' => 'Back online: :name',
    ],
];
