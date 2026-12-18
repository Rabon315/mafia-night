FROM php:8.3-apache
COPY index.html login.html admin.html avatar.js api.php admin-config.php schema.sql academy3d.js voice.js config.js /var/www/html/
COPY assets/ /var/www/html/assets/
RUN mkdir /var/data && chown www-data /var/data
ENV DB_DSN=sqlite:/var/data/mafia.db
CMD sed -i "s/Listen 80/Listen ${PORT:-80}/" /etc/apache2/ports.conf && apache2-foreground
