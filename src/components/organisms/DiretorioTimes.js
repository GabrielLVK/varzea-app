import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { extrairChave, listaVirtualizada, semEsticar } from '../../constants/lista';
import { cores, espacamentos, raios } from '../../theme';
import { Label } from '../atoms/Label';
import { EstadoCarga } from '../molecules/EstadoCarga';
import { ListaVazia } from '../molecules/ListaVazia';
import { SearchBar } from '../molecules/SearchBar';
import { SquadRow } from '../molecules/SquadRow';
import { TeamRow } from '../molecules/TeamRow';

function destaqueDoJogador(jogador) {
  if (jogador.posicao === 'Goleiro' && jogador.golsSofridos > 0) {
    return { texto: `${jogador.golsSofridos} Gols sofridos` };
  }
  if (jogador.gols > 0) return { texto: `${jogador.gols} Gols` };
  if (jogador.assistencias > 0) return { texto: `${jogador.assistencias} Assistências` };
  if (jogador.amarelos > 0) return { texto: String(jogador.amarelos), cartao: true };
  return null;
}

export function DiretorioTimes({
  times,
  elencos,
  carregando,
  erro,
  onTentarDeNovo,
  onRefresh,
  refreshing,
}) {
  const [busca, setBusca] = useState('');
  const [expandido, setExpandido] = useState(null);

  const termo = busca.trim().toLowerCase();

  const filtrados = useMemo(() => {
    if (!termo) return times ?? [];
    return (times ?? []).filter(time => {
      if (time.nome.toLowerCase().includes(termo)) return true;
      const elenco = elencos?.[time.id] ?? [];
      return elenco.some(jogador => jogador.nome.toLowerCase().includes(termo));
    });
  }, [times, elencos, termo]);

  const alternar = useCallback(id => {
    setExpandido(atual => (atual === id ? null : id));
  }, []);

  const renderItem = useCallback(
    ({ item }) => {
      const elenco = elencos?.[item.id] ?? [];
      const aberto = expandido === item.id;

      return (
        <View style={styles.cartao}>
          <Pressable
            onPress={() => alternar(item.id)}
            accessibilityRole="button"
            accessibilityState={{ expanded: aberto }}
            accessibilityLabel={`Elenco do ${item.nome}`}
            style={({ pressed }) => pressed && styles.pressionado}>
            <TeamRow time={item} aberto={aberto} />
          </Pressable>

          {aberto && elenco.length === 0 ? (
            <View style={styles.vazio}>
              <ListaVazia
                mensagem="Nenhum jogador cadastrado nesta equipe."
                emCartao={false}
              />
            </View>
          ) : null}

          {aberto
            ? elenco.map(jogador => (
                <SquadRow
                  key={jogador.id}
                  jogador={jogador}
                  destaque={destaqueDoJogador(jogador)}
                />
              ))
            : null}
        </View>
      );
    },
    [elencos, expandido, alternar],
  );

  const semDados = !times || times.length === 0;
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
      data={filtrados}
      extraData={expandido}
      keyExtractor={extrairChave}
      renderItem={renderItem}
      refreshing={refreshing}
      onRefresh={onRefresh}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.lista}
      ItemSeparatorComponent={() => <View style={styles.separador} />}
      ListHeaderComponent={
        <View style={styles.cabecalho}>
          <Label variante="titulo">Equipes Participantes</Label>
          <SearchBar
            valor={busca}
            aoMudar={setBusca}
            placeholder="Buscar time ou jogador..."
            rotulo="Buscar time ou jogador"
          />
        </View>
      }
      ListEmptyComponent={
        <ListaVazia
          mensagem={
            termo
              ? `Nenhum resultado para "${busca}".`
              : 'Nenhuma equipe cadastrada ainda.'
          }
        />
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
  cabecalho: {
    gap: espacamentos.sm + espacamentos.xs,
    marginBottom: espacamentos.md,
  },
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: raios.xl,
    borderWidth: 1,
    borderColor: cores.borda,
    overflow: 'hidden',
  },
  pressionado: { opacity: 0.8 },
  vazio: { borderTopWidth: 1, borderTopColor: cores.borda },
  separador: { height: espacamentos.md },
});
