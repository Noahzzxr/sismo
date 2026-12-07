#!/bin/sh
# SISMO na nuvem (Docker): aplica as migrações e sobe painel + coleta do Bluesky + agenda
# num só processo (core/management/commands/rodar_nuvem.py).
set -e
cd "$(dirname "$0")/.."
python manage.py migrate --noinput
# Cria o admin (login padrão admin; pode ser trocado pelas variáveis no Render). Ignora se já existir.
export DJANGO_SUPERUSER_USERNAME="${DJANGO_SUPERUSER_USERNAME:-admin}"
export DJANGO_SUPERUSER_PASSWORD="${DJANGO_SUPERUSER_PASSWORD:-Sismo-62c0f135}"
python manage.py createsuperuser --noinput --email "${DJANGO_SUPERUSER_EMAIL:-admin@sismo.local}" || true
exec python manage.py rodar_nuvem --porta "${PORT:-8000}"
