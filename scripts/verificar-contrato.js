/**
 * Verificacao de contrato: o app e a API falam a mesma lingua?
 *
 * O app nao le a resposta da API direto — ele passa por `src/services/mapear.js`,
 * que traduz `id_equipe` para `id`, `gols_sofridos` para `golsSofridos`. Se a API
 * deixar de mandar um campo, o mapeamento nao quebra: devolve `undefined`, a tela
 * mostra vazio e ninguem ve erro nenhum. Esse e o tipo de defeito que teste de
 * API nao pega, porque do lado da API esta tudo certo.
 *
 * Entao este script le as chaves que o mapeador espera (do proprio arquivo, nao
 * de uma lista que eu mantenha a mao), cria um campeonato de verdade pela API,
 * publica uma sumula, e confere campo por campo o que voltou. No fim apaga o
 * campeonato que criou.
 *
 * Uso:
 *   node scripts/verificar-contrato.js
 *
 * Credencial: variaveis API_LOGIN / API_SENHA. Sem elas, tenta o .env do
 * ../varzea-api (ambiente local). Nada e gravado em disco.
 */
const fs = require('fs');
const path = require('path');

const BASE = process.env.API_URL || 'http://127.0.0.1:8080/varzea/api/v1';
const APP = path.join(__dirname, '..');

// --- credencial -------------------------------------------------------------

function doEnvDaApi(chave) {
  const arquivo = path.join(APP, '..', 'varzea-api', '.env');
  if (!fs.existsSync(arquivo)) return null;
  for (const linha of fs.readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
    const [nome, ...resto] = linha.split('=');
    if (nome.trim() === chave) return resto.join('=').trim();
  }
  return null;
}

const LOGIN = process.env.API_LOGIN || doEnvDaApi('SEED_LOGIN') || 'organizador@varzea.com';
const SENHA = process.env.API_SENHA || doEnvDaApi('SEED_SENHA');

if (!SENHA) {
  console.error('Sem senha. Rode com API_SENHA=... node scripts/verificar-contrato.js');
  process.exit(1);
}

// --- chaves que o app espera, lidas do codigo do app ------------------------

function chavesDoMapeador() {
  const texto = fs.readFileSync(path.join(APP, 'src/services/mapear.js'), 'utf8');
  const porFuncao = {};
  for (const bloco of texto.split(/export (?:function|const) /).slice(1)) {
    const nome = bloco.match(/^([A-Za-z0-9_]+)/)?.[1];
    if (!nome) continue;
    const chaves = [...new Set([...bloco.matchAll(/bruto\.([a-z0-9_]+)/g)].map(m => m[1]))];
    if (chaves.length) porFuncao[nome] = chaves;
  }
  return porFuncao;
}

function chavesDaSumula() {
  const texto = fs.readFileSync(path.join(APP, 'src/services/partida.js'), 'utf8');
  const bloco = texto.split('export async function obterSumula')[1].split('\nexport ')[0];
  const pegar = re => [...new Set([...bloco.matchAll(re)].map(m => m[1]))];
  return {
    raiz: pegar(/bruto\.([a-z0-9_]+)/g),
    goleiros: pegar(/\bg\.([a-z0-9_]+)/g),
    eventos: pegar(/\be\.([a-z0-9_]+)/g),
  };
}

// --- http -------------------------------------------------------------------

let token = null;

async function chamar(caminho, { metodo = 'GET', corpo, autenticado = false } = {}) {
  const cabecalhos = {};
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';
  if (autenticado) cabecalhos.Authorization = `Bearer ${token}`;

  const resposta = await fetch(`${BASE}${caminho}`, {
    method: metodo,
    headers: cabecalhos,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });

  const texto = await resposta.text();
  let dados = null;
  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    dados = texto;
  }
  if (!resposta.ok) {
    throw new Error(`${metodo} ${caminho} -> ${resposta.status}: ${dados?.message ?? texto}`);
  }
  return dados;
}

// --- placar ----------------------------------------------------------------

let ok = 0;
const falhas = [];

function conferir(rotulo, objeto, chaves) {
  if (objeto == null) {
    falhas.push(`${rotulo}: resposta vazia, nada para conferir`);
    return;
  }
  const faltando = chaves.filter(chave => !(chave in objeto));
  if (faltando.length === 0) {
    ok++;
    console.log(`  ok   ${rotulo} (${chaves.length} campos)`);
  } else {
    falhas.push(`${rotulo}: a API nao mandou ${faltando.join(', ')}`);
    console.log(`  FALHA ${rotulo}: falta ${faltando.join(', ')}`);
  }
}

function conferirValor(rotulo, condicao, detalhe) {
  if (condicao) {
    ok++;
    console.log(`  ok   ${rotulo}`);
  } else {
    falhas.push(`${rotulo}: ${detalhe}`);
    console.log(`  FALHA ${rotulo}: ${detalhe}`);
  }
}

// --- roteiro ----------------------------------------------------------------

async function main() {
  const esperado = chavesDoMapeador();
  const esperadoSumula = chavesDaSumula();
  let campeonatoId = null;

  try {
    console.log(`API: ${BASE}`);
    const sessao = await chamar('/rpc/login', {
      metodo: 'POST',
      corpo: { login: LOGIN, senha: SENHA },
    });
    token = sessao.token;
    conferirValor('login do organizador', Boolean(token), 'sem token na resposta');

    // --- monta um campeonato real, pelos mesmos endpoints que o app usa ----
    console.log('\nmontando dado de verificacao...');
    const campeonato = await chamar('/campeonatos', {
      metodo: 'POST',
      autenticado: true,
      corpo: { nome: `Verificacao de contrato ${Date.now()}`, logo_url: null },
    });
    campeonatoId = campeonato.id_campeonato;

    const equipes = [];
    for (const nome of ['Mandante FC', 'Visitante EC']) {
      equipes.push(
        await chamar('/equipes', {
          metodo: 'POST',
          autenticado: true,
          corpo: { id_campeonato: campeonatoId, nome, tecnico: 'Tecnico', escudo_url: null },
        }),
      );
    }

    const jogadores = [];
    for (const equipe of equipes) {
      // um goleiro e um da linha por equipe
      jogadores.push(
        await chamar('/jogadores', {
          metodo: 'POST',
          autenticado: true,
          corpo: {
            id_equipe: equipe.id_equipe,
            nome: `Goleiro do ${equipe.nome}`,
            numero: 1,
            idade: 30,
            goleiro: true,
            foto_url: null,
          },
        }),
        await chamar('/jogadores', {
          metodo: 'POST',
          autenticado: true,
          corpo: {
            id_equipe: equipe.id_equipe,
            nome: `Atacante do ${equipe.nome}`,
            numero: 9,
            idade: 25,
            goleiro: false,
            foto_url: null,
          },
        }),
      );
    }

    const partida = await chamar('/partidas', {
      metodo: 'POST',
      autenticado: true,
      corpo: {
        id_campeonato: campeonatoId,
        id_equipe_mandante: equipes[0].id_equipe,
        id_equipe_visitante: equipes[1].id_equipe,
        data: '2026-12-20',
        hora: '15:00',
        local: 'Campo da verificacao',
        latitude: -23.5505,
        longitude: -46.6333,
      },
    });

    const [goleiroCasa, atacanteCasa, goleiroFora, atacanteFora] = jogadores;

    // a mesma forma de corpo que `publicarSumula` monta no app
    const eventosEnviados = [
      { id_jogador: atacanteCasa.id_jogador, tipo: 'gol', quantidade: 2 },
      { id_jogador: atacanteFora.id_jogador, tipo: 'gol', quantidade: 1 },
      { id_jogador: atacanteCasa.id_jogador, tipo: 'assistencia', quantidade: 1 },
      { id_jogador: atacanteFora.id_jogador, tipo: 'amarelo', quantidade: 1 },
    ];
    const goleirosEnviados = [goleiroCasa.id_jogador, goleiroFora.id_jogador];

    await chamar(`/partidas/${partida.id_partida}/sumula`, {
      metodo: 'PUT',
      autenticado: true,
      corpo: {
        placar_mandante: 2,
        placar_visitante: 1,
        goleiros: goleirosEnviados,
        eventos: eventosEnviados,
      },
    });

    // --- agora confere o que o app vai ler --------------------------------
    console.log('\ncampos que cada tela espera:');

    const lista = await chamar('/campeonatos');
    const esteCampeonato = lista.find(item => item.id_campeonato === campeonatoId);
    conferir('GET /campeonatos -> mapearCampeonato', esteCampeonato, esperado.mapearCampeonato);
    conferir(
      `GET /campeonatos/:id -> mapearCampeonato`,
      await chamar(`/campeonatos/${campeonatoId}`),
      esperado.mapearCampeonato,
    );

    const listaEquipes = await chamar(`/equipes?id_campeonato=${campeonatoId}`);
    conferir('GET /equipes -> mapearTime', listaEquipes[0], esperado.mapearTime);
    conferir(
      'GET /equipes/:id -> mapearTime',
      await chamar(`/equipes/${equipes[0].id_equipe}`),
      esperado.mapearTime,
    );
    conferir('POST /equipes -> mapearTime', equipes[0], esperado.mapearTime);

    const listaJogadores = await chamar(`/jogadores?id_campeonato=${campeonatoId}`);
    conferir('GET /jogadores -> mapearJogador', listaJogadores[0], esperado.mapearJogador);
    conferir(
      'GET /jogadores?id_equipe -> mapearJogador',
      (await chamar(`/jogadores?id_equipe=${equipes[0].id_equipe}`))[0],
      esperado.mapearJogador,
    );
    conferir('POST /jogadores -> mapearJogador', jogadores[0], esperado.mapearJogador);

    const listaPartidas = await chamar(`/partidas?id_campeonato=${campeonatoId}`);
    conferir('GET /partidas -> mapearPartida', listaPartidas[0], esperado.mapearPartida);
    conferir(
      'GET /partidas/:id -> mapearPartida',
      await chamar(`/partidas/${partida.id_partida}`),
      esperado.mapearPartida,
    );
    conferir('POST /partidas -> mapearPartida', partida, esperado.mapearPartida);

    const classificacao = await chamar(`/classificacao?id_campeonato=${campeonatoId}`);
    conferir(
      'GET /classificacao -> mapearLinhaClassificacao',
      classificacao[0],
      esperado.mapearLinhaClassificacao,
    );

    const artilheiros = await chamar(`/estatisticas/artilheiros?id_campeonato=${campeonatoId}`);
    conferir('GET /estatisticas/artilheiros -> mapearRanking', artilheiros[0], esperado.mapearRanking);

    const assistencias = await chamar(`/estatisticas/assistencias?id_campeonato=${campeonatoId}`);
    conferir('GET /estatisticas/assistencias -> mapearRanking', assistencias[0], esperado.mapearRanking);

    const destaques = await chamar(`/estatisticas/destaques?id_campeonato=${campeonatoId}`);
    conferir('destaques.artilheiro -> mapearRanking', destaques.artilheiro, esperado.mapearRanking);
    conferir(
      'destaques.melhor_ataque -> mapearDestaqueTime',
      destaques.melhor_ataque,
      esperado.mapearDestaqueTime.filter(c => c !== 'amarelos' && c !== 'vermelhos'),
    );

    const lideres = await chamar(`/estatisticas/lideres?id_campeonato=${campeonatoId}`);
    conferir('lideres.artilheiros -> mapearRanking', lideres.artilheiros[0], esperado.mapearRanking);
    conferir('lideres.defesa -> mapearDefesa', lideres.defesa, esperado.mapearDefesa);
    conferir(
      'lideres.disciplina -> mapearDestaqueTime',
      lideres.disciplina,
      esperado.mapearDestaqueTime,
    );

    const sumula = await chamar(`/partidas/${partida.id_partida}/sumula`);
    conferir('GET /partidas/:id/sumula -> obterSumula', sumula, esperadoSumula.raiz);
    conferir('sumula.goleiros[] -> obterSumula', sumula.goleiros[0], esperadoSumula.goleiros);
    conferir('sumula.eventos[] -> obterSumula', sumula.eventos[0], esperadoSumula.eventos);

    // --- os numeros chegam como numero, nao como texto --------------------
    console.log('\ntipo e valor dos numeros:');
    const linhaCasa = classificacao.find(l => l.id_equipe === equipes[0].id_equipe);
    conferirValor(
      'classificacao: pontos e numero',
      typeof linhaCasa.pontos === 'number',
      `veio ${typeof linhaCasa.pontos} (${JSON.stringify(linhaCasa.pontos)})`,
    );
    conferirValor(
      'classificacao: vitoria do mandante vale 3',
      linhaCasa.pontos === 3 && linhaCasa.vitorias === 1,
      `pontos=${linhaCasa.pontos} vitorias=${linhaCasa.vitorias}`,
    );
    conferirValor(
      'coordenada e numero (nao texto)',
      typeof listaPartidas[0].latitude === 'number',
      `latitude veio ${typeof listaPartidas[0].latitude}`,
    );

    /**
     * Ida e volta da sumula. O formulario do organizador abre preenchido com o
     * que o servidor devolve, entao o que voltou tem que ser identico ao que
     * foi enviado: se um evento se perder na volta, corrigir uma sumula apagaria
     * esse evento sem ninguem perceber.
     */
    const assinatura = lista =>
      lista
        .map(e => `${e.id_jogador}:${e.tipo}:${e.quantidade}`)
        .sort()
        .join('|');
    conferirValor(
      'sumula volta igual ao que foi enviada',
      assinatura(sumula.eventos) === assinatura(eventosEnviados),
      `enviado ${assinatura(eventosEnviados)} / voltou ${assinatura(sumula.eventos)}`,
    );
    conferirValor(
      'goleiros voltam iguais',
      sumula.goleiros.map(g => g.id_jogador).sort().join(',') ===
        goleirosEnviados.slice().sort().join(','),
      `voltou ${sumula.goleiros.map(g => g.id_jogador).join(',')}`,
    );

    // o defeito que motivou a tabela de goleiro: gol sofrido so de quem jogou
    const elencoCasa = await chamar(`/jogadores?id_equipe=${equipes[0].id_equipe}`);
    const golCasa = elencoCasa.find(j => j.id_jogador === goleiroCasa.id_jogador);
    const atacanteSemGol = elencoCasa.find(j => j.id_jogador === atacanteCasa.id_jogador);
    conferirValor(
      'gol sofrido foi para o goleiro escalado',
      golCasa.gols_sofridos === 1 && golCasa.jogos_no_gol === 1,
      `gols_sofridos=${golCasa.gols_sofridos} jogos_no_gol=${golCasa.jogos_no_gol}`,
    );
    conferirValor(
      'jogador de linha nao recebeu gol sofrido',
      atacanteSemGol.gols_sofridos === 0 && atacanteSemGol.jogos_no_gol === 0,
      `gols_sofridos=${atacanteSemGol.gols_sofridos}`,
    );
    conferirValor(
      'artilheiro somou os 2 gols da sumula',
      artilheiros[0].valor === 2,
      `valor=${artilheiros[0].valor}`,
    );
  } finally {
    if (campeonatoId) {
      await chamar(`/campeonatos/${campeonatoId}`, { metodo: 'DELETE', autenticado: true });
      console.log(`\nlimpeza: campeonato ${campeonatoId} apagado`);
    }
  }

  console.log(`\n${ok} verificacoes passaram, ${falhas.length} falharam`);
  if (falhas.length) {
    for (const falha of falhas) console.log(`  - ${falha}`);
    process.exit(1);
  }
}

main().catch(erro => {
  console.error(`\nerro: ${erro.message}`);
  process.exit(1);
});
