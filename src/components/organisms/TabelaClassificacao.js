import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { COLUNAS_TABELA, LEGENDA_TABELA } from '../../constants/campeonato';
import { extrairChave, listaVirtualizada, semEsticar } from '../../constants/lista';
import { cores, espacamentos, fio, raios } from '../../theme';
import { Label } from '../atoms/Label';
import { EstadoCarga } from '../molecules/EstadoCarga';
import { ListaVazia } from '../molecules/ListaVazia';
import { StandingRow } from '../molecules/StandingRow';

function CabecalhoColunas() {
  return (
    <View style={styles.colunas}>
      <Label variante="rotulo" style={styles.posicao}>
        Pos
      </Label>
      <Label variante="rotulo" style={styles.timeColuna}>
        Time
      </Label>
      {COLUNAS_TABELA.map(coluna => (
        <Label key={coluna.chave} variante="rotulo" style={styles.celula}>
          {coluna.rotulo}
        </Label>
      ))}
    </View>
  );
}

export function TabelaClassificacao({
  linhas,
  carregando,
  erro,
  onTentarDeNovo,
  onRefresh,
  refreshing,
}) {
  const total = linhas?.length ?? 0;
  const renderItem = useCallback(
    ({ item, index }) => <StandingRow linha={item} ultima={index === total - 1} />,
    [total],
  );

  const semDados = total === 0;
  if ((carregando && semDados) || (erro && semDados)) {
    return (
      <EstadoCarga
        carregando={carregando && !erro}
        erro={erro}
        onTentarDeNovo={onTentarDeNovo}
      />
    );
  }

  return (
    <FlatList
      data={linhas}
      keyExtractor={extrairChave}
      renderItem={renderItem}
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentContainerStyle={styles.lista}
      ListHeaderComponent={
        <View>
          <Label variante="subtitulo">Classificação</Label>
          <CabecalhoColunas />
        </View>
      }
      ListEmptyComponent={
        <ListaVazia mensagem="Nenhuma equipe na classificação ainda." />
      }
      ListFooterComponent={
        semDados ? null : (
          <View style={styles.rodape}>
            <View style={styles.legendaVaga}>
              <View style={styles.disco} />
              <Label variante="legenda">Disco verde = vaga na próxima fase</Label>
            </View>
            <Label variante="micro" style={styles.legenda}>
              {LEGENDA_TABELA}
            </Label>
          </View>
        )
      }
      {...listaVirtualizada}
      {...semEsticar}
    />
  );
}

const styles = StyleSheet.create({
  lista: {
    paddingHorizontal: espacamentos.tela,
    paddingTop: espacamentos.tela,
    paddingBottom: espacamentos.xl,
  },
  colunas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm + espacamentos.xs,
    marginTop: espacamentos.md,
    paddingBottom: espacamentos.sm,
    // o fio forte fecha o cabecalho; os de baixo, finos, so separam os times
    borderBottomWidth: 1.5,
    borderBottomColor: fio.forte,
  },
  posicao: { width: 26, textAlign: 'center' },
  timeColuna: { flex: 1 },
  celula: { width: 24, textAlign: 'center' },

  rodape: { marginTop: espacamentos.md },
  legendaVaga: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
  },
  disco: {
    width: 16,
    height: 16,
    borderRadius: raios.pill,
    backgroundColor: cores.primaria,
  },
  legenda: { marginTop: espacamentos.sm, lineHeight: 16 },
});
