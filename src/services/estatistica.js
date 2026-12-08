/**
 * Classificação e rankings — todos vindos de view no servidor.
 *
 * `listarLideres` e `listarDestaques` fazem **uma** chamada cada. No modelo
 * local eram 5 e 2 leituras paralelas, o que era grátis; em HTTP seriam 5 e 2
 * round-trips, então o backend serve o pacote montado.
 *
 * `melhorDefesa` agora só considera goleiro que pegou jogo e ordena por média
 * de gols sofridos. Antes, goleiro recém-cadastrado tinha 0 sofridos e
 * ganhava a melhor defesa sem nunca ter entrado em campo.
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
