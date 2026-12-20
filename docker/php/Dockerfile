FROM php:8.4-fpm-alpine

RUN apk add --no-cache \
    git \
    curl \
    libzip-dev \
    oniguruma-dev \
    icu-dev \
    linux-headers \
    $PHPIZE_DEPS

RUN docker-php-ext-install \
        pdo_mysql \
        mbstring \
        pcntl \
        bcmath \
        intl \
        zip \
        opcache

RUN pecl install redis && docker-php-ext-enable redis

COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

RUN addgroup -g 1000 orbital && adduser -u 1000 -G orbital -s /bin/sh -D orbital

WORKDIR /var/www/html

USER orbital
