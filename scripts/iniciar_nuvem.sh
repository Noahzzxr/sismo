#!/bin/sh
# SISMO na nuvem (Docker): aplica as migrações e sobe painel + coleta do Bluesky + agenda
# num só processo (core/management/commands/rodar_nuvem.py).
set -e
cd "$(dirname "$0")/.."
python manage.py migrate --noinput
# Cria o admin a partir de DJANGO_SUPERUSER_USERNAME/DJANGO_SUPERUSER_PASSWORD (se definidos e ainda não existir).
if [ -n "$DJANGO_SUPERUSER_USERNAME" ] && [ -n "$DJANGO_SUPERUSER_PASSWORD" ]; then
  python manage.py createsuperuser --noinput --email "${DJANGO_SUPERUSER_EMAIL:-admin@sismo.local}" || true
fi
exec python manage.py rodar_nuvem --porta "${PORT:-8000}"
