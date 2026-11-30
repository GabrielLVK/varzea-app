import { ApiError } from './api';
import {
  CHAVES,
  CLASSIFICACAO_SEED,
  JOGADORES_SEED,
  PARTIDAS_SEED,
  TIMES_SEED,
} from './mock/dados';
import {
  obterColecao,
  obterLocal,
  removerLocal,
  salvarColecao,
  salvarLocal,
} from './storage';

const CHAVE_CAMPEONATOS = 'varzea_campeonatos';
const CHAVE_CAMPEONATO_ATIVO = 'varzea_campeonato_ativo';
export const ID_CAMPEONAMENTO_PADRAO = 'campeonato-municipal';
const CAMPEONATO_PADRAO = {
  id: ID_CAMPEONAMENTO_PADRAO,
  nome: 'Campeonato Municipal',
  logo: null,
};

let inicializacao;
let campeonatoAtivoId = null;

async function migrarDadosLegados() {
  let campeonatos = await obterColecao(CHAVE_CAMPEONATOS, []);
  if (campeonatos.length === 0) {
    campeonatos = [CAMPEONATO_PADRAO];
    await salvarColecao(CHAVE_CAMPEONATOS, campeonatos);
  }

  const padraoId = campeonatos[0].id;
  const colecoes = [
    [CHAVES.times, TIMES_SEED],
    [CHAVES.jogadores, JOGADORES_SEED],
    [CHAVES.partidas, PARTIDAS_SEED],
    [CHAVES.classificacao, CLASSIFICACAO_SEED],
  ];

  await Promise.all(
    colecoes.map(async ([chave, seed]) => {
      const registros = await obterColecao(chave, seed);
      let migrado = false;
      const atualizados = registros.map(registro => {
        if (registro.campeonatoId) return registro;
        migrado = true;
        return { ...registro, campeonatoId: padraoId };
      });
      if (migrado || registros.length === 0) {
        await salvarColecao(chave, atualizados);
      }
    }),
  );
}

function assegurarInicializacao() {
  if (!inicializacao) {
    inicializacao = migrarDadosLegados().catch(erro => {
      inicializacao = null;
      throw erro;
    });
  }
  return inicializacao;
}

async function obterListaCompleta() {
  await assegurarInicializacao();
  return obterColecao(CHAVE_CAMPEONATOS, []);
}

export async function listarCampeonatos() {
  const campeonatos = await obterListaCompleta();
  const [times, partidas] = await Promise.all([
    obterColecao(CHAVES.times, TIMES_SEED),
    obterColecao(CHAVES.partidas, PARTIDAS_SEED),
  ]);

  return campeonatos.map(campeonato => ({
    ...campeonato,
    quantidadeEquipes: times.filter(
      time => time.campeonatoId === campeonato.id,
    ).length,
    quantidadeJogos: partidas.filter(
      partida => partida.campeonatoId === campeonato.id,
    ).length,
  }));
}

export async function obterCampeonato(id) {
  const campeonatos = await obterListaCompleta();
  return campeonatos.find(campeonato => campeonato.id === id) ?? null;
}

export async function obterCampeonatoAtivoId() {
  const campeonatos = await obterListaCompleta();
  if (!campeonatoAtivoId) {
    const salvo = await obterLocal(CHAVE_CAMPEONATO_ATIVO);
    campeonatoAtivoId = campeonatos.some(item => item.id === salvo)
      ? salvo
      : campeonatos[0].id;
  }
  return campeonatoAtivoId;
}

export async function obterCampeonatoAtivo() {
  const id = await obterCampeonatoAtivoId();
  return obterCampeonato(id);
}

export async function ativarCampeonato(id) {
  const campeonato = await obterCampeonato(id);
  if (!campeonato) {
    throw new ApiError('Campeonato não encontrado.', 404, 'local');
  }
  campeonatoAtivoId = id;
  await salvarLocal(CHAVE_CAMPEONATO_ATIVO, id);
  return campeonato;
}

export async function criarCampeonato({ nome, logo = null }) {
  const campeonatos = await obterListaCompleta();
  const nomeLimpo = String(nome ?? '').trim();
  if (!nomeLimpo) {
    throw new ApiError('Informe o nome do campeonato.', 400, 'local');
  }
  if (
    campeonatos.some(
      campeonato => campeonato.nome.trim().toLocaleLowerCase() === nomeLimpo.toLocaleLowerCase(),
    )
  ) {
    throw new ApiError('Já existe um campeonato com esse nome.', 409, 'local');
  }

  const novo = {
    id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    nome: nomeLimpo,
    logo,
  };
  await salvarColecao(CHAVE_CAMPEONATOS, [...campeonatos, novo]);
  return novo;
}

export async function excluirCampeonato(id) {
  const campeonatos = await obterListaCompleta();
  const campeonato = campeonatos.find(item => item.id === id);
  if (!campeonato) {
    throw new ApiError('Campeonato não encontrado.', 404, 'local');
  }

  const campeonatoAtivo = await obterCampeonatoAtivoId();
  if (campeonatoAtivo !== id) {
    throw new ApiError(
      'Só é possível excluir o campeonato que está selecionado.',
      400,
      'local',
    );
  }

  const restantes = campeonatos.filter(item => item.id !== id);

  await Promise.all(
    Object.values(CHAVES).map(async chave => {
      const registros = await obterColecao(chave, []);
      await salvarColecao(
        chave,
        registros.filter(registro => registro.campeonatoId !== id),
      );
    }),
  );
  await removerLocal(`varzea_campeonato_finalizado_${id}`);
  await salvarColecao(CHAVE_CAMPEONATOS, restantes);

  if (restantes.length > 0) {
    campeonatoAtivoId = restantes[0].id;
    await salvarLocal(CHAVE_CAMPEONATO_ATIVO, campeonatoAtivoId);
  } else {
    campeonatoAtivoId = null;
    inicializacao = null;
    await removerLocal(CHAVE_CAMPEONATO_ATIVO);
  }

  return campeonato;
}

export async function obterColecaoCampeonato(chave, seed) {
  await assegurarInicializacao();
  const campeonatoId = await obterCampeonatoAtivoId();
  const registros = await obterColecao(chave, seed);
  return registros.filter(registro => registro.campeonatoId === campeonatoId);
}

export async function salvarColecaoCampeonato(chave, registros) {
  await assegurarInicializacao();
  const campeonatoId = await obterCampeonatoAtivoId();
  const todos = await obterColecao(chave, []);
  const deOutrosCampeonatos = todos.filter(
    registro => registro.campeonatoId !== campeonatoId,
  );
  const destaCompeticao = registros.map(registro => ({
    ...registro,
    campeonatoId,
  }));
  await salvarColecao(chave, [...deOutrosCampeonatos, ...destaCompeticao]);
  return destaCompeticao;
}
