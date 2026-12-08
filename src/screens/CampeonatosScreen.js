import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Escudo } from '../components/atoms/Escudo';
import { Icone } from '../components/atoms/Icone';
import { Input } from '../components/atoms/Input';
import { Label } from '../components/atoms/Label';
import { CabecalhoCampeonato } from '../components/organisms/CabecalhoCampeonato';
import { EstadoCarga } from '../components/molecules/EstadoCarga';
import { TorcedorTemplate } from '../components/templates/TorcedorTemplate';
import { ativarCampeonato, listarCampeonatos } from '../services/campeonato';
import { semEsticar } from '../constants/lista';
import { cores, espacamentos, raios } from '../theme';
import { pluralizar } from '../utils/formato';

export function CampeonatosScreen({ navigation }) {
  const [campeonatos, setCampeonatos] = useState([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCarregando(true);
    setErro(null);
    try {
      setCampeonatos(await listarCampeonatos());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  async function abrirCampeonato(campeonato) {
    try {
      await ativarCampeonato(campeonato.id);
      navigation.navigate('Torcedor');
    } catch (e) {
      Alert.alert('Não foi possível abrir o campeonato', e.message);
    }
  }

  const filtrados = campeonatos.filter(campeonato =>
    campeonato.nome.toLocaleLowerCase().includes(busca.trim().toLocaleLowerCase()),
  );

  const cabecalho = (
    <CabecalhoCampeonato
      titulo="VárzeaApp"
      subtitulo="Campeonatos"
      onAbrirAdmin={() => navigation.navigate('AdminLogin')}
    />
  );

  return (
    <TorcedorTemplate cabecalho={cabecalho}>
      {carregando || erro ? (
        <EstadoCarga
          carregando={carregando && !erro}
          erro={erro}
          onTentarDeNovo={() => carregar()}
        />
      ) : (
        <ScrollView
          {...semEsticar}
          contentContainerStyle={styles.conteudo}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                carregar(true);
              }}
            />
          }>
          <View style={styles.introducao}>
            <Label variante="titulo">Lista de Campeonatos</Label>
            <Label variante="legenda">
              Escolha um campeonato para acompanhar equipes, jogos e estatísticas.
            </Label>
          </View>

          <Input
            icone="Search"
            value={busca}
            onChangeText={setBusca}
            placeholder="Buscar campeonato"
            accessibilityLabel="Buscar campeonato"
            returnKeyType="search"
          />

          {filtrados.length === 0 ? (
            <View style={styles.vazio}>
              <Icone nome="Trophy" tamanho={28} cor={cores.textoSecundario} />
              <Label variante="corpo">
                {busca ? 'Nenhum campeonato encontrado.' : 'Nenhum campeonato cadastrado.'}
              </Label>
            </View>
          ) : (
            filtrados.map(campeonato => (
              <Pressable
                key={campeonato.id}
                accessibilityRole="button"
                accessibilityLabel={`Abrir campeonato ${campeonato.nome}`}
                onPress={() => abrirCampeonato(campeonato)}
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.cardPressionado,
                ]}>
                <Escudo
                  escudo={campeonato.logo}
                  nome={campeonato.nome}
                  tamanho="g"
                />
                <View style={styles.textos}>
                  <Label variante="subtitulo" numberOfLines={1}>
                    {campeonato.nome}
                  </Label>
                  <Label variante="legenda">
                    {pluralizar(campeonato.quantidadeEquipes, 'equipe', 'equipes')}
                    {' · '}
                    {pluralizar(campeonato.quantidadeJogos, 'jogo', 'jogos')}
                  </Label>
                </View>
                <Icone nome="ChevronRight" tamanho={20} cor={cores.textoSecundario} />
              </Pressable>
            ))
          )}
        </ScrollView>
      )}
    </TorcedorTemplate>
  );
}

const styles = StyleSheet.create({
  conteudo: {
    padding: espacamentos.tela,
    paddingBottom: espacamentos.xl,
    gap: espacamentos.md,
  },
  introducao: { gap: espacamentos.xs },
  card: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.md,
    padding: espacamentos.md,
    borderRadius: raios.xl,
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  cardPressionado: { opacity: 0.75 },
  textos: { flex: 1, gap: espacamentos.xs },
  vazio: {
    alignItems: 'center',
    gap: espacamentos.sm,
    paddingVertical: espacamentos.xl,
  },
});
