import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { STATUS_PARTIDA } from '../constants/campeonato';
import { Badge } from '../components/atoms/Badge';
import { Icone } from '../components/atoms/Icone';
import { Label } from '../components/atoms/Label';
import { AdminListItem } from '../components/molecules/AdminListItem';
import { EstadoCarga } from '../components/molecules/EstadoCarga';
import { ListaVazia } from '../components/molecules/ListaVazia';
import { SectionCard } from '../components/molecules/SectionCard';
import { SuccessMessage } from '../components/molecules/SuccessMessage';
import { Button } from '../components/atoms/Button';
import { FormPartida } from '../components/organisms/FormPartida';
import { FormTabela } from '../components/organisms/FormTabela';
import { ScreenTemplate } from '../components/templates/ScreenTemplate';
import { avisarPartidaAgendada } from '../services/avisos';
import {
  atualizarPartida,
  criarPartida,
  gerarTabela,
  listarPartidas,
  removerPartida,
} from '../services/partida';
import { listarTimes } from '../services/time';
import { cores, espacamentos, raios } from '../theme';
import { formatarData } from '../utils/formato';
import { ID_PILHA_RAIZ } from '../navigation/acoes';

export function AdminJogosScreen({ navigation }) {
  const [times, setTimes] = useState([]);
  const [partidas, setPartidas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroLista, setErroLista] = useState(null);
  const [erroForm, setErroForm] = useState(null);
  const [sucesso, setSucesso] = useState(null);
  const [filtro, setFiltro] = useState('todos');
  const [editando, setEditando] = useState(null);
  const listaRef = useRef(null);
  const [mostrarGerador, setMostrarGerador] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [erroTabela, setErroTabela] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroLista(null);
    try {
      const [listaTimes, listaPartidas] = await Promise.all([
        listarTimes(),
        listarPartidas(),
      ]);
      setTimes(listaTimes);
      setPartidas(listaPartidas);
    } catch (e) {
      setErroLista(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  async function handleSubmit(dados) {
    setSalvando(true);
    setErroForm(null);
    const mandante = times.find(time => time.id === dados.mandanteId)?.nome;
    const visitante = times.find(time => time.id === dados.visitanteId)?.nome;
    try {
      if (editando) {
        await atualizarPartida(editando.id, dados);
        setSucesso(`Partida ${mandante} x ${visitante} atualizada!`);
        setEditando(null);
      } else {
        await criarPartida(dados);
        setSucesso(`Partida ${mandante} x ${visitante} agendada!`);
        // aviso so no agendamento: corrigir o local nao e novidade para ninguem
        await avisarPartidaAgendada(`${mandante} x ${visitante}`, dados.data, dados.hora);
      }
      await carregar();
    } catch (e) {
      setErroForm(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function handleGerarTabela(dados, substituir = false) {
    setGerando(true);
    setErroTabela(null);
    try {
      const { partidas: jogos, rodadas } = await gerarTabela({ ...dados, substituir });
      setSucesso(`Tabela gerada: ${jogos} jogos em ${rodadas} rodadas.`);
      setMostrarGerador(false);
      await carregar();
    } catch (e) {
      const podeSubstituir =
        e.status === 409 &&
        !substituir &&
        !partidas.some(partida => partida.status === STATUS_PARTIDA.finalizado);
      if (podeSubstituir) {
        confirmarSubstituicao(dados);
        return;
      }
      setErroTabela(e.message);
    } finally {
      setGerando(false);
    }
  }

  function confirmarSubstituicao(dados) {
    Alert.alert(
      'Trocar a tabela?',
      `As ${partidas.length} partidas da agenda serão apagadas e substituídas pela nova tabela.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Trocar tabela',
          style: 'destructive',
          onPress: () => handleGerarTabela(dados, true),
        },
      ],
    );
  }

  const partidasVisiveis = partidas.filter(partida => {
    if (filtro === 'agendados') {
      return partida.status === STATUS_PARTIDA.agendado;
    }
    if (filtro === 'finalizados') {
      return partida.status === STATUS_PARTIDA.finalizado;
    }
    return true;
  });

  const filtros = [
    { chave: 'todos', rotulo: 'Todos', quantidade: partidas.length },
    {
      chave: 'agendados',
      rotulo: 'Agendados',
      quantidade: partidas.filter(item => item.status === STATUS_PARTIDA.agendado).length,
    },
    {
      chave: 'finalizados',
      rotulo: 'Finalizados',
      quantidade: partidas.filter(item => item.status === STATUS_PARTIDA.finalizado).length,
    },
  ];

  function handleExcluir(partida) {
    Alert.alert(
      'Excluir partida',
      `Remover ${partida.mandante?.nome} x ${partida.visitante?.nome} da agenda?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await removerPartida(partida.id);
              setSucesso('Partida removida da agenda.');
              await carregar();
            } catch (e) {
              Alert.alert('Erro', e.message);
            }
          },
        },
      ],
    );
  }

  function abrirPartida(partida) {
    navigation.getParent(ID_PILHA_RAIZ)?.navigate('PartidaDetalhe', {
      id: partida.id,
      titulo: `${partida.mandante?.nome} x ${partida.visitante?.nome}`,
    });
  }

  if (carregando || erroLista) {
    return (
      <EstadoCarga
        carregando={carregando && !erroLista}
        erro={erroLista}
        onTentarDeNovo={carregar}
      />
    );
  }

  return (
    <ScreenTemplate scrollRef={listaRef}>
      <SectionCard
        titulo="Agendamento de Jogos"
        descricao="Defina os confrontos, datas e locais das partidas.">
        {sucesso ? (
          <View style={styles.sucesso}>
            <SuccessMessage mensagem={sucesso} />
          </View>
        ) : null}

        {times.length < 2 ? (
          <ListaVazia mensagem="Cadastre pelo menos duas equipes para agendar uma partida." />
        ) : (
          <>
            {editando ? null : (
              <Button
                title={mostrarGerador ? 'Fechar gerador' : 'Gerar tabela automaticamente'}
                icone="CalendarRange"
                variante="secundario"
                onPress={() => {
                  setErroTabela(null);
                  setMostrarGerador(atual => !atual);
                }}
              />
            )}

            {mostrarGerador && !editando ? (
              <FormTabela
                quantidadeTimes={times.length}
                onSubmit={handleGerarTabela}
                carregando={gerando}
                erro={erroTabela}
              />
            ) : null}

            <FormPartida
              times={times}
              partida={editando}
              onSubmit={handleSubmit}
              onCancelar={() => {
                setEditando(null);
                setErroForm(null);
              }}
              carregando={salvando}
              erro={erroForm}
            />
          </>
        )}

        <View style={styles.lista}>
          {partidas.length > 0 ? (
            <View style={styles.filtros}>
              {filtros.map(item => {
                const ativo = item.chave === filtro;
                return (
                  <Pressable
                    key={item.chave}
                    onPress={() => setFiltro(item.chave)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: ativo }}
                    style={({ pressed }) => [
                      styles.filtro,
                      ativo && styles.filtroAtivo,
                      pressed && styles.pressionado,
                    ]}>
                    <Label
                      variante="legenda"
                      cor={ativo ? cores.sobrePrimaria : cores.textoSecundario}>
                      {item.rotulo} ({item.quantidade})
                    </Label>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {partidas.length === 0 ? (
            <ListaVazia mensagem="Nenhuma partida agendada ainda." />
          ) : partidasVisiveis.length === 0 ? (
            <ListaVazia
              mensagem={
                filtro === 'agendados'
                  ? 'Nenhuma partida agendada no momento.'
                  : 'Nenhuma partida finalizada ainda.'
              }
            />
          ) : (
            partidasVisiveis.map(partida => (
              <AdminListItem
                key={partida.id}
                aoPressionar={() => abrirPartida(partida)}
                rotuloPressionar={`Abrir partida ${partida.mandante?.nome} x ${partida.visitante?.nome}`}
                aoEditar={() => {
                  setErroForm(null);
                  setMostrarGerador(false);
                  setEditando(partida);
                  // o formulario fica acima da lista: sem subir, o toque no lapis
                  // nao mostra nada e parece que o botao nao funcionou
                  listaRef.current?.scrollTo({ y: 0, animated: true });
                }}
                rotuloEditar={`Editar partida ${partida.mandante?.nome} x ${partida.visitante?.nome}`}
                aoExcluir={
                  partida.status === STATUS_PARTIDA.finalizado
                    ? undefined
                    : () => handleExcluir(partida)
                }
                rotuloExcluir={
                  partida.status === STATUS_PARTIDA.finalizado
                    ? undefined
                    : 'Excluir partida'
                }>
                <View style={styles.conteudoItem}>
                  <Badge
                    texto={
                      partida.status === STATUS_PARTIDA.finalizado
                        ? 'Finalizado'
                        : 'Agendado'
                    }
                    variante={
                      partida.status === STATUS_PARTIDA.finalizado
                        ? 'neutro'
                        : 'destaque'
                    }
                  />

                  {partida.status === STATUS_PARTIDA.finalizado ? (
                    <View style={styles.placar}>
                      <Label variante="corpo">
                        {partida.mandante?.nome}
                      </Label>
                      <Label variante="subtitulo">
                        {partida.placarMandante} x {partida.placarVisitante}
                      </Label>
                      <Label variante="corpo">
                        {partida.visitante?.nome}
                      </Label>
                    </View>
                  ) : (
                    <Label variante="corpo">
                      {partida.mandante?.nome}{' '}
                      <Label variante="corpo" cor={cores.textoSecundario}>
                        x
                      </Label>{' '}
                      {partida.visitante?.nome}
                    </Label>
                  )}

                  <View style={styles.infos}>
                    {partida.rodada ? (
                      <View style={styles.info}>
                        <Icone
                          nome="CalendarRange"
                          tamanho={14}
                          cor={cores.textoSecundario}
                        />
                        <Label variante="legenda">Rodada {partida.rodada}</Label>
                      </View>
                    ) : null}
                    <View style={styles.info}>
                      <Icone nome="Clock" tamanho={14} cor={cores.textoSecundario} />
                      <Label variante="legenda">
                        {formatarData(partida.data)}
                        {' · '}
                        {partida.hora}
                      </Label>
                    </View>
                    <View style={styles.info}>
                      <Icone nome="MapPin" tamanho={14} cor={cores.textoSecundario} />
                      <Label variante="legenda">{partida.local}</Label>
                    </View>
                  </View>
                </View>
              </AdminListItem>
            ))
          )}
        </View>
      </SectionCard>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  sucesso: { marginBottom: espacamentos.md },
  lista: { marginTop: espacamentos.tela, gap: espacamentos.sm + espacamentos.xxs },
  filtros: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.xs,
    backgroundColor: cores.secundaria,
    borderRadius: raios.pill,
    padding: espacamentos.xs,
  },
  filtro: {
    flex: 1,
    alignItems: 'center',
    borderRadius: raios.pill,
    paddingVertical: espacamentos.sm,
  },
  filtroAtivo: { backgroundColor: cores.primaria },
  pressionado: { opacity: 0.75 },
  conteudoItem: { gap: espacamentos.xs },
  placar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacamentos.sm,
  },
  infos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacamentos.md,
    marginTop: espacamentos.xxs,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.xs,
  },
});
