/**
 * Visão geral (/): KPIs, menções por sentimento + índice de crise (eixo de
 * tempo compartilhado, brush e mira sincronizada), feed e tópicos em alta.
 * Dados: os mesmos endpoints e WebSocket do front anterior (docs/contrato-front.md).
 */
import { dados, MODO } from "../../dados/fonte.js";
import { dataHora, escapar, hora, horaCurta, int, mag, marca as comArtigo, pct } from "../../dados/formato.js";
import { magnitudeDeZ } from "../../dados/sim.js";
import { barraFiltros } from "../componentes/filtros.js";
import { kpiStrip } from "../componentes/kpis.js";
import { formatarInstante, serieTemporal } from "../componentes/serie.js";
import { sparkline } from "../componentes/sparkline.js";
import { celulas, dataTable } from "../componentes/tabela.js";
import { assinar, definir, intervalo, intervaloEfetivo, obter, ROTULO_FONTE, ROTULO_PERIODO } from "../estado.js";
import { definirConexao, iniciarShell } from "../shell.js";

const $ = (s) => document.querySelector(s);
const HORA = 3600e3;
iniciarShell();

const marcas = await dados.estacoes();
if (!marcas.length) {
  $("#conteudo").innerHTML = '<p class="tabela-vazia">Nenhuma marca cadastrada. Cadastre uma em <a href="/estacoes/">Marcas</a>.</p>';
  throw new Error("sem marcas");
}
const inicial = obter();
// Compatibilidade com links antigos: /?estacao=ifood
const legado = new URLSearchParams(location.search).get("estacao");
if (!inicial.marca || !marcas.some((m) => m.slug === inicial.marca)) {
  definir({ marca: marcas.some((m) => m.slug === legado) ? legado : marcas[0].slug });
}
if (legado) { const q = new URLSearchParams(location.search); q.delete("estacao"); history.replaceState(null, "", `${location.pathname}?${q}`); }
barraFiltros($("[data-filtros]"), { marcas });

// --- Componentes ---------------------------------------------------------------
const kpis = kpiStrip($("[data-kpis]"));
const aoSelecionar = (sel) => definir({ selecao: sel });
const serieVolume = serieTemporal($("[data-serie-volume]"), {
  altura: 230, tipo: "empilhado", aoSelecionar, descricao: "Menções por hora, empilhadas por sentimento",
  camadas: [
    { chave: "neg", rotulo: "negativas", cor: "var(--neg)" },
    { chave: "neu", rotulo: "neutras", cor: "var(--neu)" },
    { chave: "pos", rotulo: "positivas", cor: "var(--pos)" },
  ],
});
const fmtIndice = (v) => mag(v).replace(".", ",");
const serieIndice = serieTemporal($("[data-serie-indice]"), {
  altura: 110, tipo: "linhas", aoSelecionar, formatoY: (v) => v.toFixed(0), formatoLeitura: fmtIndice,
  descricao: "Índice de crise por hora (0 a 10)", dominioY: [0, 10],
  camadas: [{ chave: "indice", rotulo: "índice", cor: "var(--grafico-1)" }],
});

const feed = dataTable($("[data-feed]"), {
  rotulo: "Feed de menções", alturaMax: 460, limite: 500, vazio: "Nenhuma menção com os filtros atuais.",
  chaveLinha: (p) => p.id, aoClicar: () => {},
  colunas: [
    { chave: "criado", rotulo: "Horário", largura: "92px", html: (p) => `<span class="num">${formatarHora(p.criado)}</span>`, valor: (p) => p.criado },
    { chave: "fonte", rotulo: "Fonte", largura: "64px", html: (p) => celulas.rede(p.fonte) },
    { chave: "texto", rotulo: "Trecho", classe: "trecho", ordenavel: false, html: (p) => `<span title="${escapar(p.texto)}">${escapar(p.texto)}</span>` },
    { chave: "sent", rotulo: "Sentimento", largura: "104px", valor: (p) => p.sentimento.score, html: (p) => celulas.sentimento(p.sentimento) },
    { chave: "eng", rotulo: "Engaj.", dir: true, largura: "72px", valor: engajamento, html: (p) => int(engajamento(p)) },
  ],
});
const topicos = dataTable($("[data-topicos]"), {
  rotulo: "Tópicos em alta", alturaMax: 460, limite: 50, vazio: "Sem tópicos calculados para esta marca ainda.",
  chaveLinha: (t) => t.id, aoClicar: (t) => definir({ termo: obter().termo === t.nome ? null : t.nome }, { historico: "push" }),
  ordenacao: { chave: "crescimento", dir: -1 },
  colunas: [
    { chave: "nome", rotulo: "Tópico", classe: "duas-linhas", html: (t) => `${escapar(t.nome)}<span class="rotulo-topico">${escapar(t.rotulo)}</span>` },
    { chave: "volume", rotulo: "Vol.", dir: true, largura: "52px", html: (t) => int(t.volume) },
    { chave: "crescimento", rotulo: "Cresc.", dir: true, largura: "64px", html: (t) => sinal(t.crescimento) },
    { chave: "sentimento", rotulo: "Sent.", dir: true, largura: "56px", html: (t) => `<span class="metrica-sentimento" data-s="${t.sentimento < -0.15 ? "neg" : t.sentimento > 0.15 ? "pos" : "neu"}">${t.sentimento >= 0 ? "+" : "−"}${Math.abs(t.sentimento).toFixed(2).replace(".", ",")}</span>` },
    { chave: "serie", rotulo: "14 dias", ordenavel: false, largura: "64px", html: (t) => sparkline(t.serie.slice(-14), { largura: 56, rotulo: `menções diárias de ${t.nome}` }) },
  ],
});

function engajamento(p) { return (p.likes || 0) + 2 * (p.reposts || 0) + (p.replies || 0); }
function sinal(v) { const p = Math.round(v * 100); return `${p > 0 ? "+" : p < 0 ? "−" : ""}${Math.abs(p)}%`; }
function formatarHora(t) { const [de, ate] = intervalo(); return ate - de > 864e5 ? dataHora(t) : hora(t); }
const normalizar = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// --- Estado da tela ------------------------------------------------------------
let hist = null;          // /api/estacoes/<slug>/historico/
let posts = [];           // feed carregado (mais novo primeiro)
let indiceAtual = null;   // último metricas.tick
let canal = null;
let slugCarregado = null;
let redesenhoPendente = false;

async function carregar(slug) {
  $("[data-carregando]").hidden = false;
  const [h, recentes] = await Promise.all([
    dados.historico(slug),
    MODO === "api"
      ? fetch(`/api/estacoes/${encodeURIComponent(slug)}/recentes/?segundos=${30 * 86400}&limite=1000`).then((r) => r.json())
      : Promise.resolve([]),
  ]);
  if (slug !== obter().marca) return;
  hist = h;
  posts = recentes.slice().reverse();
  slugCarregado = slug;
  $("[data-carregando]").hidden = true;
  conectar(slug);
  render(obter(), new Set(["tudo"]));
}

function conectar(slug) {
  canal?.fechar();
  indiceAtual = null;
  canal = dados.conectar(slug);
  const status = $("[data-feed-status]");
  canal.on("conexao", (c) => {
    const vivo = c.estado === "aberta";
    status.querySelector(".ponto").dataset.estado = vivo ? "vivo" : "parado";
    status.querySelector("span:last-child").textContent = vivo ? "ao vivo" : c.estado === "caindo" ? "reconectando" : "desconectado";
    if (MODO === "simulador") definirConexao("aberta", "simulador");
  });
  canal.on("recentes", (lista) => {
    if (MODO !== "simulador") return; // no modo API o feed vem do endpoint (janela maior)
    posts = lista.slice().reverse();
    render(obter(), new Set(["feed"]));
  });
  canal.on("post.novo", (p) => {
    if (posts.some((x) => x.id === p.id)) return;
    posts.unshift(p);
    if (posts.length > 2000) posts.length = 2000;
    somarNaHora(p);
    const e = obter();
    const [, ate] = intervalo(e);
    if (!e.selecao && ate >= Date.now() - 60e3 && passaFiltros(p, e)) feed.inserirNoTopo([p]);
    agendarRedesenho();
  });
  canal.on("metricas.tick", (m) => {
    indiceAtual = m.magnitude;
    const ultima = hist?.horas.at(-1);
    if (ultima && m.t - ultima.t < HORA) ultima.indice = Math.max(ultima.indice || 0, m.magnitude);
    agendarRedesenho();
  });
  canal.on("abalo.novo", () => recarregarHistorico());
  canal.on("abalo.atualizado", () => recarregarHistorico());
}

/** Post ao vivo entra na hora corrente do gráfico (sem esperar a próxima agregação). */
function somarNaHora(p) {
  if (!hist) return;
  let h = hist.horas.at(-1);
  if (p.criado >= h.t + HORA) {
    h = { t: h.t + HORA, vol: 0, neg: 0, pos: 0, eng: 0, indice: indiceAtual || 0, esperado: 0, abalo: null };
    hist.horas.push(h);
  }
  if (p.criado < h.t) return;
  const n = h.vol, s = p.sentimento.rotulo;
  h.neg = (h.neg * n + (s === "neg" ? 1 : 0)) / (n + 1);
  h.pos = (h.pos * n + (s === "pos" ? 1 : 0)) / (n + 1);
  h.vol = n + 1;
  h.eng = (h.eng || 0) + engajamento(p);
}

function agendarRedesenho() {
  if (redesenhoPendente) return;
  redesenhoPendente = true;
  setTimeout(() => { redesenhoPendente = false; render(obter(), new Set(["vivo"])); }, 1000); // throttle de 1 s
}

async function recarregarHistorico() {
  const slug = obter().marca;
  hist = await fetch(`/api/estacoes/${encodeURIComponent(slug)}/historico/`).then((r) => r.json());
  render(obter(), new Set(["tudo"]));
}

function passaFiltros(p, e) {
  if (e.sentimento && p.sentimento.rotulo !== e.sentimento) return false;
  if (e.termo && !normalizar(p.texto).includes(normalizar(e.termo))) return false;
  return true;
}

// --- Cálculos -----------------------------------------------------------------
const naJanela = (lista, de, ate) => lista.filter((h) => h.t + HORA > de && h.t <= ate);
function resumo(horas) {
  const vol = horas.reduce((s, h) => s + h.vol, 0);
  const neg = horas.reduce((s, h) => s + h.vol * h.neg, 0);
  const pos = horas.reduce((s, h) => s + h.vol * (h.pos ?? 0), 0);
  return { vol, neg, pos, taxaNeg: vol ? neg / vol : null, eng: horas.reduce((s, h) => s + (h.eng || 0), 0),
    indiceMax: horas.reduce((m, h) => Math.max(m, h.indice || 0), 0) };
}
const variacao = (a, b) => (b ? a / b - 1 : null);

// --- Renderização ----------------------------------------------------------------
function render(e) {
  if (!hist || slugCarregado !== e.marca) return;
  const est = hist.estacao;
  const periodo = intervalo(e);
  const [de, ate] = intervaloEfetivo(e);
  const span = ate - de;
  // Com termo ou sentimento ativo, a tela inteira passa a usar só as menções que casam com o filtro.
  const filtrando = Boolean(e.termo || e.sentimento);
  const base = filtrando ? horasDosPosts(posts.filter((p) => passaFiltros(p, e))) : hist.horas;
  const horasPeriodo = naJanela(base, ...periodo);
  const atual = resumo(naJanela(base, de, ate));
  const anterior = resumo(naJanela(base, de - span, de));
  // Só compara se o período anterior inteiro já estava dentro da coleta (sem isso a variação seria inflada).
  const primeiroDado = hist.horas.find((h) => h.vol > 0)?.t ?? Infinity;
  const temAnterior = primeiroDado <= de - span;

  // Cabeçalho
  $("[data-titulo]").textContent = `Visão geral · ${est.nome}`;
  $("[data-subtitulo]").textContent = `${ROTULO_FONTE[e.fonte]} · ${e.periodo === "custom" ? `${dataHora(periodo[0])} a ${dataHora(periodo[1])}` : `últimas ${ROTULO_PERIODO[e.periodo]}`}` +
    (e.fonte !== "combinado" ? " · separação por rede disponível a partir do passo 6" : "");

  // KPIs
  const serieDe = (k) => naJanela(k === "indice" ? hist.horas : base, de, ate).map((h) => (k === "neg" ? h.neg : h[k] || 0));
  const emAlta = hist.placas.slice().sort((a, b) => b.crescimento - a.crescimento)[0];
  const limite = magnitudeDeZ(est.sensibilidade);
  const indiceKpi = e.selecao ? atual.indiceMax : (indiceAtual ?? hist.horas.at(-1)?.indice ?? 0);
  kpis.definir([
    { rotulo: "Menções", valor: atual.vol, formato: int, variacao: temAnterior ? variacao(atual.vol, anterior.vol) : null, serie: serieDe("vol") },
    { rotulo: "% negativo", valor: atual.taxaNeg, formato: (v) => (v === null ? "—" : pct(v, 1)),
      variacao: temAnterior && anterior.taxaNeg ? variacao(atual.taxaNeg, anterior.taxaNeg) : null, serie: serieDe("neg") },
    { rotulo: `${e.selecao ? "Índice de crise máx." : "Índice de crise atual"}${filtrando ? " (marca)" : ""}`, valor: indiceKpi, formato: fmtIndice,
      detalhe: `limite de alerta ${fmtIndice(limite)}`, serie: serieDe("indice") },
    { rotulo: "Engajamento", valor: atual.eng, formato: int, variacao: temAnterior ? variacao(atual.eng, anterior.eng) : null, serie: serieDe("eng") },
    emAlta
      ? { rotulo: "Tópico em alta", valor: emAlta.nome, texto: true, detalhe: `${sinal(emAlta.crescimento)} vs. média de 7 dias` }
      : { rotulo: "Tópico em alta", valor: "—", texto: true, detalhe: "sem tópicos calculados" },
  ]);

  // Gráficos (mesmo eixo de tempo)
  const indicePorHora = new Map(hist.horas.map((h) => [h.t, h.indice ?? 0]));
  const linhas = horasPeriodo.map((h) => ({ t: h.t, neg: h.vol * h.neg, pos: h.vol * (h.pos ?? 0), neu: Math.max(0, h.vol * (1 - h.neg - (h.pos ?? 0))), indice: indicePorHora.get(h.t) ?? 0 }));
  const faixas = hist.abalos.map((a) => ({ de: a.inicio, ate: a.fim || Date.now(), rotulo: `${a.id} · ${fmtIndice(a.magnitude)}` }));
  serieVolume.definir(linhas, { dominioX: periodo, faixas, selecao: e.selecao });
  serieIndice.definir(linhas, { dominioX: periodo, faixas, selecao: e.selecao, limiar: { valor: limite, rotulo: `limite ${fmtIndice(limite)}` } });

  // Narração (frase gerada a partir dos números)
  const atualIndice = resumo(naJanela(hist.horas, de, ate));
  $("[data-narracao]").innerHTML = (filtrando ? `Filtro ${e.termo ? `<b>“${escapar(e.termo)}”</b>` : ""}${e.termo && e.sentimento ? " e " : ""}${e.sentimento ? `<b>${{ pos: "positivas", neu: "neutras", neg: "negativas" }[e.sentimento]}</b>` : ""}: ` : "") +
    narrar(atual, anterior, temAnterior, naJanela(base, de, ate), limite, span, atualIndice.indiceMax);

  // Feed
  feed.definir(posts.filter((p) => p.criado >= de && p.criado <= ate && passaFiltros(p, e)));
  const carregadoDesde = posts.at(-1)?.criado;
  if (carregadoDesde && de < carregadoDesde && posts.length >= 1000) {
    $("[data-feed]").querySelector(".tabela-vazia").textContent = "O feed carrega as 1.000 menções mais recentes; selecione um intervalo mais recente.";
  }

  // Tópicos
  topicos.definir(hist.placas);
  if (e.termo) { const t = hist.placas.find((x) => x.nome === e.termo); if (t) topicos.selecionar(t.id); }
  const janelaTop = hist.placas[0]?.janelaHoras;
  $("[data-narracao-topicos]").textContent = hist.placas.length
    ? `Calculados sobre as últimas ${janelaTop || 24} h (TF-IDF + NMF). Clique num tópico para filtrar o feed.`
    : "Os tópicos são recalculados a cada hora quando há ao menos 12 menções.";
  $("[data-link-topicos]").href = `/topicos/?marca=${encodeURIComponent(e.marca)}`;

  // Crise ativa da marca
  const ativa = hist.abalos.find((a) => a.status !== "encerrado");
  const faixa = $("[data-crise-ativa]");
  faixa.hidden = !ativa;
  if (ativa) {
    faixa.innerHTML = `<span class="ponto" data-estado="vivo"></span><strong>Crise ${ativa.status === "ativo" ? "ativa" : "em monitoramento"}</strong>
      <span>${escapar(est.nome)} · índice <span class="num">${fmtIndice(ativa.magnitude)}</span> · desde <span class="num">${horaCurta(ativa.inicio)}</span> · origem: ${escapar(ativa.placaNome)}</span>
      <a href="/abalos/${encodeURIComponent(ativa.id)}/">Ver crise →</a>`;
  }
}

/** Agrega as menções carregadas em horas, no mesmo formato de hist.horas. */
function horasDosPosts(lista) {
  const mapa = new Map();
  for (const p of lista) {
    const t = Math.floor(p.criado / HORA) * HORA;
    const h = mapa.get(t) || { t, vol: 0, negN: 0, posN: 0, eng: 0 };
    h.vol += 1; h.eng += engajamento(p);
    if (p.sentimento.rotulo === "neg") h.negN += 1;
    if (p.sentimento.rotulo === "pos") h.posN += 1;
    mapa.set(t, h);
  }
  return hist.horas.map((hh) => {
    const h = mapa.get(hh.t);
    return h ? { t: hh.t, vol: h.vol, neg: h.negN / h.vol, pos: h.posN / h.vol, eng: h.eng } : { t: hh.t, vol: 0, neg: 0, pos: 0, eng: 0 };
  });
}

function narrar(atual, anterior, temAnterior, horas, limite, span, indiceMax) {
  if (!atual.vol) return `Nenhuma menção ${comArtigo(hist.estacao, "a")} neste intervalo.`;
  const partes = [];
  const pico = horas.reduce((a, b) => (b.vol > a.vol ? b : a), horas[0]);
  partes.push(`<b>${int(atual.vol)}</b> ${atual.vol === 1 ? "menção" : "menções"}, <b>${pct(atual.taxaNeg)}</b> ${atual.vol === 1 && atual.taxaNeg === 1 ? "negativa" : "negativas"}` +
    (Math.abs(atual.taxaNeg - hist.negEsperado) >= 0.05 ? ` (${atual.taxaNeg > hist.negEsperado ? "acima" : "abaixo"} da média da marca, ${pct(hist.negEsperado)})` : ` (em linha com a média da marca)`) + ".");
  if (temAnterior && anterior.vol) {
    const r = atual.vol / anterior.vol;
    if (r >= 1.5) partes.push(`O volume é <b>${r.toFixed(1).replace(".", ",")}x</b> o do período anterior.`);
    else if (r <= 0.67) partes.push(`O volume caiu <b>${Math.round((1 - r) * 100)}%</b> em relação ao período anterior.`);
  }
  if (pico && pico.vol >= 3) partes.push(`Pico às <b>${formatarInstante(pico.t, span)}</b>, com ${int(pico.vol)} menções.`);
  partes.push(indiceMax >= limite
    ? `O índice de crise da marca chegou a <b>${fmtIndice(indiceMax)}</b>, acima do limite de alerta (${fmtIndice(limite)}).`
    : `O índice de crise da marca ficou abaixo do limite de alerta (máximo ${fmtIndice(indiceMax)}).`);
  return partes.join(" ");
}

// --- Store e teclado ---------------------------------------------------------------
assinar((e, mudou) => {
  if (e.marca !== slugCarregado && (mudou.has("marca") || !slugCarregado)) { carregar(e.marca); return; }
  render(e, mudou);
});

document.addEventListener("keydown", (ev) => {
  if (ev.target.closest?.("input, textarea, select") || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === "j" || ev.key === "J") feed.mover(1);
  if (ev.key === "k" || ev.key === "K") feed.mover(-1);
  if (ev.key === "Enter" && !ev.target.closest("a, button, th")) {
    const sel = document.querySelector('[data-feed] tr[aria-selected="true"]');
    const p = sel && posts.find((x) => String(x.id) === sel.dataset.chave);
    if (p?.url) window.open(p.url, "_blank", "noopener");
  }
});

// Atualiza o histórico a cada 5 min (novas janelas, tópicos e crises).
setInterval(recarregarHistorico, 5 * 60e3);
