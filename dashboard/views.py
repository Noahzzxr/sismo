"""
Views das telas do SISMO.

As telas são "cascas": o conteúdo é montado no navegador pela camada de dados
em static/js/dados/fonte.js (API REST + WebSocket, ou simulador de reserva).

Transição de front (branch etapa8-front-fontes): a Visão geral já usa o novo
front (templates/app/); as demais telas ainda são servidas a partir do front
legado (templates/legacy/, static/legacy/) até serem refeitas no passo 4.
A antiga Sala do Sismógrafo (templates/legacy/sala.html) ficou fora das rotas.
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
    return render(request, "app/visao.html", _ctx("sala"))


def estacoes(request):
    return render(request, "legacy/estacoes.html", _ctx("estacoes"))


def topicos(request):
    return render(request, "legacy/topicos.html", _ctx("topicos"))


def abalos(request):
    return render(request, "legacy/abalos.html", _ctx("abalos"))


def abalo_detalhe(request, abalo_id):
    return render(request, "legacy/abalo_detalhe.html", _ctx("abalos", abalo_id=abalo_id))


def comparativo(request):
    return render(request, "legacy/comparativo.html", _ctx("comparativo"))


def laudo_indice(request):
    return redirect("dashboard:laudo", estacao="ifood")


def laudo(request, estacao):
    return render(request, "legacy/laudo.html", _ctx("laudo", estacao=estacao))


def componentes(request):
    """Catálogo dos componentes do novo front. Existe só com DEBUG=True."""
    if not settings.DEBUG:
        raise Http404
    return render(request, "app/componentes.html", _ctx("componentes"))
