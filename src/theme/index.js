/**
 * Tema "placar de esmalte": o fundo e branco porque escudo e foto de time sao
 * conteudo colorido e imprevisivel — a interface e palco, a cor e do conteudo.
 *
 * O verde aparece em dois lugares e so: a faixa do topo, que da identidade, e o
 * papel de "atual/afirmativo" (aba ativa, acao principal, vaga na proxima fase).
 * Nada de gradiente, brilho ou cartao dentro de cartao: o agrupamento vem de
 * fio, espaco e tipografia.
 */

export const cores = {
  fundo: '#FFFFFF',
  superficie: '#FFFFFF',
  /** corpo do ingresso: o unico tom acima do branco que nao e painel */
  superficieAlta: '#F3F6F4',

  /** a faixa verde do topo, e o que leva texto branco por cima (6,8:1) */
  faixa: '#15683B',
  sobreFaixa: '#FFFFFF',
  /** texto de apoio dentro da faixa (5,0:1 sobre o verde) */
  sobreFaixaSuave: '#C3E3D0',
  /** branco rebaixado para pilula e contorno DENTRO da faixa */
  sobreFaixaTenue: 'rgba(255, 255, 255, 0.14)',
  sobreFaixaContorno: 'rgba(255, 255, 255, 0.45)',

  primaria: '#15683B',
  primariaEscura: '#0F4F2C',
  /** verde para texto e icone SOBRE branco (5,4:1) */
  primariaClara: '#1A7A45',
  sobrePrimaria: '#FFFFFF',

  secundaria: '#F3F6F4',
  sobreSecundaria: '#141A16',

  destaque: '#EAF1EC',
  sobreDestaque: '#141A16',

  texto: '#141A16',
  textoSecundario: '#5E6B62',

  borda: '#E3E7E3',
  bordaClara: '#D3D9D4',
  bordaFoco: '#1A7A45',

  perigo: '#B3261E',
  perigoFundo: '#FBEDEC',
  /** o mesmo tingimento, mais fundo: contorno e toque do botao destrutivo */
  perigoFundoForte: '#E3C4C1',
  sucesso: '#1A7A45',

  cartaoAmarelo: '#8A6300',
  cartaoAmareloFundo: '#FBF2DC',
  cartaoVermelho: '#B3261E',
};

/** veu atras de modal e drawer: escurece o fundo sem apagar a tela */
export const veu = 'rgba(12, 28, 19, 0.5)';

/** fios de separacao: `linha` divide itens, `forte` fecha cabecalho de tabela */
export const fio = {
  linha: '#E3E7E3',
  forte: '#141A16',
};

/** fundo e texto das medalhas de 1º, 2º e 3º lugar nos rankings */
export const medalhas = {
  1: { fundo: '#E8C45A', texto: '#4A3708' },
  2: { fundo: '#CFD4D8', texto: '#3F464C' },
  3: { fundo: '#D9A078', texto: '#4A2E1C' },
};

export const espacamentos = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  /** padding horizontal das telas (o `px-5` do layout original) */
  tela: 20,
};

export const raios = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  pill: 999,
};

export const tipografia = {
  display: 26,
  titulo: 20,
  subtitulo: 16,
  corpo: 14,
  legenda: 12,
  rotulo: 11,
  micro: 10,
};

/**
 * Carregadas no App.js. Oswald e a voz do app — condensada, de placar e de
 * programa de jogo, que e de onde o app vem. Instrument Sans segura o texto
 * miudo, onde a Oswald ficaria estreita demais para ler.
 *
 * Com fonte custom o Android ignora `fontWeight`: o peso TEM que vir da
 * familia. Por isso cada peso e um token, e nao existe fontWeight no app.
 */
export const fontes = {
  display: 'Oswald_700Bold',
  displayBold: 'Oswald_600SemiBold',

  corpo: 'InstrumentSans_400Regular',
  corpoMedio: 'InstrumentSans_500Medium',
  corpoSemi: 'InstrumentSans_600SemiBold',
  corpoBold: 'InstrumentSans_700Bold',
};
