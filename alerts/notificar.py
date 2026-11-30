"""
Avisos de abalo.

- Interno: registro em Notification + evento no WebSocket (grupo da estação e
  grupo global "alertas", que alimenta o contador do cabeçalho em todas as telas).
- E-mail: para abalo novo e réplica, se a estação pedir. Enviado por tarefa
  Celery depois do commit, para não travar a detecção.
"""
import logging

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from realtime.publicar import publicar, publicar_grupo

from .models import Notification, Quake

log = logging.getLogger("sismo.alertas")

GRUPO_GLOBAL = "alertas"
EVENTOS_REGISTRADOS = {"novo": Notification.Event.NEW, "replica": Notification.Event.REPLICA, "encerrado": Notification.Event.CLOSED}
EVENTOS_EMAIL = {"novo", "replica"}


def abalo_para_evento(q: Quake, evento=None):
    from api.painel import abalo, epicentro  # import tardio: evita ciclo entre apps

    return {**abalo(q), "evento": evento, "epicentro": epicentro(q)[:5]}


def destinatarios(station):
    return [e for e in (station.alert_recipients or settings.ALERT_EMAIL_TO) if e]


def notificar(quake: Quake, evento: str):
    tipo = "abalo.novo" if evento == "novo" else "abalo.atualizado"
    dados = abalo_para_evento(quake, evento)
    transaction.on_commit(lambda: (publicar(quake.station.slug, tipo, dados), publicar_grupo(GRUPO_GLOBAL, tipo, dados)))

    if evento in EVENTOS_REGISTRADOS:
        Notification.objects.create(quake=quake, channel=Notification.Channel.INTERNAL,
                                    event=EVENTOS_REGISTRADOS[evento], sent_at=timezone.now())
    if evento in EVENTOS_EMAIL and quake.station.alert_email and destinatarios(quake.station):
        from .tasks import enviar_email_abalo

        transaction.on_commit(lambda: enviar_email_abalo.delay(quake.id, evento))
