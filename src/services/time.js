/**
 * Recurso REST /equipes
 *
 * A API chama de "equipe" (o nome que a interface do app já usava); este
 * arquivo segue chamado `time.js` porque é o nome que as telas importam.
 *
 * A colocação na tabela vem da classificação, que é view no servidor — não
 * se guarda posição em lugar nenhum.
 */
import { apiRequest, resolverImagem } from './api';
import { obterCampeonatoAtivoId } from './campeonato';
import { listarClassificacao } from './estatistica';
import { mapearLista, mapearTime } from './mapear';
import { ordinal } from '../utils/formato';

export async function listarTimes() {
  const campeonatoId = await obterCampeonatoAtivoId();
  if (!campeonatoId) return [];

  const [equipes, classificacao] = await Promise.all([
    apiRequest(`/equipes?id_campeonato=${campeonatoId}`, { auth: false }),
    listarClassificacao(),
  ]);

  const posicaoPorTime = new Map(
    classificacao.map(linha => [linha.timeId, linha.posicao]),
  );

  return mapearLista(equipes, mapearTime).map(time => ({
    ...time,
    colocacao: posicaoPorTime.has(time.id)
      ? `${ordinal(posicaoPorTime.get(time.id))} Colocado`
      : null,
  }));
}

export async function buscarTime(id) {
  return mapearTime(await apiRequest(`/equipes/${id}`, { auth: false }));
}

export async function criarTime({ nome, tecnico, escudo }) {
  const campeonatoId = await obterCampeonatoAtivoId();
  const criada = await apiRequest('/equipes', {
    method: 'POST',
    body: {
      id_campeonato: campeonatoId,
      nome,
      tecnico,
      escudo_url: await resolverImagem(escudo),
    },
  });
  return mapearTime(criada);
}

export async function atualizarTime(id, { nome, tecnico, escudo }) {
  const corpo = {};
  if (nome !== undefined) corpo.nome = nome;
  if (tecnico !== undefined) corpo.tecnico = tecnico;
  if (escudo !== undefined) corpo.escudo_url = await resolverImagem(escudo);

  return mapearTime(await apiRequest(`/equipes/${id}`, { method: 'PATCH', body: corpo }));
}

/**
 * O servidor recusa com 409 se a equipe tem partida na tabela, e a mensagem
 * dele já explica o motivo — o `apiRequest` repassa, a tela mostra.
 */
export async function removerTime(id) {
  await apiRequest(`/equipes/${id}`, { method: 'DELETE' });
}
