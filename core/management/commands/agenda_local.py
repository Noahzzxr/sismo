"""
Agendador local para rodar sem Docker/Redis (desenvolvimento e apresentação).

Lê o mesmo CELERY_BEAT_SCHEDULE do settings e executa cada tarefa no seu
intervalo, em sequência, neste processo. Em produção quem faz isso é o
Celery Beat + worker (docker compose: serviços beat e worker).
"""
import time

from celery import current_app
from django.conf import settings
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Executa as tarefas periódicas do Celery Beat sem Redis (modo local)."

    def add_arguments(self, parser):
        parser.add_argument("--sem-coleta", action="store_true", help="Não chama as APIs externas (só análise, tópicos e abalos).")
        parser.add_argument("--uma-vez", action="store_true", help="Executa cada tarefa uma vez e sai.")

    def handle(self, sem_coleta=False, uma_vez=False, **o):
        agenda = {nome: cfg for nome, cfg in settings.CELERY_BEAT_SCHEDULE.items()
                  if not (sem_coleta and cfg["task"].startswith("sources."))}
        proxima = {nome: 0.0 for nome in agenda}
        self.stdout.write(self.style.SUCCESS(f"Agenda local com {len(agenda)} tarefas: {', '.join(agenda)}"))
        while True:
            agora = time.monotonic()
            for nome, cfg in agenda.items():
                if agora < proxima[nome]:
                    continue
                inicio = time.monotonic()
                try:
                    current_app.tasks[cfg["task"]].apply()
                    self.stdout.write(f"{time.strftime('%H:%M:%S')} ok   {nome} ({time.monotonic() - inicio:.1f}s)")
                except Exception as exc:
                    self.stderr.write(f"{time.strftime('%H:%M:%S')} erro {nome}: {exc}")
                proxima[nome] = time.monotonic() + cfg["schedule"]
            if uma_vez:
                return
            time.sleep(5)
