import { STATUS_PARTIDA } from '../constants/campeonato';
import { ApiError } from './api';
import { aguardar } from './config';
import {
  CHAVES,
  CLASSIFICACAO_SEED,
  JOGADORES_SEED,
  PARTIDAS_SEED,
  TIMES_SEED,
} from './mock/dados';
import { obterColecaoCampeonato, salvarColecaoCampeonato } from './campeonato';
import { chaveOrdenacaoData } from '../utils/formato';

function ordenarPorData(a, b) {
  const dataA = chaveOrdenacaoData(a.data);
  const dataB = chaveOrdenacaoData(b.data);
  return dataA.localeCompare(dataB) || String(a.hora).localeCompare(String(b.hora));
}

async function hidratar(partidas) {
  const times = await obterColecaoCampeonato(CHAVES.times, TIMES_SEED);
  const acharTime = id => times.find(time => time.id === id) ?? { id, nome: '—' };

  return partidas.map(partida => ({
    ...partida,
    mandante: acharTime(partida.mandanteId),
    visitante: acharTime(partida.visitanteId),
  }));
}

export async function listarPartidas() {
  await aguardar();
  const partidas = await obterColecaoCampeonato(CHAVES.partidas, PARTIDAS_SEED);
  return hidratar([...partidas].sort(ordenarPorData));
}

export async function listarPorStatus(status) {
  const partidas = await listarPartidas();
  return partidas.filter(partida => partida.status === status);
}

/** a partida agendada mais próxima — alimenta o card da Home */
export async function proximaPartida() {
  await aguardar();
  const partidas = await obterColecaoCampeonato(CHAVES.partidas, PARTIDAS_SEED);
  const agendadas = partidas
    .filter(partida => partida.status === STATUS_PARTIDA.agendado)
    .sort(ordenarPorData);

  if (agendadas.length === 0) return null;
  const [primeira] = await hidratar([agendadas[0]]);
  return primeira;
}

export async function buscarPartida(id) {
  await aguardar();
  const partidas = await obterColecaoCampeonato(CHAVES.partidas, PARTIDAS_SEED);
  const partida = partidas.find(item => item.id === id);
  if (!partida) {
    throw new ApiError('Partida não encontrada.', 404, 'local');
  }
  const [hidratada] = await hidratar([partida]);
  return hidratada;
}

export async function criarPartida({
  mandanteId,
  visitanteId,
  data,
  hora,
  local,
  coordenadas = null,
}) {
  await aguardar();
  const [partidas, times] = await Promise.all([
    obterColecaoCampeonato(CHAVES.partidas, PARTIDAS_SEED),
    obterColecaoCampeonato(CHAVES.times, TIMES_SEED),
  ]);
  if (
    mandanteId === visitanteId ||
    !times.some(time => time.id === mandanteId) ||
    !times.some(time => time.id === visitanteId)
  ) {
    throw new ApiError('Selecione duas equipes diferentes deste campeonato.', 400, 'local');
  }

  const nova = {
    id: `p${Date.now().toString(36)}`,
    data,
    hora,
    local: local.trim(),
    coordenadas,
    mandanteId,
    visitanteId,
    placarMandante: null,
    placarVisitante: null,
    status: STATUS_PARTIDA.agendado,
  };

  await salvarColecaoCampeonato(CHAVES.partidas, [...partidas, nova]);
  return nova;
}

export async function removerPartida(id) {
  await aguardar();
  const partidas = await obterColecaoCampeonato(CHAVES.partidas, PARTIDAS_SEED);
  const partida = partidas.find(item => item.id === id);

  if (partida?.status === STATUS_PARTIDA.finalizado) {
    throw new ApiError(
      'Não é possível excluir uma partida que já teve a súmula publicada.',
      409,
      'local',
    );
  }

  await salvarColecaoCampeonato(
    CHAVES.partidas,
    partidas.filter(partida => partida.id !== id),
  );
}

/**
 * Publica o resultado: grava o placar, soma os eventos no cartel de cada
 * jogador e atualiza a classificação dos dois times.
 *
 * eventos: { [jogadorId]: { gols, assistencias, amarelos, vermelhos } }
 */
export async function publicarSumula(id, { placarMandante, placarVisitante, eventos = {} }) {
  await aguardar();

  const [partidas, jogadores, classificacao] = await Promise.all([
    obterColecaoCampeonato(CHAVES.partidas, PARTIDAS_SEED),
    obterColecaoCampeonato(CHAVES.jogadores, JOGADORES_SEED),
    obterColecaoCampeonato(CHAVES.classificacao, CLASSIFICACAO_SEED),
  ]);

  const partida = partidas.find(item => item.id === id);
  if (!partida) {
    throw new ApiError('Partida não encontrada.', 404, 'local');
  }
  if (partida.status === STATUS_PARTIDA.finalizado) {
    throw new ApiError('Essa partida já teve a súmula publicada.', 409, 'local');
  }

  const golsMandante = Number(placarMandante);
  const golsVisitante = Number(placarVisitante);
  const eventosDaPartida = jogadores.filter(
    jogador =>
      jogador.timeId === partida.mandanteId ||
      jogador.timeId === partida.visitanteId,
  );

  const golsPorTime = eventosDaPartida.reduce(
    (totais, jogador) => {
      const gols = Number(eventos[jogador.id]?.gols ?? 0);
      if (!Number.isInteger(gols) || gols < 0) {
        throw new ApiError('A quantidade de gols dos jogadores é inválida.', 400, 'local');
      }
      const assistencias = Number(eventos[jogador.id]?.assistencias ?? 0);
      if (!Number.isInteger(assistencias) || assistencias < 0) {
        throw new ApiError(
          'A quantidade de assistências dos jogadores é inválida.',
          400,
          'local',
        );
      }

      totais[jogador.timeId] += gols;
      return totais;
    },
    {
      [partida.mandanteId]: 0,
      [partida.visitanteId]: 0,
    },
  );

  const eventosSalvos = eventosDaPartida.reduce((resultado, jogador) => {
    const evento = eventos[jogador.id];
    if (evento) resultado[jogador.id] = evento;
    return resultado;
  }, {});

  if (golsPorTime[partida.mandanteId] > golsMandante) {
    throw new ApiError(
      'A soma dos gols dos jogadores do mandante não pode ser maior que o placar.',
      400,
      'local',
    );
  }
  if (golsPorTime[partida.visitanteId] > golsVisitante) {
    throw new ApiError(
      'A soma dos gols dos jogadores do visitante não pode ser maior que o placar.',
      400,
      'local',
    );
  }

  // 1. placar e status da partida
  const partidasAtualizadas = partidas.map(item =>
    item.id === id
      ? {
          ...item,
          placarMandante: golsMandante,
          placarVisitante: golsVisitante,
          eventos: eventosSalvos,
          status: STATUS_PARTIDA.finalizado,
        }
      : item,
  );

  // 2. cartel dos jogadores
  const jogadoresAtualizados = jogadores.map(jogador => {
    const evento = eventos[jogador.id];
    const golsSofridos =
      jogador.posicao === 'Goleiro' &&
      (jogador.timeId === partida.mandanteId ||
        jogador.timeId === partida.visitanteId)
        ? jogador.timeId === partida.mandanteId
          ? golsVisitante
          : golsMandante
        : 0;
    if (!evento && golsSofridos === 0) return jogador;
    return {
      ...jogador,
      gols: jogador.gols + (evento?.gols ?? 0),
      assistencias: (jogador.assistencias ?? 0) + (evento?.assistencias ?? 0),
      amarelos: jogador.amarelos + (evento?.amarelos ?? 0),
      vermelhos: jogador.vermelhos + (evento?.vermelhos ?? 0),
      golsSofridos: (jogador.golsSofridos ?? 0) + golsSofridos,
    };
  });

  // 3. classificação dos dois times
  const classificacaoAtualizada = classificacao.map(linha => {
    const eMandante = linha.timeId === partida.mandanteId;
    const eVisitante = linha.timeId === partida.visitanteId;
    if (!eMandante && !eVisitante) return linha;

    const golsPro = eMandante ? golsMandante : golsVisitante;
    const golsContra = eMandante ? golsVisitante : golsMandante;
    const venceu = golsPro > golsContra;
    const empatou = golsPro === golsContra;

    return {
      ...linha,
      jogos: linha.jogos + 1,
      vitorias: linha.vitorias + (venceu ? 1 : 0),
      empates: linha.empates + (empatou ? 1 : 0),
      derrotas: linha.derrotas + (!venceu && !empatou ? 1 : 0),
      pontos: linha.pontos + (venceu ? 3 : empatou ? 1 : 0),
      golsPro: linha.golsPro + golsPro,
      golsContra: linha.golsContra + golsContra,
    };
  });

  await Promise.all([
    salvarColecaoCampeonato(CHAVES.partidas, partidasAtualizadas),
    salvarColecaoCampeonato(CHAVES.jogadores, jogadoresAtualizados),
    salvarColecaoCampeonato(CHAVES.classificacao, classificacaoAtualizada),
  ]);

  return partidasAtualizadas.find(item => item.id === id);
}
