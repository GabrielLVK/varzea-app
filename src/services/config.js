/**
 * Onde a API mora. O host sai de `Constants.expoConfig.hostUri`, o endereço do
 * Metro — a mesma máquina que roda a API, então ninguém precisa editar isto
 * para testar no celular. Ordem: EXPO_PUBLIC_API_URL, host do Metro + porta,
 * 10.0.2.2 no emulador. HTTP só vale em desenvolvimento.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const PORTA_API = 8080;

/** "192.168.14.152:8081" -> "192.168.14.152" */
function hostDoMetro() {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.expoGoConfig?.debuggerHost ??
    Constants.manifest2?.extra?.expoGo?.debuggerHost;

  if (!hostUri) return null;
  const host = String(hostUri).split('/')[0].split(':')[0];
  return host || null;
}

function descobrirBaseUrl() {
  const daEnv = process.env.EXPO_PUBLIC_API_URL;
  if (daEnv) return daEnv.replace(/\/+$/, '');

  const host = hostDoMetro();
  if (host) return `http://${host}:${PORTA_API}`;

  return Platform.select({
    android: `http://10.0.2.2:${PORTA_API}`,
    ios: `http://localhost:${PORTA_API}`,
    default: `http://localhost:${PORTA_API}`,
  });
}

export const API_BASE_URL = descobrirBaseUrl();

export const API_PREFIX = `${API_BASE_URL}/varzea/api/v1`;

/**
 * O backend guarda caminho relativo de propósito: o PC acessa por localhost e
 * o celular pelo IP da LAN. Passa reto em null, data-URI e URL absoluta.
 */
export function urlDeImagem(caminho) {
  if (!caminho) return null;
  if (/^(https?:|data:|file:)/.test(caminho)) return caminho;
  return `${API_BASE_URL}${caminho.startsWith('/') ? '' : '/'}${caminho}`;
}
