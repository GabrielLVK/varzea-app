/**
 * Cliente HTTP unico do app — nenhuma tela chama fetch direto.
 * Nunca logue headers.Authorization: o token vale tanto quanto a senha.
 */
import { File, UploadType } from 'expo-file-system';

import { API_PREFIX } from './config';
import { obterToken, removerToken } from './storage';

export const TIMEOUT_MS = 15000;

export class ApiError extends Error {
  /**
   * status 0 = não houve resposta HTTP (rede ou timeout).
   * causa: 'rede' | 'timeout' | 'http' | 'sessao' | 'local'
   */
  constructor(message, status, causa = 'http') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.causa = causa;
  }
}

function mensagemHttp(status, data) {
  if (data && data.message) return data.message;
  if (status === 400) return 'Pedido inválido.';
  if (status === 401) return 'Sessão expirada. Faça login novamente.';
  if (status === 403) return 'Você não tem permissão para isso.';
  if (status === 404) return 'Recurso não encontrado.';
  if (status === 409) return 'Conflito: esse dado já existe.';
  if (status >= 500) return 'Erro no servidor. Tente mais tarde.';
  return `Erro HTTP ${status}`;
}

export async function apiRequest(
  path,
  { method = 'GET', body, auth = true, timeoutMs = TIMEOUT_MS } = {},
) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = await obterToken();
    if (!token) {
      throw new ApiError('Sessão expirada. Faça login novamente.', 401, 'sessao');
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') {
      throw new ApiError('A API demorou demais. Tente de novo.', 0, 'timeout');
    }
    throw new ApiError(
      'Não foi possível conectar. Confira o backend e o IP em config.js.',
      0,
      'rede',
    );
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      await removerToken();
    }
    throw new ApiError(mensagemHttp(response.status, data), response.status, 'http');
  }

  return data;
}

/**
 * Tipo MIME da imagem, deduzido da extensão.
 *
 * O iOS também devolve URI sem extensão (`ph://ABC-123`); sem a âncora no fim
 * a "extensão" viraria a URI inteira.
 */
function tipoDaImagem(uri) {
  const semQuery = String(uri).split(/[?#]/)[0];
  const achado = /\.([a-zA-Z0-9]{3,4})$/.exec(semQuery);
  const extensao = (achado?.[1] ?? 'jpg').toLowerCase();
  const tipos = { png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heic' };
  return tipos[extensao] ?? 'image/jpeg';
}

/**
 * Envia uma imagem e devolve o caminho dela no servidor.
 *
 * O upload é nativo em vez de `fetch` + `FormData`: o fetch do Expo monta o
 * multipart em JavaScript e só aceita string, Blob ou algo com `bytes()`, então
 * a parte `{ uri, name, type }` do React Native morre em "Unsupported
 * FormDataPart implementation". `File.upload` faz o streaming do arquivo no
 * lado nativo, sem carregar a foto inteira na memória do JS.
 */
export async function enviarImagem(uri, { timeoutMs = 60000 } = {}) {
  if (!uri) return null;

  const token = await obterToken();
  if (!token) {
    throw new ApiError('Sessão expirada. Faça login novamente.', 401, 'sessao');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let resposta;
  try {
    resposta = await new File(uri).upload(`${API_PREFIX}/uploads`, {
      uploadType: UploadType.MULTIPART,
      fieldName: 'arquivo',
      mimeType: tipoDaImagem(uri),
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') {
      throw new ApiError('O envio da imagem demorou demais. Tente de novo.', 0, 'timeout');
    }
    // a causa real ("Network request failed", "Unable to read file"...) é a
    // única pista quando o envio nem chega a sair do aparelho
    throw new ApiError(`Não foi possível enviar a imagem: ${e.message}`, 0, 'rede');
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  if (resposta.body) {
    try {
      data = JSON.parse(resposta.body);
    } catch {
      data = { message: resposta.body };
    }
  }

  if (resposta.status < 200 || resposta.status >= 300) {
    if (resposta.status === 401) await removerToken();
    throw new ApiError(mensagemHttp(resposta.status, data), resposta.status, 'http');
  }

  return data?.url ?? null;
}

/**
 * Resolve a imagem antes de salvar o cadastro. A câmera devolve `file:///...`,
 * que só existe naquele aparelho. Caminho que já é do servidor passa reto,
 * senão reeditar um jogador duplicaria a imagem a cada salvamento.
 */
export async function resolverImagem(valor) {
  if (!valor) return null;
  if (valor.startsWith('/uploads/') || /^https?:/.test(valor)) return valor;
  return enviarImagem(valor);
}
