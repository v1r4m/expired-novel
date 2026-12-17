#!/bin/sh
set -e
cd /var/www/html

DATA=storage/database
mkdir -p "$DATA"

# APP_KEY가 없으면 한 번 만들어서 볼륨에 보관
if [ -z "$APP_KEY" ]; then
    [ -f "$DATA/app.key" ] || php -r 'echo "base64:".base64_encode(random_bytes(32));' > "$DATA/app.key"
    export APP_KEY="$(cat "$DATA/app.key")"
fi

touch "$DATA/database.sqlite"
chown -R www-data:www-data storage bootstrap/cache

php artisan migrate --force --no-interaction
# books/ 폴더의 txt를 책장으로 가져오기 (같은 파일은 갱신만 됨)
php artisan books:import
php artisan route:cache >/dev/null
php artisan view:cache >/dev/null
chown -R www-data:www-data storage bootstrap/cache

exec "$@"
