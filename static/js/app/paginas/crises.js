/**
 * Crises (/abalos/): KPIs, índice de crise no tempo com as crises sombreadas
 * (brush filtra a lista) e a lista de crises. Mesmos dados do front anterior:
 * /api/abalos/ e /api/estacoes/<slug>/historico/ (horas[].indice).
 */
import { dados } from "../../dados/fonte.js";
import { dataHora, duracao, escapar, int } from "../../dados/formato.js";
import { magnitudeDeZ } from "../../dados/sim.js";
import { segmentado } from "../componentes/filtros.js";
import { kpiStrip } from "../componentes/kpis.js";
import { serieTemporal } from "../componentes/serie.js";
import { sparkline } from "../componentes/sparkline.js";
import { dataTable } from "../componentes/tabela.js";
import { assinar, definir, intervalo, intervaloEfetivo, obter, ROTULO_FONTE, ROTULO_PERIODO } from "../estado.js";
import { $, HORA, fmtIndice, naJanela, passoPara, plural, prepararTela, reagrupar } from "../tela.js";

const marcas = await prepararTela({ todas: true });
// Crises ficam mais úteis olhando o mês: 30 dias por padrão quando não há período na URL.
if (!new URLSearchParams(location.search).get("periodo")) definir({ periodo: "30d" });

let todas = [], historicos = {}, status = "todos";
const ROTULO_STATUS = { ativo: "ativa", monitorando: "monitorando", encerrado: "encerrada" };

const kpis = kpiStrip($("[data-kpis]"));
const serie = serieTemporal($("[data-serie]"), {
  altura: 180, tipo: "linhas", dominioY: [0, 10], formatoY: (v) => v.toFixed(0), formatoLeitura: fmtIndice,
  descricao: "Índice de crise ao longo do tempo", aoSelecionar: (sel) => definir({ selecao: sel }),
  camadas: [{ chave: "indice", rotulo: "índice", cor: "var(--grafico-1)" }],
});
segmentado($("[data-status]"), [
  { valor: "todos", rotulo: "Todas" }, { valor: "ativo", rotulo: "Ativas" },
  { valor: "monitorando", rotulo: "Monitorando" }, { valor: "encerrado", rotulo: "Encerradas" },
], status, (v) => { status = v; render(obter()); }, { rotulo: "Status" });

const tabela = dataTable($("[data-tabela]"), {
  rotulo: "Crises registradas", chaveLinha: (a) => a.id, ordenacao: { chave: "inicio", dir: -1 },
  aoClicar: (a) => { location.href = `/abalos/${encodeURIComponent(a.id)}/`; },
  vazio: "Nenhuma crise com os filtros atuais.",
  colunas: [
    { chave: "inicio", rotulo: "Início", largura: "120px", html: (a) => `<span class="num">${dataHora(a.inicio)}</span>` },
    { chave: "duracao", rotulo: "Duração", largura: "150px", valor: (a) => (a.fim || Date.now()) - a.inicio,
      html: (a) => (a.fim ? duracao(a.fim - a.inicio) : `<span class="secundario">${duracao(Date.now() - a.inicio)} (em curso)</span>`) },
    { chave: "estacaoNome", rotulo: "Marca", largura: "120px" },
    { chave: "magnitude", rotulo: "Índice máx.", dir: true, largura: "92px", html: (a) => `<strong style="font-weight:600">${fmtIndice(a.magnitude)}</strong>` },
    { chave: "placaNome", rotulo: "Origem", classe: "trecho", ordenavel: false, html: (a) => `<span title="${escapar(a.placaNome)}">${escapar(a.placaNome)}</span>` },
    { chave: "fonte", rotulo: "Fonte dominante", largura: "128px", ordenavel: false, html: fonteDominante },
    { chave: "status", rotulo: "Status", largura: "112px", html: (a) => `<span class="selo" data-s="${a.status}">${ROTULO_STATUS[a.status] || a.status}</span>` },
    { chave: "pico", rotulo: "Pico", ordenavel: false, largura: "96px", html: (a) => sparkline(picoDe(a), { largura: 80, rotulo: "índice de crise em torno da crise" }) },
  ],
});

/** Participação das redes (campo `participacao`, disponível a partir do passo 5). */
function fonteDominante(a) {
  const p = a.participacao;
  if (!p) return '<span class="terciario" title="Separação por rede disponível a partir do passo 5">—</span>';
  const [rede, v] = Object.entries(p).sort((x, y) => y[1] - x[1])[0];
  return `<span class="rede" data-rede="${rede}">${rede === "youtube" ? "YT" : "BSKY"} ${Math.round(v * 100)}%</span>`;
}

function picoDe(a) {
  const h = historicos[a.estacao];
  if (!h) return [];
  return naJanela(h.horas, a.inicio - 6 * HORA, (a.fim || Date.now()) + 6 * HORA).map((x) => x.indice || 0);
}

async function carregar() {
  $("[data-carregando]").hidden = false;
  const [lista, hs] = await Promise.all([dados.abalos(), Promise.all(marcas.map((m) => dados.historico(m.slug)))]);
  todas = lista;
  historicos = Object.fromEntries(marcas.map((m, i) => [m.slug, hs[i]]));
  $("[data-carregando]").hidden = true;
  render(obter());
}

function render(e) {
  if (!Object.keys(historicos).length) return;
  const periodo = intervalo(e);
  const [de, ate] = intervaloEfetivo(e);
  const escolhidas = e.marca && e.marca !== "todas" ? marcas.filter((m) => m.slug === e.marca) : marcas;
  const nome = e.marca && e.marca !== "todas" ? escolhidas[0]?.nome : "todas as marcas";
  $("[data-titulo]").textContent = `Crises · ${nome}`;
  $("[data-subtitulo]").textContent = `${ROTULO_FONTE[e.fonte]} · ${e.periodo === "custom" ? `${dataHora(periodo[0])} a ${dataHora(periodo[1])}` : `últimas ${ROTULO_PERIODO[e.periodo]}`}`;

  const daMarca = todas.filter((a) => escolhidas.some((m) => m.slug === a.estacao));
  const noPeriodo = daMarca.filter((a) => (a.fim || Date.now()) >= periodo[0] && a.inicio <= periodo[1]);
  const visiveis = daMarca.filter((a) => (a.fim || Date.now()) >= de && a.inicio <= ate && (status === "todos" || a.status === status));

  // Índice: maior valor entre as marcas escolhidas, em cada instante.
  const passo = passoPara(periodo[1] - periodo[0]);
  const porT = new Map();
  for (const m of escolhidas) {
    for (const h of reagrupar(naJanela(historicos[m.slug].horas, ...periodo), passo)) porT.set(h.t, Math.max(porT.get(h.t) || 0, h.indice || 0));
  }
  const linhas = [...porT.entries()].sort((a, b) => a[0] - b[0]).map(([t, indice]) => ({ t, indice }));
  const faixas = noPeriodo.map((a) => ({ de: a.inicio, ate: a.fim || Date.now(), rotulo: `${escolhidas.length > 1 ? `${a.estacaoNome} · ` : ""}${fmtIndice(a.magnitude)}` }));
  const limite = escolhidas.length === 1 ? { valor: magnitudeDeZ(escolhidas[0].sensibilidade), rotulo: `limite ${fmtIndice(magnitudeDeZ(escolhidas[0].sensibilidade))}` } : null;
  serie.definir(linhas, { dominioX: periodo, faixas, selecao: e.selecao, limiar: limite });

  const ativas = daMarca.filter((a) => a.status !== "encerrado");
  const recorte = daMarca.filter((a) => (a.fim || Date.now()) >= de && a.inicio <= ate);
  const encerradas = recorte.filter((a) => a.fim);
  const maior = recorte.slice().sort((a, b) => b.magnitude - a.magnitude)[0];
  kpis.definir([
    { rotulo: "Crises no período", valor: recorte.length, formato: int },
    { rotulo: "Ativas agora", valor: ativas.length, formato: int, detalhe: ativas.length ? `${ativas.filter((a) => a.status === "ativo").length} ativas · ${ativas.filter((a) => a.status === "monitorando").length} em monitoramento` : "nenhuma em aberto" },
    { rotulo: "Maior índice", valor: maior ? maior.magnitude : null, formato: (v) => (v === null ? "—" : fmtIndice(v)), detalhe: maior ? maior.estacaoNome : "" },
    { rotulo: "Duração média", valor: encerradas.length ? encerradas.reduce((s, a) => s + (a.fim - a.inicio), 0) / encerradas.length : null,
      formato: (v) => (v === null ? "—" : duracao(v)), detalhe: `${plural(encerradas.length, "crise encerrada", "crises encerradas")}` },
  ]);
  $("[data-narracao]").innerHTML = !recorte.length
    ? `Nenhuma crise registrada para ${escapar(nome)} neste intervalo. O índice máximo foi ${fmtIndice(Math.max(0, ...linhas.map((l) => l.indice)))}.`
    : `${plural(recorte.length, "crise", "crises")} no intervalo${ativas.length ? `, <b>${plural(ativas.length, "ainda aberta", "ainda abertas")}</b>` : ""}. ` +
      `A maior chegou a <b>${fmtIndice(maior.magnitude)}</b> em ${escapar(maior.estacaoNome)} (${dataHora(maior.inicio)}), com origem em “${escapar(maior.placaNome)}”.`;
  tabela.definir(visiveis);
}

assinar((e) => render(e));
await carregar();
