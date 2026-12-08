/**
 * Onde a API mora.
 *
 * O app NÃO tem mais modo de dados locais: todo dado de campeonato vem do
 * `varzea-api`. O que continua no aparelho é só o que é do aparelho — token,
 * perfil e preferências de notificação (ver `storage.js`).
 *
 * O host é descoberto sozinho. `Constants.expoConfig.hostUri` é o endereço
 * do Metro ("192.168.14.152:8081"), que por definição é a máquina de
 * desenvolvimento — a mesma que roda a API. Então o IP certo sai de graça,
 * e ninguém precisa editar este arquivo para testar no celular.
 *
 * Ordem de decisão:
 *   1. EXPO_PUBLIC_API_URL, se definida (produção ou backend em outra máquina)
 *   2. host do Metro + PORTA_API (o caso normal em desenvolvimento)
 *   3. emulador Android 10.0.2.2, simulador iOS localhost (último recurso)
 *
 * HTTP só vale em desenvolvimento. Em produção use HTTPS: sem TLS o token
 * viaja em texto claro na rede.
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
 * O backend guarda caminho relativo ("/uploads/abc.jpg") de propósito: o PC
 * acessa por localhost e o celular pelo IP da LAN, então gravar o host
 * deixaria a imagem quebrada em metade dos clientes. Quem resolve é aqui.
 *
 * Passa reto em `null`, em data-URI e em URL já absoluta.
 */
export function urlDeImagem(caminho) {
  if (!caminho) return null;
  if (/^(https?:|data:|file:)/.test(caminho)) return caminho;
  return `${API_BASE_URL}${caminho.startsWith('/') ? '' : '/'}${caminho}`;
}
