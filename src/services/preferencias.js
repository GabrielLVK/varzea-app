/**
 * Preferências.
 *
 * Duas naturezas diferentes, atrás de uma assinatura só — a tela de
 * configurações continua tratando tudo como um mapa de switches:
 *
 *   notificacoes, lembreteProximaPartida  -> do APARELHO (AsyncStorage).
 *       Não pertencem à conta nem à competição: avisar é escolha de quem
 *       segura o celular. Sobrevivem ao logout.
 *
 *   campeonatoFinalizado                  -> do SERVIDOR (coluna `finalizado`).
 *       Era preferência local, e estava errado: se o campeonato acabou, acabou
 *       para todo mundo, não só no aparelho de quem marcou. Virou PATCH.
 */
import { atualizarCampeonato, obterCampeonatoAtivo } from './campeonato';
import { obterLocal, salvarLocal } from './storage';

const CHAVE = 'varzea_prefs';

const PREFS_APARELHO_PADRAO = {
  notificacoes: true,
  lembreteProximaPartida: true,
};

export const PREFS_PADRAO = {
  ...PREFS_APARELHO_PADRAO,
  campeonatoFinalizado: false,
};

export async function obterPreferencias() {
  const [gravadas, campeonato] = await Promise.all([
    obterLocal(CHAVE),
    obterCampeonatoAtivo().catch(() => null),
  ]);

  return {
    ...PREFS_APARELHO_PADRAO,
    ...(gravadas || {}),
    campeonatoFinalizado: campeonato?.finalizado ?? false,
  };
}

/**
 * Grava em fila: ler-alterar-gravar não é atômico, e dois toques rápidos em
 * switches diferentes poderiam perder uma das mudanças.
 */
let fila = Promise.resolve();

export function salvarPreferencias(prefs) {
  fila = fila.then(async () => {
    const { campeonatoFinalizado, ...doAparelho } = prefs;

    if (Object.keys(doAparelho).length > 0) {
      const gravadas = (await obterLocal(CHAVE)) || {};
      await salvarLocal(CHAVE, {
        ...PREFS_APARELHO_PADRAO,
        ...gravadas,
        ...doAparelho,
      });
    }

    if (campeonatoFinalizado !== undefined) {
      const campeonato = await obterCampeonatoAtivo();
      if (campeonato) {
        await atualizarCampeonato(campeonato.id, { finalizado: campeonatoFinalizado });
      }
    }

    return obterPreferencias();
  });
  return fila;
}
