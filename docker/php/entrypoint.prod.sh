#!/bin/sh
set -e

# Il Compose del VPS passa le variabili d'ambiente; Laravel legge il proprio .env:
# lo materializziamo solo se non è stato montato esplicitamente.
if [ ! -f /var/www/html/.env ]; then
    printenv | grep -E '^(APP_|DB_|REDIS_|MAIL_|QUEUE_|CACHE_|SESSION_|LOG_|BCRYPT_|FRONTEND_URL|GITHUB_|ORBITAL_|TELEGRAM_|VAPID_|RESEND_|SANCTUM_)' > /var/www/html/.env
fi

# Configurazione, rotte ed eventi in cache: evita di rileggere decine di file a ogni richiesta (e a ogni
# giro dello scheduler). Va rifatto a ogni avvio perché la configurazione arriva dall'ambiente del
# container. Se la cache non si riesce a creare l'app parte comunque, solo più lenta.
if [ "${APP_ENV:-}" = "production" ] && [ "${ORBITAL_SKIP_CACHE:-0}" != "1" ]; then
    php artisan config:cache --no-interaction >/dev/null 2>&1 \
        && php artisan route:cache --no-interaction >/dev/null 2>&1 \
        && php artisan event:cache --no-interaction >/dev/null 2>&1 \
        || echo "entrypoint: cache di config/rotte/eventi non creata, l'avvio continua" >&2
fi

exec "$@"
