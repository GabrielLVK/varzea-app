import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LIMITES_SUMULA, STATUS_PARTIDA } from '../../constants/campeonato';
import { cores, espacamentos, raios } from '../../theme';
import { formatarData } from '../../utils/formato';
import { erroVisivel, primeiroErro, validarPlacar, validarSelecao } from '../../utils/validacao';
import { Button } from '../atoms/Button';
import { Icone } from '../atoms/Icone';
import { Label } from '../atoms/Label';
import { CardToggle } from '../molecules/CardToggle';
import { ErrorMessage } from '../molecules/ErrorMessage';
import { FormField } from '../molecules/FormField';
import { ListaVazia } from '../molecules/ListaVazia';
import { SelectField } from '../molecules/SelectField';
import { Stepper } from '../molecules/Stepper';

function eventoVazio() {
  return { gols: 0, assistencias: 0, amarelos: 0, vermelhos: 0 };
}

/** chave de erro/tocado do seletor de goleiro, uma por equipe */
function campoGoleiro(timeId) {
  return `goleiro_${timeId}`;
}

function grupoDaEquipe(timeId, time, elencos) {
  const elenco = elencos?.[timeId] ?? [];
  // o servidor so aceita como goleiro quem esta cadastrado como tal
  return { timeId, time, elenco, opcoesGoleiro: elenco.filter(jogador => jogador.goleiro) };
}

export function FormSumula({
  partidas,
  elencos,
  sumula = null,
  onSelecionarPartida,
  onSubmit,
  onDespublicar,
  carregando = false,
  erro = null,
}) {
  const [partidaId, setPartidaId] = useState('');
  const [placarMandante, setPlacarMandante] = useState('');
  const [placarVisitante, setPlacarVisitante] = useState('');
  const [eventos, setEventos] = useState({});
  const [tocados, setTocados] = useState({});
  const [jogadorExpandidoId, setJogadorExpandidoId] = useState(null);
  const [goleiroPorEquipe, setGoleiroPorEquipe] = useState({});

  const partida = partidas.find(item => item.id === partidaId);
  const publicada = partida?.status === STATUS_PARTIDA.finalizado;

  /**
   * Partida ja publicada abre com a sumula gravada no formulario, para corrigir
   * ser editar o que esta la — e nao digitar tudo de novo e arriscar derrubar
   * um evento por esquecimento. A sumula chega depois da selecao (vem da rede),
   * entao e efeito, nao estado inicial.
   */
  useEffect(() => {
    if (!sumula || sumula.partidaId !== partidaId) return;
    setPlacarMandante(String(sumula.placarMandante ?? ''));
    setPlacarVisitante(String(sumula.placarVisitante ?? ''));
    setEventos(sumula.eventos ?? {});
    setGoleiroPorEquipe(
      Object.fromEntries((sumula.goleiros ?? []).map(g => [g.timeId, g.jogadorId])),
    );
  }, [sumula, partidaId]);

  const grupos = partida
    ? [
        grupoDaEquipe(partida.mandanteId, partida.mandante, elencos),
        grupoDaEquipe(partida.visitanteId, partida.visitante, elencos),
      ]
    : [];

  const erros = {
    partidaId: validarSelecao(partidaId, { rotulo: 'a partida' }),
    placarMandante: partida ? validarPlacar(placarMandante) : null,
    placarVisitante: partida ? validarPlacar(placarVisitante) : null,
  };

  /**
   * Um goleiro por equipe, obrigatorio quando a equipe tem goleiro cadastrado.
   *
   * E este campo que diz de quem e o gol sofrido. Sem ele a partida nao conta
   * para o ranking de defesa, e deixar passar em silencio seria perder o dado
   * sem ninguem notar. Equipe que nao cadastrou goleiro nao tem o que escolher,
   * entao ali o aviso toma o lugar da trava.
   *
   * Um por equipe porque o gol sofrido vai inteiro para cada goleiro escalado:
   * marcar dois na mesma partida pioraria a media dos dois.
   */
  for (const grupo of grupos) {
    erros[campoGoleiro(grupo.timeId)] =
      grupo.opcoesGoleiro.length > 0
        ? validarSelecao(goleiroPorEquipe[grupo.timeId], { rotulo: 'o goleiro' })
        : null;
  }

  function tocar(campo) {
    setTocados(atual => ({ ...atual, [campo]: true }));
  }

  function selecionar(id) {
    setPartidaId(id);
    setPlacarMandante('');
    setPlacarVisitante('');
    setEventos({});
    setGoleiroPorEquipe({});
    setTocados({});
    setJogadorExpandidoId(null);
    onSelecionarPartida?.(id);
  }

  function escolherGoleiro(timeId, jogadorId) {
    setGoleiroPorEquipe(atual => ({ ...atual, [timeId]: jogadorId }));
    tocar(campoGoleiro(timeId));
  }

  function ajustar(jogadorId, chave, delta, maximo) {
    setEventos(atual => {
      const evento = atual[jogadorId] ?? eventoVazio();
      const proximo = Math.min(maximo, Math.max(0, evento[chave] + delta));
      return { ...atual, [jogadorId]: { ...evento, [chave]: proximo } };
    });
  }

  function enviar() {
    const marcados = { partidaId: true, placarMandante: true, placarVisitante: true };
    for (const grupo of grupos) marcados[campoGoleiro(grupo.timeId)] = true;
    setTocados(marcados);

    if (primeiroErro(erros) || carregando) return;
    onSubmit({
      partidaId,
      placarMandante,
      placarVisitante,
      eventos,
      goleiros: Object.values(goleiroPorEquipe).filter(Boolean),
    });
  }

  return (
    <View style={styles.form}>
      <ErrorMessage mensagem={erro} />

      <SelectField
        label="Partida"
        valor={partidaId}
        opcoes={partidas.map(item => ({
          valor: item.id,
          rotulo:
            `${item.mandante?.nome} x ${item.visitante?.nome} · ${formatarData(item.data)} · ${item.hora}` +
            (item.status === STATUS_PARTIDA.finalizado
              ? ` · publicada ${item.placarMandante}x${item.placarVisitante}`
              : ` · ${item.local}`),
        }))}
        aoSelecionar={selecionar}
        onBlur={() => tocar('partidaId')}
        placeholder="Selecione a partida"
        mensagemErro={erroVisivel(tocados, erros, 'partidaId')}
      />

      {partida ? (
        <>
          <View style={styles.placar}>
            <FormField
              label={partida.mandante?.nome}
              value={placarMandante}
              onChangeText={setPlacarMandante}
              onBlur={() => tocar('placarMandante')}
              mensagemErro={erroVisivel(tocados, erros, 'placarMandante')}
              placeholder="0"
              keyboardType="number-pad"
              maxLength={2}
              style={styles.campoPlacar}
              textAlign="center"
            />

            <Label variante="subtitulo" cor={cores.textoSecundario} style={styles.versus}>
              x
            </Label>

            <FormField
              label={partida.visitante?.nome}
              value={placarVisitante}
              onChangeText={setPlacarVisitante}
              onBlur={() => tocar('placarVisitante')}
              mensagemErro={erroVisivel(tocados, erros, 'placarVisitante')}
              placeholder="0"
              keyboardType="number-pad"
              maxLength={2}
              style={styles.campoPlacar}
              textAlign="center"
            />
          </View>

          {grupos.map(grupo => (
            <View key={grupo.timeId} style={styles.grupo}>
              {grupo.opcoesGoleiro.length > 0 ? (
                <SelectField
                  label={`Goleiro · ${grupo.time?.nome}`}
                  valor={goleiroPorEquipe[grupo.timeId] ?? ''}
                  opcoes={grupo.opcoesGoleiro.map(jogador => ({
                    valor: jogador.id,
                    rotulo: `${jogador.numero} · ${jogador.nome}`,
                  }))}
                  aoSelecionar={id => escolherGoleiro(grupo.timeId, id)}
                  onBlur={() => tocar(campoGoleiro(grupo.timeId))}
                  placeholder="Quem pegou jogo no gol"
                  mensagemErro={erroVisivel(tocados, erros, campoGoleiro(grupo.timeId))}
                />
              ) : grupo.elenco.length > 0 ? (
                <Label variante="legenda" cor={cores.textoSecundario}>
                  Nenhum jogador de {grupo.time?.nome} está cadastrado como goleiro: os
                  gols sofridos aqui não entram no ranking de defesa.
                </Label>
              ) : null}

              <Label variante="rotulo">Eventos · {grupo.time?.nome}</Label>

              {grupo.elenco.length === 0 ? (
                <ListaVazia
                  mensagem="Sem jogadores cadastrados para este time."
                  emCartao={false}
                />
              ) : (
                grupo.elenco.map(jogador => {
                  const evento = eventos[jogador.id] ?? eventoVazio();
                  const expandido = jogadorExpandidoId === jogador.id;
                  const resumo = [
                    evento.gols > 0 && `${evento.gols} gol${evento.gols === 1 ? '' : 's'}`,
                    evento.assistencias > 0 &&
                      `${evento.assistencias} assistência${evento.assistencias === 1 ? '' : 's'}`,
                    evento.amarelos > 0 && `${evento.amarelos} amarelo${evento.amarelos === 1 ? '' : 's'}`,
                    evento.vermelhos > 0 && `${evento.vermelhos} vermelho${evento.vermelhos === 1 ? '' : 's'}`,
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <View key={jogador.id} style={styles.jogador}>
                      <Pressable
                        onPress={() =>
                          setJogadorExpandidoId(atual =>
                            atual === jogador.id ? null : jogador.id,
                          )
                        }
                        accessibilityRole="button"
                        accessibilityState={{ expanded: expandido }}
                        accessibilityLabel={`Eventos de ${jogador.nome}${resumo ? `: ${resumo}` : ''}`}
                        style={({ pressed }) => [
                          styles.linhaJogador,
                          pressed && styles.pressionado,
                        ]}>
                        <View style={styles.numero}>
                          <Label variante="micro" cor={cores.texto}>
                            {jogador.numero}
                          </Label>
                        </View>
                        <Label variante="corpo" numberOfLines={1} style={styles.nome}>
                          {jogador.nome}
                        </Label>
                        {resumo ? (
                          <Label
                            variante="micro"
                            numberOfLines={1}
                            style={styles.resumo}>
                            {resumo}
                          </Label>
                        ) : null}
                        <Icone
                          nome={expandido ? 'ChevronUp' : 'ChevronDown'}
                          tamanho={18}
                          cor={cores.textoSecundario}
                        />
                      </Pressable>

                      {expandido ? (
                        <View style={styles.controles}>
                          <Stepper
                            rotulo="Gols"
                            valor={evento.gols}
                            maximo={LIMITES_SUMULA.golsMax}
                            aoDiminuir={() =>
                              ajustar(jogador.id, 'gols', -1, LIMITES_SUMULA.golsMax)
                            }
                            aoAumentar={() =>
                              ajustar(jogador.id, 'gols', 1, LIMITES_SUMULA.golsMax)
                            }
                          />
                          <Stepper
                            rotulo="Assistências"
                            valor={evento.assistencias}
                            maximo={LIMITES_SUMULA.assistenciasMax}
                            aoDiminuir={() =>
                              ajustar(
                                jogador.id,
                                'assistencias',
                                -1,
                                LIMITES_SUMULA.assistenciasMax,
                              )
                            }
                            aoAumentar={() =>
                              ajustar(
                                jogador.id,
                                'assistencias',
                                1,
                                LIMITES_SUMULA.assistenciasMax,
                              )
                            }
                          />
                          <CardToggle
                            rotulo="Amarelo"
                            cor={cores.cartaoAmarelo}
                            valor={evento.amarelos}
                            maximo={LIMITES_SUMULA.amarelosMax}
                            aoDiminuir={() =>
                              ajustar(jogador.id, 'amarelos', -1, LIMITES_SUMULA.amarelosMax)
                            }
                            aoAumentar={() =>
                              ajustar(jogador.id, 'amarelos', 1, LIMITES_SUMULA.amarelosMax)
                            }
                          />
                          <CardToggle
                            rotulo="Vermelho"
                            cor={cores.cartaoVermelho}
                            valor={evento.vermelhos}
                            maximo={LIMITES_SUMULA.vermelhosMax}
                            aoDiminuir={() =>
                              ajustar(jogador.id, 'vermelhos', -1, LIMITES_SUMULA.vermelhosMax)
                            }
                            aoAumentar={() =>
                              ajustar(jogador.id, 'vermelhos', 1, LIMITES_SUMULA.vermelhosMax)
                            }
                          />
                        </View>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          ))}
        </>
      ) : null}

      <Button
        title={publicada ? 'Salvar Correção da Súmula' : 'Salvar e Publicar Súmula'}
        icone="Send"
        onPress={enviar}
        carregando={carregando}
        desabilitado={!partida || carregando}
      />

      {/* PUT substitui, DELETE volta a partida para agendada: as duas coisas
          que o modelo antigo de contador nao permitia. */}
      {publicada && onDespublicar ? (
        <Button
          title="Despublicar e Voltar para Agendada"
          icone="Undo2"
          variante="secundario"
          onPress={() => onDespublicar(partidaId)}
          desabilitado={carregando}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: espacamentos.md },
  placar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacamentos.sm + espacamentos.xs,
    backgroundColor: cores.secundaria,
    borderRadius: raios.lg,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espacamentos.md,
  },
  campoPlacar: { flex: 1 },
  versus: { marginTop: espacamentos.lg + espacamentos.xs },
  grupo: { gap: espacamentos.sm },
  jogador: {
    gap: espacamentos.xs,
    backgroundColor: cores.secundaria,
    borderRadius: raios.lg,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espacamentos.sm + espacamentos.xs,
    paddingVertical: espacamentos.xs,
  },
  linhaJogador: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
  },
  pressionado: { opacity: 0.75 },
  resumo: {
    maxWidth: '42%',
    color: cores.textoSecundario,
  },
  numero: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raios.pill,
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  nome: { flex: 1 },
  controles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacamentos.sm,
  },
});
