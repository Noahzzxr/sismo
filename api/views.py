from datetime import timedelta

from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from alerts.models import Quake
from core.models import Station

from . import painel
from .serializers import StationSerializer


FONTES_VALIDAS = {"bluesky", "youtube"}


def fonte_do_pedido(request):
    """Lê ?fonte=. Vazio ou "combinado" = None (combinado); valor inválido = erro 400."""
    valor = (request.query_params.get("fonte") or "").strip().lower()
    if valor in ("", "combinado"):
        return None
    if valor not in FONTES_VALIDAS:
        raise ValidationError({"fonte": f'Valor inválido "{valor}". Use bluesky, youtube ou combinado.'})
    return valor


class StationViewSet(viewsets.ModelViewSet):
    """Estações: leitura pública; criar, editar e pausar exige login."""

    queryset = Station.objects.all()
    serializer_class = StationSerializer
    lookup_field = "slug"
    pagination_class = None
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    @action(detail=True, methods=["get"])
    def historico(self, request, slug=None):
        """Painel completo da estação (30 dias): séries horárias, placas, hashtags, abalos e composição.
        `?fonte=bluesky|youtube` restringe à rede; sem o parâmetro, combinado (comportamento original)."""
        return Response(painel.historico(self.get_object(), fonte=fonte_do_pedido(request)))

    @action(detail=True, methods=["get"])
    def recentes(self, request, slug=None):
        """Posts analisados dos últimos minutos (pré-carga do sismograma)."""
        return Response(painel.recentes(self.get_object(), int(request.query_params.get("segundos", 240)),
                                       min(1000, int(request.query_params.get("limite", 400)))))


class AbalosView(APIView):
    """Abalos dos últimos N dias (padrão 30), de todas as estações ou de uma."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        dias = int(request.query_params.get("dias", 30))
        qs = (Quake.objects.filter(started_at__gte=timezone.now() - timedelta(days=dias))
              .select_related("station").prefetch_related("replicas", "topics").order_by("-started_at"))
        if request.query_params.get("estacao"):
            qs = qs.filter(station__slug=request.query_params["estacao"])
        fonte = fonte_do_pedido(request)
        qs = qs.filter(source=fonte) if fonte else qs.filter(source__isnull=True)  # sem ?fonte=: só combinado (original)
        if request.query_params.get("status"):
            qs = qs.filter(status__in=request.query_params["status"].split(","))
        return Response([painel.abalo(q) for q in qs])


class StatusView(APIView):
    """Estado das fontes para o cabeçalho: Jetstream ao vivo?, última coleta do YouTube, cota do dia."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        from sources.models import CollectorState, QuotaUsage
        from sources.youtube.cota import situacao

        agora = timezone.now()
        cursor = (CollectorState.objects.filter(key="jetstream.cursor").values_list("value", flat=True).first() or {}).get("time_us")
        ultimo_bsky = cursor // 1000 if cursor else None
        ultima_yt = QuotaUsage.objects.order_by("-called_at").values_list("called_at", flat=True).first()
        cota = situacao(agora)
        return Response({
            "agora": painel.ms(agora),
            "bluesky": {"ultimoEvento": ultimo_bsky, "aoVivo": bool(ultimo_bsky and painel.ms(agora) - ultimo_bsky < 120_000)},
            "youtube": {"ultimaColeta": painel.ms(ultima_yt), "cotaUsada": cota["usado"], "cotaLimite": cota["limite"], "bloqueada": cota["bloqueada"]},
        })


class AbaloDetalheView(APIView):
    """Boletim de um abalo pelo código (AB-01-261130-0042): curva, epicentro e tópicos."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, codigo):
        q = painel.quake_por_codigo(codigo)
        if not q:
            raise NotFound("Abalo não encontrado.")
        return Response({**painel.abalo(q), "curva": painel.curva_abalo(q),
                         "epicentro": painel.epicentro(q), "topicos": painel.topicos_do_abalo(q)})

