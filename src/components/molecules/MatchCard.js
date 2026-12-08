import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { STATUS_PARTIDA } from '../../constants/campeonato';
import { cores, espacamentos, raios } from '../../theme';
import { formatarData } from '../../utils/formato';
import { Badge } from '../atoms/Badge';
import { Button } from '../atoms/Button';
import { Label } from '../atoms/Label';
import { InfoChip } from './InfoChip';
import { TeamLine } from './TeamLine';

/** diametro do entalhe da picote; metade dele fica para fora de cada lado */
const ENTALHE = 14;

export const MatchCard = memo(function MatchCard({ partida, mandante, visitante, onAbrir }) {
  const finalizada = partida.status === STATUS_PARTIDA.finalizado;
  const mandanteVenceu =
    finalizada && (partida.placarMandante ?? 0) > (partida.placarVisitante ?? 0);
  const visitanteVenceu =
    finalizada && (partida.placarVisitante ?? 0) > (partida.placarMandante ?? 0);

  return (
    <View style={styles.ticket}>
      <View style={styles.corpo}>
        <View style={styles.topo}>
          <Label variante="rotulo">{formatarData(partida.data)}</Label>
          <Badge
            texto={finalizada ? 'Finalizado' : 'Agendado'}
            variante={finalizada ? 'neutro' : 'destaque'}
          />
        </View>

        <View style={styles.times}>
          <TeamLine time={mandante} placar={partida.placarMandante} vencedor={mandanteVenceu} />
          <TeamLine time={visitante} placar={partida.placarVisitante} vencedor={visitanteVenceu} />
        </View>

        {finalizada ? (
          <Button
            title="Ver Súmula"
            variante="secundario"
            tamanho="sm"
            iconeDireita="ChevronRight"
            onPress={() => onAbrir?.(partida)}
            style={styles.botao}
          />
        ) : null}
      </View>

      {/* a partida e um ingresso: o picote separa o jogo do canhoto de detalhes */}
      <View style={styles.picote}>
        <View style={[styles.entalhe, styles.entalheEsquerdo]} />
        <View style={styles.pontilhado} />
        <View style={[styles.entalhe, styles.entalheDireito]} />
      </View>

      <View style={styles.canhoto}>
        {partida.rodada ? (
          <InfoChip icone="CalendarRange" texto={`Rodada ${partida.rodada}`} />
        ) : null}
        <InfoChip icone="Clock" texto={partida.hora} />
        <InfoChip icone="MapPin" texto={partida.local} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  ticket: {
    backgroundColor: cores.superficieAlta,
    borderRadius: raios.lg,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  corpo: { padding: espacamentos.md },

  picote: { height: ENTALHE, justifyContent: 'center' },
  entalhe: {
    position: 'absolute',
    width: ENTALHE,
    height: ENTALHE,
    borderRadius: raios.pill,
    backgroundColor: cores.fundo,
  },
  entalheEsquerdo: { left: -ENTALHE / 2 },
  entalheDireito: { right: -ENTALHE / 2 },
  pontilhado: {
    marginHorizontal: espacamentos.md,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: cores.bordaClara,
  },

  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacamentos.sm,
  },
  times: {
    marginTop: espacamentos.sm + espacamentos.xs,
    gap: espacamentos.sm + espacamentos.xxs,
  },
  botao: { marginTop: espacamentos.md },
  canhoto: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacamentos.md,
    paddingHorizontal: espacamentos.md,
    paddingTop: espacamentos.sm,
    paddingBottom: espacamentos.md,
  },
});
