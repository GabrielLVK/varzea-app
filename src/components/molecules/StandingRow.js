import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { COLUNAS_TABELA, VAGAS_CLASSIFICACAO } from '../../constants/campeonato';
import { cores, espacamentos, fio, fontes, raios } from '../../theme';
import { Escudo } from '../atoms/Escudo';
import { Label } from '../atoms/Label';

export const StandingRow = memo(function StandingRow({ linha, ultima = false }) {
  const classificado = linha.posicao <= VAGAS_CLASSIFICACAO;

  return (
    <View style={[styles.linha, ultima && styles.ultima]}>
      {/* quem avanca ganha um disco verde com o numero invertido: distingue por
          forma e inversao, nao so por cor, entao sobrevive ao daltonismo */}
      <View style={[styles.posicao, classificado && styles.posicaoClassificada]}>
        <Label
          variante="numero"
          cor={classificado ? cores.sobrePrimaria : cores.textoSecundario}
          style={classificado ? styles.numeroClassificado : styles.numero}>
          {linha.posicao}
        </Label>
      </View>

      <View style={styles.time}>
        <Escudo escudo={linha.escudo} nome={linha.nome} tamanho="pp" redondo />
        <Label variante="corpo" numberOfLines={1} style={styles.nome}>
          {linha.nome}
        </Label>
      </View>

      {COLUNAS_TABELA.map(coluna => (
        <Label
          key={coluna.chave}
          variante={coluna.chave === 'pontos' ? 'numero' : 'legenda'}
          cor={coluna.chave === 'pontos' ? cores.texto : cores.textoSecundario}
          style={styles.celula}>
          {linha[coluna.chave]}
        </Label>
      ))}
    </View>
  );
});

const DISCO = 26;

const styles = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm + espacamentos.xs,
    paddingVertical: espacamentos.sm + espacamentos.xs,
    borderBottomWidth: 1,
    borderBottomColor: fio.linha,
  },
  ultima: { borderBottomWidth: 0 },

  posicao: {
    width: DISCO,
    height: DISCO,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raios.pill,
  },
  posicaoClassificada: { backgroundColor: cores.primaria },
  numero: { fontFamily: fontes.corpoBold },
  numeroClassificado: { fontSize: 14 },

  time: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm + espacamentos.xxs,
  },
  nome: { flex: 1 },
  celula: { width: 24, textAlign: 'center' },
});
