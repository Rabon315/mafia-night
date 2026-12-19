# Backend (PHP API) container. Legacy web client is still bundled so existing deployments keep working
# until the native apps replace it. Build from the repository root.
FROM php:8.3-apache

RUN docker-php-ext-install pdo_sqlite \
    && mkdir -p /var/data \
    && chown -R www-data:www-data /var/data

COPY backend/ /var/www/html/
COPY legacy-web/ /var/www/html/
COPY assets/ /var/www/html/assets/

ENV DB_DSN=sqlite:/var/data/mafia.db

CMD sed -i "s/Listen 80/Listen ${PORT:-80}/" /etc/apache2/ports.conf && apache2-foreground
