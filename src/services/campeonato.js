/**
 * Recurso REST /campeonatos.
 *
 * Uma coisa continua local de propósito: **qual campeonato está selecionado**.
 * Isso não é estado do servidor, é escolha do aparelho — dois organizadores
 * podem estar olhando competições diferentes ao mesmo tempo, e reabrir o app
 * deve voltar onde você estava. Então o id fica no AsyncStorage, como o
 * token e as preferências; a lista é que vem da API.
 *
 * Sumiram daqui, e não voltam: os seeds, a migração de dado legado e os
 * helpers `obterColecaoCampeonato`/`salvarColecaoCampeonato`. Escopo por
 * campeonato agora é `?id_campeonato=` na query.
 */
import { apiRequest, resolverImagem } from './api';
import { mapearCampeonato, mapearLista } from './mapear';
import { obterLocal, removerLocal, salvarLocal } from './storage';

const CHAVE_SELECIONADO = 'varzea_campeonato_ativo';

/** cache em memória: evita ler o AsyncStorage a cada chamada de serviço */
let selecionadoId = null;

export async function listarCampeonatos() {
  const lista = await apiRequest('/campeonatos', { auth: false });
  return mapearLista(lista, mapearCampeonato);
}

export async function obterCampeonato(id) {
  if (!id) return null;
  return mapearCampeonato(await apiRequest(`/campeonatos/${id}`, { auth: false }));
}

/**
 * O id do campeonato em uso. Se o que estava salvo não existe mais (outro
 * organizador apagou, ou o aparelho é novo), cai no primeiro da lista.
 */
export async function obterCampeonatoAtivoId() {
  if (selecionadoId) return selecionadoId;

  const salvo = await obterLocal(CHAVE_SELECIONADO);
  const campeonatos = await listarCampeonatos();

  if (campeonatos.length === 0) return null;

  const existe = campeonatos.some(campeonato => campeonato.id === salvo);
  selecionadoId = existe ? salvo : campeonatos[0].id;

  if (!existe) await salvarLocal(CHAVE_SELECIONADO, selecionadoId);
  return selecionadoId;
}

export async function obterCampeonatoAtivo() {
  const id = await obterCampeonatoAtivoId();
  return id ? obterCampeonato(id) : null;
}

export async function ativarCampeonato(id) {
  const campeonato = await obterCampeonato(id);
  selecionadoId = campeonato.id;
  await salvarLocal(CHAVE_SELECIONADO, selecionadoId);
  return campeonato;
}

export async function criarCampeonato({ nome, logo = null }) {
  const criado = await apiRequest('/campeonatos', {
    method: 'POST',
    body: { nome, logo_url: await resolverImagem(logo) },
  });
  return mapearCampeonato(criado);
}

export async function atualizarCampeonato(id, { nome, logo, finalizado }) {
  const corpo = {};
  if (nome !== undefined) corpo.nome = nome;
  if (logo !== undefined) corpo.logo_url = await resolverImagem(logo);
  if (finalizado !== undefined) corpo.finalizado = finalizado;

  return mapearCampeonato(
    await apiRequest(`/campeonatos/${id}`, { method: 'PATCH', body: corpo }),
  );
}

export async function excluirCampeonato(id) {
  const campeonato = await obterCampeonato(id);
  await apiRequest(`/campeonatos/${id}`, { method: 'DELETE' });

  // o selecionado era este: esquece, para a próxima leitura escolher outro
  if (selecionadoId === id) {
    selecionadoId = null;
    await removerLocal(CHAVE_SELECIONADO);
  }
  return campeonato;
}

/** Usado no logout: a próxima sessão escolhe de novo. */
export function esquecerCampeonatoAtivo() {
  selecionadoId = null;
}
