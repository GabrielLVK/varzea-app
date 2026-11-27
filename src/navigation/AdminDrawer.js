import { useFocusEffect } from '@react-navigation/native';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
  DrawerItem,
  DrawerItemList,
} from '@react-navigation/drawer';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Icone } from '../components/atoms/Icone';
import { Label } from '../components/atoms/Label';
import { AdminConfigScreen } from '../screens/AdminConfigScreen';
import { AdminDashboardScreen } from '../screens/AdminDashboardScreen';
import { AdminEquipesScreen } from '../screens/AdminEquipesScreen';
import { AdminJogadoresScreen } from '../screens/AdminJogadoresScreen';
import { AdminJogosScreen } from '../screens/AdminJogosScreen';
import { AdminRecursosScreen } from '../screens/AdminRecursosScreen';
import { AdminSumulaScreen } from '../screens/AdminSumulaScreen';
import { logout } from '../services/auth';
import { obterCampeonatoAtivo } from '../services/campeonato';
import { cores, espacamentos } from '../theme';
import { ID_PILHA_RAIZ, voltarAoHub } from './acoes';
import { ADMIN_OPCOES } from './adminOpcoes';
import { opcoesCabecalho } from './opcoes';

const Drawer = createDrawerNavigator();
const COMPONENTES_ADMIN = {
  AdminEquipes: AdminEquipesScreen,
  AdminJogadores: AdminJogadoresScreen,
  AdminJogos: AdminJogosScreen,
  AdminSumula: AdminSumulaScreen,
  AdminRecursos: AdminRecursosScreen,
  AdminConfig: AdminConfigScreen,
};

function icone(nome) {
  return function DrawerIcon({ color }) {
    return <Icone nome={nome} tamanho={20} cor={color} />;
  };
}

function ConteudoMenu(props) {
  const [nomeCampeonato, setNomeCampeonato] = useState('Campeonato selecionado');

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      obterCampeonatoAtivo()
        .then(campeonato => {
          if (ativo && campeonato) setNomeCampeonato(campeonato.nome);
        })
        .catch(erro => {
          Alert.alert('Erro ao carregar campeonato', erro.message);
        });
      return () => {
        ativo = false;
      };
    }, []),
  );

  function handleSair() {
    Alert.alert('Sair', 'Encerrar a sessão do organizador?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
            voltarAoHub(props.navigation);
          } catch (erro) {
            Alert.alert('Não foi possível encerrar a sessão', erro.message);
          }
        },
      },
    ]);
  }

  return (
    <DrawerContentScrollView
      {...props}
      style={styles.menu}
      contentContainerStyle={styles.menuConteudo}>
      <View style={styles.cabecalho}>
        <Label variante="titulo" cor={cores.primaria}>
          Painel do Organizador
        </Label>
        <Label variante="legenda">{nomeCampeonato}</Label>
      </View>

      <DrawerItemList {...props} />

      <DrawerItem
        label="Campeonatos"
        onPress={() =>
          props.navigation.getParent(ID_PILHA_RAIZ)?.navigate('AdminCampeonatos')
        }
        icon={icone('Trophy')}
        inactiveTintColor={cores.textoSecundario}
      />

      <DrawerItem
        label="Sair / Logout ADM"
        onPress={handleSair}
        icon={icone('LogOut')}
        inactiveTintColor={cores.perigo}
      />
    </DrawerContentScrollView>
  );
}

export function AdminDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={props => <ConteudoMenu {...props} />}
      initialRouteName="AdminDashboard"
      screenOptions={{
        ...opcoesCabecalho,
        sceneStyle: { backgroundColor: cores.fundo },
        drawerActiveTintColor: cores.primaria,
        drawerInactiveTintColor: cores.textoSecundario,
        drawerStyle: styles.drawer,
        overlayColor: 'rgba(0, 0, 0, 0.72)',
        sceneStyle: styles.cena,
      }}>
      <Drawer.Screen
        name="AdminDashboard"
        component={AdminDashboardScreen}
        options={{
          title: 'Dashboard',
          drawerLabel: 'Início',
          drawerIcon: icone('House'),
        }}
      />
      {ADMIN_OPCOES.map(opcao => {
        return (
          <Drawer.Screen
            key={opcao.rota}
            name={opcao.rota}
            component={COMPONENTES_ADMIN[opcao.rota]}
            options={{
              title: opcao.titulo,
              drawerLabel: opcao.rotuloMenu,
              drawerIcon: icone(opcao.icone),
            }}
          />
        );
      })}
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  drawer: {
    backgroundColor: cores.fundo,
  },
  cena: {
    backgroundColor: cores.fundo,
  },
  menu: {
    backgroundColor: cores.fundo,
  },
  menuConteudo: {
    backgroundColor: cores.fundo,
  },
  cabecalho: {
    paddingHorizontal: espacamentos.md,
    paddingVertical: espacamentos.md,
    gap: espacamentos.xxs,
  },
});
