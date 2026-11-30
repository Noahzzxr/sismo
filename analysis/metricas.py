"""Agregação em janelas de 15 minutos (MetricWindow)."""
from datetime import timedelta

from django.db.models import Avg, Count, F, Q, Sum

from sources.models import Post

from .models import MetricWindow

JANELA = timedelta(minutes=15)


def inicio_janela(dt):
    return dt.replace(minute=dt.minute - dt.minute % 15, second=0, microsecond=0)


def recalcular_janela(station_id, inicio):
    """Recalcula (idempotente) a janela [inicio, inicio + 15 min) da estação."""
    qs = Post.objects.filter(station_id=station_id, created_at__gte=inicio, created_at__lt=inicio + JANELA)
    ag = qs.aggregate(
        volume=Count("id"),
        pos=Count("id", filter=Q(sentiment__label="pos")),
        neu=Count("id", filter=Q(sentiment__label="neu")),
        neg=Count("id", filter=Q(sentiment__label="neg")),
        engajamento=Sum(F("likes") + 2 * F("reposts") + F("replies")),
        score=Avg("sentiment__score"),
    )
    if not ag["volume"]:
        MetricWindow.objects.filter(station_id=station_id, window_start=inicio).delete()
        return None
    janela, _ = MetricWindow.objects.update_or_create(
        station_id=station_id, window_start=inicio,
        defaults=dict(
            volume=ag["volume"], pos_count=ag["pos"], neu_count=ag["neu"], neg_count=ag["neg"],
            engagement=ag["engajamento"] or 0, avg_score=round(ag["score"] or 0.0, 4),
        ),
    )
    return janela


def recalcular_para_posts(posts):
    """Recalcula cada janela tocada por uma lista de posts (sem repetir)."""
    janelas = {(p.station_id, inicio_janela(p.created_at)) for p in posts}
    return [recalcular_janela(sid, ini) for sid, ini in sorted(janelas)]
