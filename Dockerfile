FROM php:8.3-apache
COPY index.html api.php schema.sql /var/www/html/
RUN mkdir /var/data && chown www-data /var/data
ENV DB_DSN=sqlite:/var/data/mafia.db
CMD sed -i "s/Listen 80/Listen ${PORT:-80}/" /etc/apache2/ports.conf && apache2-foreground
