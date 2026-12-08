/**
 * Classificação e rankings, todos de view no servidor. `listarLideres` e
 * `listarDestaques` fazem **uma** chamada cada: em HTTP, 5 e 2 round-trips
 * seriam pior que as leituras locais paralelas de antes.
 */
import { apiRequest } from './api';
import { obterCampeonatoAtivoId } from './campeonato';
import {
  mapearDefesa,
  mapearDestaqueTime,
  mapearLinhaClassificacao,
  mapearLista,
  mapearRanking,
} from './mapear';

async function doCampeonato(caminho) {
  const campeonatoId = await obterCampeonatoAtivoId();
  if (!campeonatoId) return null;
  const separador = caminho.includes('?') ? '&' : '?';
  return apiRequest(`${caminho}${separador}id_campeonato=${campeonatoId}`, { auth: false });
}

export async function listarClassificacao() {
  const linhas = await doCampeonato('/classificacao');
  return mapearLista(linhas, mapearLinhaClassificacao);
}

export async function listarArtilheiros() {
  const linhas = await doCampeonato('/estatisticas/artilheiros');
  return mapearLista(linhas, mapearRanking);
}

export async function listarAssistencias() {
  const linhas = await doCampeonato('/estatisticas/assistencias');
  return mapearLista(linhas, mapearRanking);
}

/** Card da Home: artilheiro + melhor ataque, numa chamada. */
export async function listarDestaques() {
  const dados = await doCampeonato('/estatisticas/destaques');
  if (!dados) return { artilheiro: null, melhorAtaque: null };
  return {
    artilheiro: mapearRanking(dados.artilheiro),
    melhorAtaque: mapearDestaqueTime(dados.melhor_ataque),
  };
}

/** Tela de estatísticas inteira, numa chamada. */
export async function listarLideres() {
  const dados = await doCampeonato('/estatisticas/lideres');
  if (!dados) {
    return {
      assistencias: [],
      artilheiros: [],
      defesa: null,
      ataqueFraco: null,
      disciplina: null,
    };
  }
  return {
    assistencias: mapearLista(dados.assistencias, mapearRanking),
    artilheiros: mapearLista(dados.artilheiros, mapearRanking),
    defesa: mapearDefesa(dados.defesa),
    ataqueFraco: mapearDestaqueTime(dados.ataque_fraco),
    disciplina: mapearDestaqueTime(dados.disciplina),
  };
}
