#!/bin/sh
# SISMO na nuvem (Hugging Face Spaces / Docker): painel + coleta do Bluesky + agenda de tarefas
# no mesmo contêiner. Cada processo de fundo é reiniciado sozinho se cair.
set -e
cd "$(dirname "$0")/.."

python manage.py migrate --noinput

(while true; do python manage.py run_jetstream || true; echo "run_jetstream parou; reiniciando em 10 s"; sleep 10; done) &
(while true; do python manage.py agenda_local || true; echo "agenda_local parou; reiniciando em 10 s"; sleep 10; done) &

exec daphne -b 0.0.0.0 -p "${PORT:-7860}" sismo.asgi:application
