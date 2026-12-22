FROM php:8.3-cli

# The only PHP extension the app needs: the MySQL driver used by PDO.
RUN docker-php-ext-install pdo_mysql

WORKDIR /app

# Copy the backend code into the image. (Locally, docker-compose mounts your folder
# over /app instead, so edits show up immediately.)
COPY . /app

# PHP's built-in server can run several worker processes, so one slow request
# doesn't block everyone else.
ENV PHP_CLI_SERVER_WORKERS=4

# Render tells us which port to listen on through the PORT variable (10000 if missing).
# All requests go through public/index.php, our router.
CMD ["sh", "-c", "php -S 0.0.0.0:${PORT:-10000} -t public public/index.php"]