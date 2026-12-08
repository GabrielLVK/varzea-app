import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { STATUS_PARTIDA } from '../constants/campeonato';
import { Badge } from '../components/atoms/Badge';
import { Label } from '../components/atoms/Label';
import { EstadoCarga } from '../components/molecules/EstadoCarga';
import { InfoChip } from '../components/molecules/InfoChip';
import { ListaVazia } from '../components/molecules/ListaVazia';
import { SectionCard } from '../components/molecules/SectionCard';
import { SquadRow } from '../components/molecules/SquadRow';
import { TeamBadge } from '../components/molecules/TeamBadge';
import { ScreenTemplate } from '../components/templates/ScreenTemplate';
import { listarElenco } from '../services/jogador';
import { buscarPartida, eventosPorJogador, obterSumula } from '../services/partida';
import { cores, espacamentos, raios } from '../theme';
import { formatarCoordenadas, formatarData, pluralizar } from '../utils/formato';

function eventosDoElenco(elenco, eventos) {
  return elenco
    .map(jogador => ({
      jogador,
      ...(eventos?.[jogador.id] ?? {}),
    }))
    .filter(
      evento =>
        evento.gols > 0 ||
        evento.assistencias > 0 ||
        evento.amarelos > 0 ||
        evento.vermelhos > 0,
    );
}

function ResumoEventos({ evento }) {
  const etiquetas = [
    evento.gols > 0 && {
      chave: 'gols',
      texto: pluralizar(evento.gols, 'gol', 'gols'),
      variante: 'primario',
    },
    evento.assistencias > 0 && {
      chave: 'assistencias',
      texto: pluralizar(evento.assistencias, 'assistência', 'assistências'),
      variante: 'destaque',
    },
    evento.amarelos > 0 && {
      chave: 'amarelos',
      texto: pluralizar(evento.amarelos, 'cartão amarelo', 'cartões amarelos'),
      cor: cores.cartaoAmarelo,
    },
    evento.vermelhos > 0 && {
      chave: 'vermelhos',
      texto: pluralizar(evento.vermelhos, 'cartão vermelho', 'cartões vermelhos'),
      cor: cores.cartaoVermelho,
    },
  ].filter(Boolean);

  return (
    <View style={styles.etiquetasEventos}>
      {etiquetas.map(etiqueta => (
        <Badge
          key={etiqueta.chave}
          texto={etiqueta.texto}
          variante={etiqueta.variante ?? 'neutro'}>
          {etiqueta.cor ? (
            <View
              style={[styles.marcadorCartao, { backgroundColor: etiqueta.cor }]}
              accessibilityElementsHidden
            />
          ) : null}
        </Badge>
      ))}
    </View>
  );
}

function Elenco({ titulo, jogadores }) {
  return (
    <View style={styles.bloco}>
      <Label variante="rotulo">Elenco · {titulo}</Label>
      <View style={styles.cartaoElenco}>
        {jogadores.length === 0 ? (
          <ListaVazia mensagem="Sem jogadores cadastrados." emCartao={false} />
        ) : (
          jogadores.map(jogador => <SquadRow key={jogador.id} jogador={jogador} />)
        )}
      </View>
    </View>
  );
}

export function PartidaDetalheScreen({ route }) {
  const { id } = route.params ?? {};

  const [partida, setPartida] = useState(null);
  const [elencoMandante, setElencoMandante] = useState([]);
  const [elencoVisitante, setElencoVisitante] = useState([]);
  const [sumula, setSumula] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const encontrada = await buscarPartida(id);
      // so partida finalizada tem sumula; a terceira chamada e condicional
      const [casa, fora, registro] = await Promise.all([
        listarElenco(encontrada.mandanteId),
        listarElenco(encontrada.visitanteId),
        encontrada.status === STATUS_PARTIDA.finalizado ? obterSumula(id) : null,
      ]);

      setPartida(encontrada);
      setElencoMandante(casa);
      setElencoVisitante(fora);
      setSumula(registro);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  if (carregando || erro || !partida) {
    return (
      <EstadoCarga
        carregando={carregando && !erro}
        erro={erro}
        onTentarDeNovo={carregar}
      />
    );
  }

  const finalizada = partida.status === STATUS_PARTIDA.finalizado;
  const porJogador = eventosPorJogador(sumula?.eventos);
  const goleiros = sumula?.goleiros ?? [];
  const equipesComEventos = [
    {
      titulo: partida.mandante?.nome,
      eventos: eventosDoElenco(elencoMandante, porJogador),
    },
    {
      titulo: partida.visitante?.nome,
      eventos: eventosDoElenco(elencoVisitante, porJogador),
    },
  ].filter(equipe => equipe.eventos.length > 0);

  return (
    <ScreenTemplate>
      <View style={styles.placar}>
        <Badge
          texto={finalizada ? 'Finalizado' : 'Agendado'}
          variante={finalizada ? 'neutro' : 'destaque'}
        />

        <View style={styles.confronto}>
          <TeamBadge time={partida.mandante} />
          <View style={styles.numeros}>
            {finalizada ? (
              <Label variante="display">
                {partida.placarMandante} <Label variante="subtitulo">x</Label>{' '}
                {partida.placarVisitante}
              </Label>
            ) : (
              <Label variante="subtitulo" cor={cores.textoSecundario}>
                VS
              </Label>
            )}
          </View>
          <TeamBadge time={partida.visitante} />
        </View>

        <View style={styles.infos}>
          <InfoChip
            icone="CalendarClock"
            texto={`${formatarData(partida.data)} · ${partida.hora}`}
          />
          <InfoChip icone="MapPin" texto={partida.local} />
        </View>

        {partida.coordenadas ? (
          <View style={styles.coordenadas}>
            <InfoChip
              icone="LocateFixed"
              texto={`Campo em ${formatarCoordenadas(partida.coordenadas)}`}
            />
          </View>
        ) : null}
      </View>

      {finalizada ? (
        <SectionCard titulo="Eventos da Súmula" style={styles.secaoEventos}>
          {goleiros.length > 0 ? (
            <View style={styles.goleiros}>
              <Label variante="rotulo">No gol</Label>
              {goleiros.map(goleiro => (
                <Label key={goleiro.jogadorId} variante="corpo">
                  {goleiro.numero} · {goleiro.nome} ·{' '}
                  {goleiro.timeId === partida.mandanteId
                    ? partida.mandante?.nome
                    : partida.visitante?.nome}
                </Label>
              ))}
            </View>
          ) : null}

          {equipesComEventos.length === 0 ? (
            <ListaVazia
              mensagem="Nenhum evento individual registrado nesta súmula."
              emCartao={false}
            />
          ) : (
            <View style={styles.listaEventos}>
              {equipesComEventos.map(equipe => (
                <View key={equipe.titulo} style={styles.equipeEventos}>
                  <Label variante="rotulo">{equipe.titulo}</Label>
                  {equipe.eventos.map(evento => (
                    <View key={evento.jogador.id} style={styles.linhaEvento}>
                      <View style={styles.numeroEvento}>
                        <Label variante="micro" cor={cores.sobreSecundaria}>
                          {evento.jogador.numero}
                        </Label>
                      </View>
                      <View style={styles.detalheEvento}>
                        <Label variante="corpo">{evento.jogador.nome}</Label>
                        <ResumoEventos evento={evento} />
                      </View>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}
        </SectionCard>
      ) : null}

      <View style={styles.elencos}>
        <Elenco titulo={partida.mandante?.nome} jogadores={elencoMandante} />
        <Elenco titulo={partida.visitante?.nome} jogadores={elencoVisitante} />
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  placar: {
    backgroundColor: cores.superficie,
    borderRadius: raios.xl,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espacamentos.tela,
  },
  confronto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
    marginTop: espacamentos.tela,
  },
  numeros: { alignItems: 'center', justifyContent: 'center' },
  infos: {
    flexDirection: 'row',
    gap: espacamentos.sm + espacamentos.xs,
    marginTop: espacamentos.tela,
  },
  coordenadas: {
    flexDirection: 'row',
    marginTop: espacamentos.sm + espacamentos.xs,
  },
  secaoEventos: { marginTop: espacamentos.md },
  goleiros: { gap: espacamentos.xs, marginBottom: espacamentos.md },
  listaEventos: { gap: espacamentos.md },
  equipeEventos: { gap: espacamentos.sm },
  linhaEvento: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacamentos.sm,
    paddingVertical: espacamentos.xs,
  },
  numeroEvento: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raios.pill,
    backgroundColor: cores.secundaria,
  },
  detalheEvento: { flex: 1, gap: espacamentos.xs },
  etiquetasEventos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacamentos.xs,
  },
  marcadorCartao: { width: 8, height: 12, borderRadius: 2 },
  elencos: { marginTop: espacamentos.md, gap: espacamentos.md },
  bloco: { gap: espacamentos.sm },
  cartaoElenco: {
    backgroundColor: cores.superficie,
    borderRadius: raios.lg,
    borderWidth: 1,
    borderColor: cores.borda,
    overflow: 'hidden',
  },
});
