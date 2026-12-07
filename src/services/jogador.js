import { ApiError } from './api';
import { aguardar } from './config';
import { CHAVES, JOGADORES_SEED, TIMES_SEED } from './mock/dados';
import { obterColecaoCampeonato, salvarColecaoCampeonato } from './campeonato';

function normalizarIdade(idade) {
  const texto = String(idade ?? '').trim();
  return texto ? Number(texto) : null;
}

function normalizarAssistencias(assistencias) {
  const texto = String(assistencias ?? '').trim();
  const quantidade = Number(texto);
  if (!texto || !Number.isInteger(quantidade) || quantidade < 0) {
    throw new ApiError(
      'O número de assistências deve ser um inteiro igual ou maior que zero.',
      400,
      'local',
    );
  }
  return quantidade;
}

function normalizarGols(gols) {
  const texto = String(gols ?? '').trim();
  const quantidade = Number(texto);
  if (!texto || !Number.isInteger(quantidade) || quantidade < 0) {
    throw new ApiError(
      'O número de gols deve ser um inteiro igual ou maior que zero.',
      400,
      'local',
    );
  }
  return quantidade;
}

/** acrescenta o nome do time a cada jogador, para as listas não precisarem cruzar */
async function comTime(jogadores) {
  const times = await obterColecaoCampeonato(CHAVES.times, TIMES_SEED);
  return jogadores.map(jogador => ({
    ...jogador,
    time: times.find(time => time.id === jogador.timeId)?.nome ?? '—',
  }));
}

export async function listarJogadores() {
  await aguardar();
  const jogadores = await obterColecaoCampeonato(CHAVES.jogadores, JOGADORES_SEED);
  return comTime(jogadores);
}

export async function listarElenco(timeId) {
  const jogadores = await obterColecaoCampeonato(CHAVES.jogadores, JOGADORES_SEED);
  return jogadores
    .filter(jogador => jogador.timeId === timeId)
    .sort((a, b) => a.numero - b.numero);
}

export async function criarJogador({
  timeId,
  nome,
  numero,
  idade,
  goleiro = false,
  foto = null,
}) {
  await aguardar();
  const [jogadores, times] = await Promise.all([
    obterColecaoCampeonato(CHAVES.jogadores, JOGADORES_SEED),
    obterColecaoCampeonato(CHAVES.times, TIMES_SEED),
  ]);
  if (!times.some(time => time.id === timeId)) {
    throw new ApiError('Selecione uma equipe deste campeonato.', 400, 'local');
  }

  const numeroInt = Number(numero);
  const repetido = jogadores.some(
    jogador => jogador.timeId === timeId && jogador.numero === numeroInt,
  );
  if (repetido) {
    throw new ApiError(
      `Já existe um jogador com a camisa ${numeroInt} nessa equipe.`,
      409,
      'local',
    );
  }

  const novo = {
    id: `j${Date.now().toString(36)}`,
    timeId,
    nome: nome.trim(),
    numero: numeroInt,
    idade: normalizarIdade(idade),
    posicao: goleiro ? 'Goleiro' : null,
    foto,
    gols: 0,
    assistencias: 0,
    amarelos: 0,
    vermelhos: 0,
    golsSofridos: 0,
  };

  await salvarColecaoCampeonato(CHAVES.jogadores, [...jogadores, novo]);
  return novo;
}

export async function atualizarJogador(
  id,
  { timeId, nome, numero, idade, goleiro, foto = null, gols, assistencias },
) {
  await aguardar();
  const [jogadores, times] = await Promise.all([
    obterColecaoCampeonato(CHAVES.jogadores, JOGADORES_SEED),
    obterColecaoCampeonato(CHAVES.times, TIMES_SEED),
  ]);
  if (!times.some(time => time.id === timeId)) {
    throw new ApiError('Selecione uma equipe deste campeonato.', 400, 'local');
  }
  const assistenciasAtualizadas =
    assistencias === undefined ? undefined : normalizarAssistencias(assistencias);
  const golsAtualizados = gols === undefined ? undefined : normalizarGols(gols);

  const numeroInt = Number(numero);
  const repetido = jogadores.some(
    jogador =>
      jogador.id !== id &&
      jogador.timeId === timeId &&
      jogador.numero === numeroInt,
  );
  if (repetido) {
    throw new ApiError(
      `Já existe um jogador com a camisa ${numeroInt} nessa equipe.`,
      409,
      'local',
    );
  }

  const atualizados = jogadores.map(jogador =>
    jogador.id === id
      ? {
          ...jogador,
          timeId,
          nome: nome.trim(),
          numero: numeroInt,
          idade: normalizarIdade(idade),
          ...(typeof goleiro === 'boolean'
            ? { posicao: goleiro ? 'Goleiro' : null }
            : {}),
          foto,
          ...(golsAtualizados === undefined ? {} : { gols: golsAtualizados }),
          ...(assistenciasAtualizadas === undefined
            ? {}
            : { assistencias: assistenciasAtualizadas }),
        }
      : jogador,
  );
  const atualizado = atualizados.find(jogador => jogador.id === id);
  if (!atualizado) {
    throw new ApiError('Jogador não encontrado.', 404, 'local');
  }

  await salvarColecaoCampeonato(CHAVES.jogadores, atualizados);
  return atualizado;
}

export async function removerJogador(id) {
  await aguardar();
  const jogadores = await obterColecaoCampeonato(CHAVES.jogadores, JOGADORES_SEED);
  const jogador = jogadores.find(item => item.id === id);
  if (!jogador) {
    throw new ApiError('Jogador não encontrado.', 404, 'local');
  }

  const possuiHistorico = [
    jogador.gols,
    jogador.assistencias,
    jogador.amarelos,
    jogador.vermelhos,
    jogador.golsSofridos,
  ].some(valor => Number(valor ?? 0) > 0);
  if (possuiHistorico) {
    throw new ApiError(
      `Não é possível excluir "${jogador.nome}", pois existem estatísticas registradas para ele.`,
      409,
      'local',
    );
  }

  await salvarColecaoCampeonato(
    CHAVES.jogadores,
    jogadores.filter(jogador => jogador.id !== id),
  );
}
