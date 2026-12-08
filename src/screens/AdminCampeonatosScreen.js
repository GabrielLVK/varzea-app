import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { Escudo } from '../components/atoms/Escudo';
import { Icone } from '../components/atoms/Icone';
import { Label } from '../components/atoms/Label';
import { Button } from '../components/atoms/Button';
import { IconButton } from '../components/atoms/IconButton';
import { EstadoCarga } from '../components/molecules/EstadoCarga';
import { FormCampeonato } from '../components/organisms/FormCampeonato';
import { ScreenTemplate } from '../components/templates/ScreenTemplate';
import {
  ativarCampeonato,
  atualizarCampeonato,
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
  const [editando, setEditando] = useState(null);
  const [erroLista, setErroLista] = useState(null);
  const [erroForm, setErroForm] = useState(null);
  const listaRef = useRef(null);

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

  async function handleSalvar(dados) {
    setSalvando(true);
    setErroForm(null);
    try {
      if (editando) {
        await atualizarCampeonato(editando.id, dados);
        setEditando(null);
      } else {
        await criarCampeonato(dados);
        setFormAberto(false);
      }
      await carregar();
    } catch (e) {
      setErroForm(e.message);
    } finally {
      setSalvando(false);
    }
  }

  function fecharForm() {
    setFormAberto(false);
    setEditando(null);
    setErroForm(null);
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

  const faixa = (
    <View style={styles.faixa}>
      <StatusBar style="light" />
      <Label variante="titulo" cor={cores.sobreFaixa}>
        Área do ADM
      </Label>
      <Label variante="legenda" cor={cores.sobreFaixaSuave}>
        Selecione um campeonato para abrir o painel ou crie um novo.
      </Label>
    </View>
  );

  const cabecalho = (
    <View style={styles.cabecalho}>
      <View style={styles.acoesTopo}>
        <Button
          title="Voltar"
          icone="ArrowLeft"
          tamanho="sm"
          variante="secundario"
          onPress={() => navigation.goBack()}
        />
        <Button
          title={formAberto || editando ? 'Cancelar' : 'Novo Campeonato'}
          icone={formAberto || editando ? 'X' : 'Plus'}
          tamanho="sm"
          variante={formAberto || editando ? 'secundario' : 'primario'}
          desabilitado={salvando || saindo}
          onPress={() => {
            if (formAberto || editando) {
              fecharForm();
              return;
            }
            setErroForm(null);
            setFormAberto(true);
          }}
        />
      </View>
      <View style={styles.acaoSair}>
        <Button
          title="Sair / Logout ADM"
          icone="LogOut"
          tamanho="sm"
          variante="perigo"
          onPress={handleSair}
          carregando={saindo}
          desabilitado={saindo}
        />
      </View>
    </View>
  );

  if (carregando || erroLista) {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
      {faixa}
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
    {faixa}
      <ScreenTemplate scrollRef={listaRef}>
        {cabecalho}

        {formAberto || editando ? (
          <FormCampeonato
            campeonato={editando}
            onSubmit={handleSalvar}
            onCancelar={fecharForm}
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
              <IconButton
                nome="Pencil"
                rotulo={`Editar ${campeonato.nome}`}
                variante="transparente"
                tamanho={32}
                aoPressionar={() => {
                  setFormAberto(false);
                  setErroForm(null);
                  setEditando(campeonato);
                  // o formulario fica acima da lista: sem subir, o toque no lapis
                  // nao mostra nada e parece que o botao nao funcionou
                  listaRef.current?.scrollTo({ y: 0, animated: true });
                }}
              />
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
  // verde ate o topo: o inset da status bar faz parte da faixa
  safe: { flex: 1, backgroundColor: cores.faixa },
  faixa: {
    gap: espacamentos.xs,
    backgroundColor: cores.faixa,
    paddingHorizontal: espacamentos.tela,
    paddingTop: espacamentos.md,
    paddingBottom: espacamentos.lg,
  },
  cabecalho: { gap: espacamentos.md },
  acoesTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espacamentos.sm,
  },
  // sair e acao rara: em largura total competia com o botao principal da tela
  acaoSair: { alignItems: 'flex-start' },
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
