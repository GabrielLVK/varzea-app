import { cores, fontes } from '../theme';

/**
 * Mesma faixa verde do lado do torcedor. Sem isso o painel do ADM perde a
 * identidade e as duas metades do app parecem dois aplicativos.
 */
export const opcoesCabecalho = {
  headerStyle: { backgroundColor: cores.faixa },
  // a faixa e escura: sem isso os icones do sistema somem nela
  statusBarStyle: 'light',
  statusBarBackgroundColor: cores.faixa,
  headerShadowVisible: false,
  headerTintColor: cores.sobreFaixa,
  headerTitleStyle: { fontFamily: fontes.displayBold, fontSize: 18 },
};
