/**
 * Recurso REST /jogadores
 *
 * Gol, assistência, cartão e gol sofrido não são mais campos editáveis do
 * jogador: saem da súmula, somados por view no servidor. Por isso
 * `atualizarJogador` não recebe mais `gols` nem `assistencias` — corrigir
 * número agora é corrigir a súmula da partida, que é onde o fato aconteceu.
 */
import { apiRequest, resolverImagem } from './api';
import { obterCampeonatoAtivoId } from './campeonato';
import { mapearJogador, mapearLista } from './mapear';

export async function listarJogadores() {
  const campeonatoId = await obterCampeonatoAtivoId();
  if (!campeonatoId) return [];
  const lista = await apiRequest(`/jogadores?id_campeonato=${campeonatoId}`, {
    auth: false,
  });
  return mapearLista(lista, mapearJogador);
}

export async function listarElenco(timeId) {
  if (!timeId) return [];
  const lista = await apiRequest(`/jogadores?id_equipe=${timeId}`, { auth: false });
  return mapearLista(lista, mapearJogador);
}

export async function criarJogador({ timeId, nome, numero, idade, goleiro = false, foto = null }) {
  const criado = await apiRequest('/jogadores', {
    method: 'POST',
    body: {
      id_equipe: timeId,
      nome,
      numero,
      idade,
      goleiro,
      foto_url: await resolverImagem(foto),
    },
  });
  return mapearJogador(criado);
}

export async function atualizarJogador(id, { timeId, nome, numero, idade, goleiro, foto }) {
  const corpo = {};
  if (timeId !== undefined) corpo.id_equipe = timeId;
  if (nome !== undefined) corpo.nome = nome;
  if (numero !== undefined) corpo.numero = numero;
  if (idade !== undefined) corpo.idade = idade;
  if (goleiro !== undefined) corpo.goleiro = goleiro;
  if (foto !== undefined) corpo.foto_url = await resolverImagem(foto);

  return mapearJogador(await apiRequest(`/jogadores/${id}`, { method: 'PATCH', body: corpo }));
}

/** 409 do servidor quando há evento de partida registrado; a mensagem vem dele. */
export async function removerJogador(id) {
  await apiRequest(`/jogadores/${id}`, { method: 'DELETE' });
}
