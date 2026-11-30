/**
 * Tópicos (/topicos/): fluxo dos tópicos no tempo (streamgraph), tabela de
 * tópicos, menções do tópico em foco e hashtags em ascensão. Clicar num
 * tópico ou hashtag aplica o filtro na tela inteira; arrastar filtra o período.
 */
import { dados } from "../../dados/fonte.js";
import { dataHora, escapar, int, pct } from "../../dados/formato.js";
import { fluxo } from "../componentes/fluxo.js";
import { sparkline } from "../componentes/sparkline.js";
import { celulas, dataTable } from "../componentes/tabela.js";
import { assinar, definir, intervalo, intervaloEfetivo, obter, ROTULO_FONTE, ROTULO_PERIODO } from "../estado.js";
import { $, casaTermo, classeSent, fmtScore, normalizar, passoPara, postsDaMarca, prepararTela, sinal } from "../tela.js";

await prepararTela();

let hist = null, posts = [], carregado = null;

const grafico = fluxo($("[data-fluxo]"), {
  altura: 280, descricao: "Volume de menções de cada tópico ao longo do tempo",
  aoSelecionar: (sel) => definir({ selecao: sel }),
  aoClicar: (id) => { const t = hist.placas.find((p) => p.id === id); if (t) alternarTermo(t.nome); },
});
const alternarTermo = (termo) => definir({ termo: obter().termo === termo ? null : termo }, { historico: "push" });

const tabela = dataTable($("[data-tabela]"), {
  rotulo: "Tópicos", chaveLinha: (t) => t.id, aoClicar: (t) => alternarTermo(t.nome), ordenacao: { chave: "periodo", dir: -1 },
  vazio: "Nenhum tópico calculado para esta marca ainda (mínimo de 12 menções em 7 dias).",
  colunas: [
    { chave: "nome", rotulo: "Tópico", classe: "duas-linhas", html: (t) => `${escapar(t.nome)}<span class="rotulo-topico">${escapar(t.termos.join(" · "))}</span>` },
    { chave: "periodo", rotulo: "Menções", dir: true, largura: "80px", valor: (t) => t._n, html: (t) => int(t._n) },
    { chave: "crescimento", rotulo: "Cresc. 7 d", dir: true, largura: "84px", html: (t) => sinal(t.crescimento) },
    { chave: "sentimento", rotulo: "Sentimento", dir: true, largura: "88px", valor: (t) => t._sent,
      html: (t) => `<span class="metrica-sentimento" data-s="${classeSent(t._sent)}">${fmtScore(t._sent)}</span>` },
    { chave: "serie", rotulo: "Tendência", ordenavel: false, largura: "84px", html: (t) => sparkline(t._serie, { largura: 72, rotulo: `evolução de ${t.nome}` }) },
    { chave: "fontes", rotulo: "Fontes", ordenavel: false, largura: "132px", html: (t) => fontes(t._fontes) },
  ],
});
const mencoes = dataTable($("[data-mencoes]"), {
  rotulo: "Menções do tópico", alturaMax: 300, chaveLinha: (p) => p.id, aoClicar: (p) => p.url && window.open(p.url, "_blank", "noopener"),
  vazio: "Selecione um tópico para ver as menções.",
  colunas: [
    { chave: "criado", rotulo: "Horário", largura: "92px", html: (p) => `<span class="num">${dataHora(p.criado)}</span>` },
    { chave: "fonte", rotulo: "Fonte", largura: "56px", html: (p) => celulas.rede(p.fonte) },
    { chave: "texto", rotulo: "Trecho", classe: "trecho", ordenavel: false, html: (p) => `<span title="${escapar(p.texto)}">${escapar(p.texto)}</span>` },
    { chave: "sent", rotulo: "Sent.", largura: "92px", valor: (p) => p.sentimento.score, html: (p) => celulas.sentimento(p.sentimento) },
  ],
});
const hashtags = dataTable($("[data-hashtags]"), {
  rotulo: "Hashtags em ascensão", alturaMax: 300, chaveLinha: (h) => h.tag, aoClicar: (h) => alternarTermo(h.tag), ordenacao: { chave: "crescimento", dir: -1 },
  vazio: "Nenhuma hashtag com pelo menos 2 menções nas últimas 24 h.",
  colunas: [
    { chave: "tag", rotulo: "Hashtag", html: (h) => `<span class="mono">${escapar(h.tag)}</span>` },
    { chave: "atual", rotulo: "24 h", dir: true, largura: "56px" },
    { chave: "media", rotulo: "Média 7 d", dir: true, largura: "76px", html: (h) => h.media.toFixed(1).replace(".", ",") },
    { chave: "crescimento", rotulo: "Cresc.", dir: true, largura: "68px", html: (h) => sinal(h.crescimento) },
  ],
});

function fontes(f) {
  if (!f.total) return '<span class="terciario">—</span>';
  const b = f.bluesky / f.total;
  return `<span class="mono" style="font-size:11.5px;white-space:nowrap">● ${pct(b)} · ■ ${pct(1 - b)}</span>`;
}

async function carregar(slug) {
  $("[data-carregando]").hidden = false;
  const [h, p] = await Promise.all([dados.historico(slug), postsDaMarca(slug)]);
  if (slug !== obter().marca) return;
  hist = h; posts = p; carregado = slug;
  $("[data-carregando]").hidden = true;
  render(obter());
}

function render(e) {
  if (!hist || carregado !== e.marca) return;
  const periodo = intervalo(e);
  const [de, ate] = intervaloEfetivo(e);
  const passo = passoPara(periodo[1] - periodo[0]);
  const off = new Date().getTimezoneOffset() * 60e3;
  const balde = (t) => Math.floor((t - off) / passo) * passo + off;

  $("[data-titulo]").textContent = `Tópicos · ${hist.estacao.nome}`;
  $("[data-subtitulo]").textContent = `${ROTULO_FONTE[e.fonte]} · ${e.periodo === "custom" ? `${dataHora(periodo[0])} a ${dataHora(periodo[1])}` : `últimas ${ROTULO_PERIODO[e.periodo]}`}`;
  const janela = hist.placas[0]?.janelaHoras;
  $("[data-janela-topicos]").textContent = janela ? `tópicos calculados sobre ${janela} h · contagens no período selecionado` : "";

  // Menções de cada tópico: posts que contêm algum dos termos do tópico.
  const nosPeriodo = posts.filter((p) => p.criado >= periodo[0] && p.criado <= periodo[1]);
  const eixo = [];
  for (let t = balde(periodo[0]); t <= periodo[1]; t += passo) eixo.push(t);
  const linhas = eixo.map((t) => ({ t }));
  const indice = new Map(eixo.map((t, i) => [t, i]));
  for (const t of hist.placas) {
    const casados = nosPeriodo.filter((p) => t.termos.some((termo) => casaTermo(p, termo)));
    t._casados = casados;
    const recorte = casados.filter((p) => p.criado >= de && p.criado <= ate);
    t._n = recorte.length;
    t._sent = recorte.length ? recorte.reduce((s, p) => s + p.sentimento.score, 0) / recorte.length : t.sentimento;
    t._fontes = { total: recorte.length, bluesky: recorte.filter((p) => p.fonte === "bluesky").length };
    for (const l of linhas) l[t.id] = 0;
    for (const p of casados) { const i = indice.get(balde(p.criado)); if (i !== undefined) linhas[i][t.id] += 1; }
    t._serie = linhas.map((l) => l[t.id]);
  }
  const foco = e.termo ? hist.placas.find((t) => t.nome === e.termo) : null;
  grafico.definir(linhas, hist.placas.map((t) => ({ chave: t.id, rotulo: t.nome })), { foco: foco?.id || null, selecao: e.selecao, dominio: periodo });
  tabela.definir(hist.placas);
  if (foco) tabela.selecionar(foco.id); else tabela.selecionar(null);

  // Narração
  const total = hist.placas.reduce((s, t) => s + t._n, 0);
  const lider = hist.placas.slice().sort((a, b) => b._n - a._n)[0];
  const sobe = hist.placas.slice().sort((a, b) => b.crescimento - a.crescimento)[0];
  $("[data-narracao]").innerHTML = !hist.placas.length ? "Ainda não há tópicos calculados para esta marca."
    : !total ? "Nenhuma menção aos tópicos atuais neste intervalo."
      : `<b>${escapar(lider.nome)}</b> concentra ${pct(lider._n / total)} das menções ligadas a tópicos` +
        (sobe.crescimento > 0.05 ? `; <b>${escapar(sobe.nome)}</b> é o que mais cresce (${sinal(sobe.crescimento)} vs. média de 7 dias).` : ".") +
        (foco ? ` Em foco: <b>${escapar(foco.nome)}</b>, ${int(foco._n)} menções, sentimento médio ${fmtScore(foco._sent)}.` : "");

  // Menções do tópico ou hashtag em foco
  const termo = e.termo;
  $("[data-titulo-mencoes]").textContent = termo ? `Menções: ${termo}` : "Menções do tópico";
  const lista = !termo ? [] : foco
    ? foco._casados.filter((p) => p.criado >= de && p.criado <= ate)
    : posts.filter((p) => p.criado >= de && p.criado <= ate && casaTermo(p, termo));
  mencoes.definir(lista);

  hashtags.definir(hist.hashtags);
  const tag = hist.hashtags.find((h) => normalizar(h.tag) === normalizar(termo || ""));
  hashtags.selecionar(tag ? tag.tag : null);
}

assinar((e, mudou) => {
  if (e.marca && (e.marca !== carregado) && (mudou.has("marca") || !carregado)) { carregar(e.marca); return; }
  render(e);
});
