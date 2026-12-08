/**
 * Recurso REST /partidas e a súmula.
 *
 * Duas mudanças de comportamento que vêm do servidor:
 *
 * 1. Publicar súmula deixou de ser definitivo. `publicarSumula` manda PUT, e
 *    PUT substitui — reenviar corrige o placar. `despublicarSumula` volta a
 *    partida para agendada. No modelo antigo o placar somava contadores e não
 *    tinha volta.
 *
 * 2. A súmula agora diz **quem pegou jogo no gol** (`goleiros`). Antes o gol
 *    sofrido ia para todo jogador marcado como goleiro no elenco, então time
 *    com dois goleiros contava o gol duas vezes.
 */
import { apiRequest } from './api';
import { obterCampeonatoAtivoId } from './campeonato';
import { mapearLista, mapearPartida } from './mapear';

export async function listarPartidas() {
  const campeonatoId = await obterCampeonatoAtivoId();
  if (!campeonatoId) return [];
  const lista = await apiRequest(`/partidas?id_campeonato=${campeonatoId}`, { auth: false });
  return mapearLista(lista, mapearPartida);
}

export async function listarPorStatus(status) {
  const campeonatoId = await obterCampeonatoAtivoId();
  if (!campeonatoId) return [];
  const lista = await apiRequest(
    `/partidas?id_campeonato=${campeonatoId}&status=${status}`,
    { auth: false },
  );
  return mapearLista(lista, mapearPartida);
}

/** A agendada mais próxima — alimenta o card da Home. */
export async function proximaPartida() {
  const campeonatoId = await obterCampeonatoAtivoId();
  if (!campeonatoId) return null;
  const bruto = await apiRequest(`/partidas/proxima?id_campeonato=${campeonatoId}`, {
    auth: false,
  });
  return mapearPartida(bruto);
}

export async function buscarPartida(id) {
  return mapearPartida(await apiRequest(`/partidas/${id}`, { auth: false }));
}

export async function criarPartida({ mandanteId, visitanteId, data, hora, local, coordenadas = null }) {
  const campeonatoId = await obterCampeonatoAtivoId();
  const criada = await apiRequest('/partidas', {
    method: 'POST',
    body: {
      id_campeonato: campeonatoId,
      id_equipe_mandante: mandanteId,
      id_equipe_visitante: visitanteId,
      data,
      hora,
      local,
      latitude: coordenadas?.latitude ?? null,
      longitude: coordenadas?.longitude ?? null,
    },
  });
  return mapearPartida(criada);
}

export async function removerPartida(id) {
  await apiRequest(`/partidas/${id}`, { method: 'DELETE' });
}

/** Lê a súmula gravada, para a tela de detalhe mostrar os eventos. */
export async function obterSumula(id) {
  const bruto = await apiRequest(`/partidas/${id}/sumula`, { auth: false });
  return {
    partidaId: bruto.id_partida,
    status: bruto.status,
    placarMandante: bruto.placar_mandante,
    placarVisitante: bruto.placar_visitante,
    goleiros: (bruto.goleiros ?? []).map(g => ({
      jogadorId: g.id_jogador,
      nome: g.nome,
      numero: g.numero,
      timeId: g.id_equipe,
    })),
    eventos: (bruto.eventos ?? []).map(e => ({
      jogadorId: e.id_jogador,
      tipo: e.tipo,
      quantidade: e.quantidade,
      nome: e.nome,
      numero: e.numero,
      timeId: e.id_equipe,
    })),
  };
}

const TIPOS = ['gols', 'assistencias', 'amarelos', 'vermelhos'];

function eventoVazio() {
  return { gols: 0, assistencias: 0, amarelos: 0, vermelhos: 0 };
}

const TIPO_API = {
  gols: 'gol',
  assistencias: 'assistencia',
  amarelos: 'amarelo',
  vermelhos: 'vermelho',
};

/**
 * O formulário trabalha com um mapa por jogador —
 * `{ [jogadorId]: { gols, assistencias, amarelos, vermelhos } }` — porque é
 * assim que o stepper da tela mexe no estado. A API quer uma lista de
 * eventos. A conversão é aqui, e zeros são descartados: evento com
 * quantidade 0 não é evento.
 */
function eventosParaLista(eventos = {}) {
  const lista = [];
  for (const [jogadorId, contagens] of Object.entries(eventos)) {
    for (const tipo of TIPOS) {
      const quantidade = Number(contagens?.[tipo] ?? 0);
      if (quantidade > 0) {
        lista.push({
          id_jogador: Number(jogadorId),
          tipo: TIPO_API[tipo],
          quantidade,
        });
      }
    }
  }
  return lista;
}

/**
 * Inverso de `eventosParaLista`: a API entrega um evento por linha, e a tela
 * de detalhe mostra uma linha por jogador. A volta mora aqui, ao lado da ida,
 * para os dois nomes do mesmo tipo ("gols"/"gol") ficarem num lugar so.
 */
const TIPO_APP = Object.fromEntries(
  Object.entries(TIPO_API).map(([doApp, daApi]) => [daApi, doApp]),
);

export function eventosPorJogador(eventos = []) {
  const mapa = {};
  for (const evento of eventos) {
    const chave = TIPO_APP[evento.tipo];
    if (!chave) continue;
    mapa[evento.jogadorId] = { ...eventoVazio(), ...mapa[evento.jogadorId], [chave]: evento.quantidade };
  }
  return mapa;
}

/**
 * Publica ou corrige. `goleiros` é a lista de ids de quem pegou jogo no gol.
 *
 * As validações pesadas (soma de gols contra o placar, jogador do elenco,
 * goleiro de verdade) rodam no servidor, dentro de uma transação. A tela só
 * precisa mostrar a mensagem que vier.
 */
export async function publicarSumula(id, { placarMandante, placarVisitante, eventos = {}, goleiros = [] }) {
  const atualizada = await apiRequest(`/partidas/${id}/sumula`, {
    method: 'PUT',
    body: {
      placar_mandante: Number(placarMandante),
      placar_visitante: Number(placarVisitante),
      goleiros: goleiros.map(Number).filter(Number.isInteger),
      eventos: eventosParaLista(eventos),
    },
  });
  return mapearPartida(atualizada);
}

/** Volta a partida para agendada e descarta os eventos. */
export async function despublicarSumula(id) {
  await apiRequest(`/partidas/${id}/sumula`, { method: 'DELETE' });
}
