/**
 * Tradução entre o formato da API e o formato das telas.
 *
 * O backend fala a convenção do padrão desenvweb2026: `id_equipe`,
 * `equipe_nome`, `gols_sofridos`, snake_case. As telas deste app já falam
 * `id`, `time`, `golsSofridos`, camelCase.
 *
 * A tradução mora aqui, num lugar só, em vez de o backend se dobrar ao app
 * ou cada tela conhecer dois nomes para a mesma coisa. Trocar um nome de
 * campo na API passa a ser mudança de uma linha.
 *
 * `urlDeImagem` entra aqui também: a API guarda caminho relativo, e o
 * componente `<Image>` precisa de URL absoluta.
 */
import { urlDeImagem } from './config';

export function mapearCampeonato(bruto) {
  if (!bruto) return null;
  return {
    id: bruto.id_campeonato,
    nome: bruto.nome,
    logo: urlDeImagem(bruto.logo_url),
    finalizado: Boolean(bruto.finalizado),
    quantidadeEquipes: bruto.quantidade_equipes ?? 0,
    quantidadeJogos: bruto.quantidade_jogos ?? 0,
  };
}

export function mapearTime(bruto) {
  if (!bruto) return null;
  return {
    id: bruto.id_equipe,
    campeonatoId: bruto.id_campeonato,
    nome: bruto.nome,
    tecnico: bruto.tecnico ?? '',
    escudo: urlDeImagem(bruto.escudo_url),
    totalJogadores: bruto.quantidade_jogadores ?? 0,
  };
}

export function mapearJogador(bruto) {
  if (!bruto) return null;
  return {
    id: bruto.id_jogador,
    timeId: bruto.id_equipe,
    nome: bruto.nome,
    numero: bruto.numero,
    idade: bruto.idade ?? null,
    goleiro: Boolean(bruto.goleiro),
    // as telas antigas leem `posicao`; mantido para não mexer em componente
    posicao: bruto.goleiro ? 'Goleiro' : null,
    foto: urlDeImagem(bruto.foto_url),
    time: bruto.equipe_nome ?? '—',
    gols: bruto.gols ?? 0,
    assistencias: bruto.assistencias ?? 0,
    amarelos: bruto.amarelos ?? 0,
    vermelhos: bruto.vermelhos ?? 0,
    jogosNoGol: bruto.jogos_no_gol ?? 0,
    golsSofridos: bruto.gols_sofridos ?? 0,
  };
}

/** A data vem ISO do Postgres; as telas formatam DD/MM/AAAA a partir disso. */
function soData(valor) {
  if (!valor) return '';
  return String(valor).slice(0, 10);
}

/** "15:00:00" -> "15:00" */
function soHoraMinuto(valor) {
  if (!valor) return '';
  return String(valor).slice(0, 5);
}

export function mapearPartida(bruto) {
  if (!bruto) return null;
  return {
    id: bruto.id_partida,
    campeonatoId: bruto.id_campeonato,
    data: soData(bruto.data),
    hora: soHoraMinuto(bruto.hora),
    local: bruto.local ?? '',
    coordenadas:
      bruto.latitude == null || bruto.longitude == null
        ? null
        : { latitude: bruto.latitude, longitude: bruto.longitude },
    mandanteId: bruto.id_equipe_mandante,
    visitanteId: bruto.id_equipe_visitante,
    placarMandante: bruto.placar_mandante,
    placarVisitante: bruto.placar_visitante,
    status: bruto.status,
    mandante: {
      id: bruto.id_equipe_mandante,
      nome: bruto.mandante_nome,
      escudo: urlDeImagem(bruto.mandante_escudo_url),
    },
    visitante: {
      id: bruto.id_equipe_visitante,
      nome: bruto.visitante_nome,
      escudo: urlDeImagem(bruto.visitante_escudo_url),
    },
  };
}

export function mapearLinhaClassificacao(bruto) {
  if (!bruto) return null;
  return {
    id: bruto.id_equipe,
    timeId: bruto.id_equipe,
    posicao: bruto.posicao,
    nome: bruto.nome,
    escudo: urlDeImagem(bruto.escudo_url),
    jogos: bruto.jogos,
    vitorias: bruto.vitorias,
    empates: bruto.empates,
    derrotas: bruto.derrotas,
    golsPro: bruto.gols_pro,
    golsContra: bruto.gols_contra,
    saldo: bruto.saldo,
    pontos: bruto.pontos,
  };
}

/** Linha de ranking de jogador (artilharia, assistências). */
export function mapearRanking(bruto) {
  if (!bruto) return null;
  return {
    id: bruto.id_jogador,
    posicao: bruto.posicao,
    nome: bruto.nome,
    foto: urlDeImagem(bruto.foto_url),
    time: bruto.equipe_nome ?? '—',
    valor: bruto.valor,
  };
}

/** Destaque de equipe (melhor/pior ataque, disciplina). */
export function mapearDestaqueTime(bruto) {
  if (!bruto) return null;
  return {
    nome: bruto.nome,
    escudo: urlDeImagem(bruto.escudo_url),
    valor: bruto.valor,
    amarelos: bruto.amarelos,
    vermelhos: bruto.vermelhos,
  };
}

/** Melhor defesa: jogador, mas com escudo-menos e jogos no gol. */
export function mapearDefesa(bruto) {
  if (!bruto) return null;
  return {
    nome: bruto.nome,
    foto: urlDeImagem(bruto.foto_url),
    time: bruto.equipe_nome ?? '—',
    valor: bruto.valor,
    jogosNoGol: bruto.jogos_no_gol,
  };
}

export const mapearLista = (lista, fn) => (Array.isArray(lista) ? lista.map(fn) : []);
