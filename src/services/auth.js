/**
 * Autenticação REST: POST /rpc/login, POST /usuarios, GET /rpc/me
 *
 * Não existe mais credencial no código. O organizador é uma linha da tabela
 * `usuario` no servidor, com a senha guardada só como hash bcrypt — a senha
 * em si não existe em lugar nenhum, nem aqui nem lá.
 */
import { apiRequest } from './api';
import { limparPerfilLocal } from './perfilLocal';
import {
  obterToken,
  obterUsuario,
  removerToken,
  salvarToken,
  salvarUsuario,
} from './storage';

function persistirSessao(dados) {
  const usuario = {
    id: dados.id_usuario,
    nome: dados.nome,
    login: dados.login,
  };
  return Promise.all([salvarToken(dados.token), salvarUsuario(usuario)]).then(() => ({
    token: dados.token,
    usuario,
  }));
}

export async function login(loginOuEmail, senha) {
  const dados = await apiRequest('/rpc/login', {
    method: 'POST',
    auth: false,
    body: { login: loginOuEmail, senha },
  });
  return persistirSessao(dados);
}

export async function registrar({ nome, login: loginEmail, senha }) {
  const dados = await apiRequest('/usuarios', {
    method: 'POST',
    auth: false,
    body: { nome, login: loginEmail, senha },
  });
  return persistirSessao(dados);
}

/**
 * Confere a sessão no servidor, não só a existência do token: token vencido
 * ou usuário apagado precisam derrubar a sessão aqui também, senão o painel
 * abre e só quebra na primeira ação.
 */
export async function sessaoAtiva() {
  const token = await obterToken();
  if (!token) return false;
  try {
    await apiRequest('/rpc/me');
    return true;
  } catch {
    await removerToken();
    return false;
  }
}

export async function obterSessao() {
  return obterUsuario();
}

/**
 * Tira da gaveta tudo que é da sessão: token, usuário, foto e último campo.
 * As preferências ficam — são do aparelho, não da conta.
 */
export async function logout() {
  await Promise.all([removerToken(), limparPerfilLocal()]);
}
