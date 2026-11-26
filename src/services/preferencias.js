/**
 * Preferencias do aparelho — nao sao segredo e nao pertencem a conta.
 * Sobrevivem ao logout; o token nao.
 */
import { obterLocal, salvarLocal } from './storage';
import {
  ID_CAMPEONAMENTO_PADRAO,
  obterCampeonatoAtivoId,
} from './campeonato';

const CHAVE = 'varzea_prefs';
const chaveFinalizacao = campeonatoId =>
  `varzea_campeonato_finalizado_${campeonatoId}`;
const PREFS_GLOBAIS_PADRAO = {
  notificacoes: true,
  lembreteProximaPartida: true,
};

export const PREFS_PADRAO = {
  notificacoes: true,
  lembreteProximaPartida: true,
  campeonatoFinalizado: false,
};

export async function obterPreferencias() {
  const gravadas = await obterLocal(CHAVE);
  const campeonatoId = await obterCampeonatoAtivoId();
  let campeonatoFinalizado = await obterLocal(chaveFinalizacao(campeonatoId));

  if (
    campeonatoFinalizado === null &&
    campeonatoId === ID_CAMPEONAMENTO_PADRAO &&
    gravadas?.campeonatoFinalizado !== undefined
  ) {
    campeonatoFinalizado = Boolean(gravadas.campeonatoFinalizado);
    await salvarLocal(chaveFinalizacao(campeonatoId), campeonatoFinalizado);
  }

  return {
    ...PREFS_PADRAO,
    ...(gravadas || {}),
    campeonatoFinalizado:
      campeonatoFinalizado ?? PREFS_PADRAO.campeonatoFinalizado,
  };
}

/**
 * Grava em fila: ler-alterar-gravar nao e atomico, e dois toques rapidos
 * em switches diferentes poderiam perder uma das mudancas.
 */
let fila = Promise.resolve();

export function salvarPreferencias(prefs) {
  fila = fila.then(async () => {
    const atual = await obterPreferencias();
    const proxima = { ...atual, ...prefs };
    const gravadas = (await obterLocal(CHAVE)) || {};
    const legado = gravadas.campeonatoFinalizado;
    const preferenciasGlobais = { ...gravadas };
    delete preferenciasGlobais.campeonatoFinalizado;
    const { campeonatoFinalizado, ...preferenciasAtualizadas } = prefs;
    if (legado !== undefined) {
      const finalizacaoLegada = await obterLocal(
        chaveFinalizacao(ID_CAMPEONAMENTO_PADRAO),
      );
      if (finalizacaoLegada === null) {
        await salvarLocal(
          chaveFinalizacao(ID_CAMPEONAMENTO_PADRAO),
          Boolean(legado),
        );
      }
    }
    await salvarLocal(CHAVE, {
      ...PREFS_GLOBAIS_PADRAO,
      ...preferenciasGlobais,
      ...preferenciasAtualizadas,
    });
    if (campeonatoFinalizado !== undefined) {
      const id = await obterCampeonatoAtivoId();
      await salvarLocal(chaveFinalizacao(id), campeonatoFinalizado);
    }
    return proxima;
  });
  return fila;
}
