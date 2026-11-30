"""
Views das telas do SISMO.

Na etapa 2 as telas são "cascas": o conteúdo é montado no navegador a partir
do simulador em JS (static/js/dados/). Na etapa 7 a mesma camada de dados do
front passa a falar com a API REST e com o WebSocket.
"""
from django.conf import settings
from django.http import Http404
from django.shortcuts import redirect, render
from django.urls import reverse

SECOES = [
    ("sala", "Sala do Sismógrafo", "dashboard:sala"),
    ("estacoes", "Estações", "dashboard:estacoes"),
    ("topicos", "Placas", "dashboard:topicos"),
    ("abalos", "Abalos", "dashboard:abalos"),
    ("comparativo", "Comparativo", "dashboard:comparativo"),
    ("laudo", "Laudo", "dashboard:laudo_indice"),
]


# Navegação do novo front (rótulos profissionais; as rotas são as mesmas de hoje).
SECOES_APP = [
    ("sala", "Visão geral", "dashboard:sala", "visao"),
    ("estacoes", "Marcas", "dashboard:estacoes", "marcas"),
    ("topicos", "Tópicos", "dashboard:topicos", "topicos"),
    ("abalos", "Crises", "dashboard:abalos", "crises"),
    ("comparativo", "Comparativo", "dashboard:comparativo", "comparativo"),
    ("laudo", "Relatórios", "dashboard:laudo_indice", "relatorios"),
]


def _ctx(secao, **extra):
    return {
        "secoes_app": [(k, rotulo, reverse(nome), icone) for k, rotulo, nome, icone in SECOES_APP],
        "secao": secao,
        "fonte_dados": settings.SISMO_FONTE_DADOS,
        "secoes": [(k, rotulo, reverse(nome)) for k, rotulo, nome in SECOES],
        **extra,
    }


def sala(request):
    return render(request, "dashboard/sala.html", _ctx("sala"))


def estacoes(request):
    return render(request, "dashboard/estacoes.html", _ctx("estacoes"))


def topicos(request):
    return render(request, "dashboard/topicos.html", _ctx("topicos"))


def abalos(request):
    return render(request, "dashboard/abalos.html", _ctx("abalos"))


def abalo_detalhe(request, abalo_id):
    return render(request, "dashboard/abalo_detalhe.html", _ctx("abalos", abalo_id=abalo_id))


def comparativo(request):
    return render(request, "dashboard/comparativo.html", _ctx("comparativo"))


def laudo_indice(request):
    return redirect("dashboard:laudo", estacao="ifood")


def laudo(request, estacao):
    return render(request, "dashboard/laudo.html", _ctx("laudo", estacao=estacao))


def componentes(request):
    """Catálogo dos componentes do novo front. Existe só com DEBUG=True."""
    if not settings.DEBUG:
        raise Http404
    return render(request, "app/componentes.html", _ctx("componentes"))
