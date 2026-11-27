import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Escudo } from '../components/atoms/Escudo';
import { Icone } from '../components/atoms/Icone';
import { Label } from '../components/atoms/Label';
import { Button } from '../components/atoms/Button';
import { EstadoCarga } from '../components/molecules/EstadoCarga';
import { FormCampeonato } from '../components/organisms/FormCampeonato';
import { ScreenTemplate } from '../components/templates/ScreenTemplate';
import {
  ativarCampeonato,
  criarCampeonato,
  listarCampeonatos,
} from '../services/campeonato';
import { logout } from '../services/auth';
import { cores, espacamentos, raios } from '../theme';
import { pluralizar } from '../utils/formato';
import { voltarAoHub } from '../navigation/acoes';

export function AdminCampeonatosScreen({ navigation }) {
  const [campeonatos, setCampeonatos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [formAberto, setFormAberto] = useState(false);
  const [erroLista, setErroLista] = useState(null);
  const [erroForm, setErroForm] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroLista(null);
    try {
      setCampeonatos(await listarCampeonatos());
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

  async function handleCriar(dados) {
    setSalvando(true);
    setErroForm(null);
    try {
      await criarCampeonato(dados);
      setFormAberto(false);
      await carregar();
    } catch (e) {
      setErroForm(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function administrar(campeonato) {
    try {
      await ativarCampeonato(campeonato.id);
      navigation.navigate('AdminArea');
    } catch (e) {
      Alert.alert('Não foi possível abrir o painel', e.message);
    }
  }

  async function handleSair() {
    setSaindo(true);
    try {
      await logout();
      voltarAoHub(navigation);
    } catch (e) {
      Alert.alert('Não foi possível encerrar a sessão', e.message);
    } finally {
      setSaindo(false);
    }
  }

  const cabecalho = (
    <View style={styles.cabecalho}>
      <View style={styles.titulos}>
        <Label variante="titulo">Área do ADM</Label>
        <Label variante="legenda">
          Selecione um campeonato para abrir o painel ou crie um novo.
        </Label>
      </View>
      <View style={styles.acoesTopo}>
        <Button
          title="Voltar"
          icone="ArrowLeft"
          tamanho="sm"
          variante="secundario"
          onPress={() => navigation.goBack()}
        />
        <Button
          title={formAberto ? 'Cancelar' : 'Novo Campeonato'}
          icone={formAberto ? 'X' : 'Plus'}
          tamanho="sm"
          variante={formAberto ? 'secundario' : 'primario'}
          desabilitado={salvando || saindo}
          onPress={() => {
            setErroForm(null);
            setFormAberto(atual => !atual);
          }}
        />
      </View>
      <Button
        title="Sair / Logout ADM"
        icone="LogOut"
        variante="perigo"
        onPress={handleSair}
        carregando={saindo}
        desabilitado={saindo}
      />
    </View>
  );

  if (carregando || erroLista) {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScreenTemplate>
          {cabecalho}
          <EstadoCarga
            carregando={carregando && !erroLista}
            erro={erroLista}
            onTentarDeNovo={carregar}
          />
        </ScreenTemplate>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScreenTemplate>
        {cabecalho}

        {formAberto ? (
          <FormCampeonato
            onSubmit={handleCriar}
            onCancelar={() => {
              setFormAberto(false);
              setErroForm(null);
            }}
            carregando={salvando}
            erro={erroForm}
          />
        ) : null}

        <View style={styles.lista}>
          {campeonatos.map(campeonato => (
            <Pressable
              key={campeonato.id}
              accessibilityRole="button"
              accessibilityLabel={`Administrar ${campeonato.nome}`}
              onPress={() => administrar(campeonato)}
              style={({ pressed }) => [styles.card, pressed && styles.pressionado]}>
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
              <View style={styles.acao}>
                <Label variante="micro" cor={cores.sobrePrimaria}>
                  Administrar
                </Label>
                <Icone nome="ChevronRight" tamanho={16} cor={cores.sobrePrimaria} />
              </View>
            </Pressable>
          ))}
        </View>
      </ScreenTemplate>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { gap: espacamentos.md },
  titulos: { gap: espacamentos.xs },
  acoesTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espacamentos.sm,
  },
  lista: { marginTop: espacamentos.lg, gap: espacamentos.sm },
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
  pressionado: { opacity: 0.75 },
  textos: { flex: 1, gap: espacamentos.xs },
  acao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.xs,
    backgroundColor: cores.primaria,
    borderRadius: raios.pill,
    paddingHorizontal: espacamentos.sm,
    paddingVertical: espacamentos.xs,
  },
});
