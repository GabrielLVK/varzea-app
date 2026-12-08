import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { cores, espacamentos } from '../../theme';
import { pluralizar } from '../../utils/formato';
import { Badge } from '../atoms/Badge';
import { Escudo } from '../atoms/Escudo';
import { Icone } from '../atoms/Icone';
import { Label } from '../atoms/Label';

/** Cabecalho do cartao de equipe: resume o time e abre o elenco. */
export const TeamRow = memo(function TeamRow({ time, aberto = false }) {
  return (
    <View style={styles.linha}>
      <Escudo escudo={time.escudo} nome={time.nome} tamanho="g" />

      <View style={styles.textos}>
        <View style={styles.nomeLinha}>
          <Label variante="corpo" numberOfLines={1} style={styles.nome}>
            {time.nome}
          </Label>
          {time.colocacao ? <Badge texto={time.colocacao} variante="primario" /> : null}
        </View>

        <Label variante="legenda" numberOfLines={1}>
          {time.tecnico ? `${time.tecnico} · ` : ''}
          {pluralizar(time.totalJogadores, 'jogador', 'jogadores')}
        </Label>
      </View>

      <Icone
        nome={aberto ? 'ChevronUp' : 'ChevronDown'}
        tamanho={20}
        cor={cores.textoSecundario}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm + espacamentos.xs,
    padding: espacamentos.sm + espacamentos.xs,
  },
  textos: { flex: 1, gap: espacamentos.xxs },
  nomeLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
  },
  nome: { flexShrink: 1 },
});
