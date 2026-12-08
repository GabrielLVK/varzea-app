/**
 * App.js — só a pilha raiz + o container de navegação.
 * Abas, drawer e a pilha do campeonato moram em src/navigation/.
 *
 * As fontes são carregadas aqui: até ficarem prontas o app mostra uma tela de
 * carregamento, para o texto não "pular" de fonte.
 */
// importados arquivo a arquivo de propósito: o import do pacote inteiro
// empacota todos os pesos da família.
import InstrumentSans_400Regular from '@expo-google-fonts/instrument-sans/400Regular/InstrumentSans_400Regular.ttf';
import InstrumentSans_500Medium from '@expo-google-fonts/instrument-sans/500Medium/InstrumentSans_500Medium.ttf';
import InstrumentSans_600SemiBold from '@expo-google-fonts/instrument-sans/600SemiBold/InstrumentSans_600SemiBold.ttf';
import InstrumentSans_700Bold from '@expo-google-fonts/instrument-sans/700Bold/InstrumentSans_700Bold.ttf';
import Oswald_600SemiBold from '@expo-google-fonts/oswald/600SemiBold/Oswald_600SemiBold.ttf';
import Oswald_700Bold from '@expo-google-fonts/oswald/700Bold/Oswald_700Bold.ttf';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AdminDrawer } from './src/navigation/AdminDrawer';
import { ID_PILHA_RAIZ } from './src/navigation/acoes';
import { opcoesCabecalho } from './src/navigation/opcoes';
import { TorcedorTabs } from './src/navigation/TorcedorTabs';
import { AdminCampeonatosScreen } from './src/screens/AdminCampeonatosScreen';
import { AdminLoginScreen } from './src/screens/AdminLoginScreen';
import { CampeonatosScreen } from './src/screens/CampeonatosScreen';
import { PartidaDetalheScreen } from './src/screens/PartidaDetalheScreen';
import { limparDadosLegados } from './src/services/storage';
import { cores } from './src/theme';

const Stack = createNativeStackNavigator();
const temaNavegacao = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: cores.primaria,
    background: cores.fundo,
    card: cores.superficie,
    border: cores.borda,
    text: cores.texto,
    notification: cores.primaria,
  },
};

export default function App() {
  const [fontesProntas] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    Oswald_600SemiBold,
    Oswald_700Bold,
  });

  // limpa uma vez, em segundo plano, as colecoes que a versao local deixou no
  // AsyncStorage; se falhar, tenta no proximo start
  useEffect(() => {
    limparDadosLegados().catch(() => {});
  }, []);

  if (!fontesProntas) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={cores.primaria} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider style={styles.root}>
        <StatusBar style="dark" />
        <NavigationContainer theme={temaNavegacao} style={styles.root}>
          <Stack.Navigator
            id={ID_PILHA_RAIZ}
            initialRouteName="Campeonatos"
            screenOptions={{
              ...opcoesCabecalho,
              contentStyle: { backgroundColor: cores.fundo },
            }}>
            <Stack.Screen
              name="Campeonatos"
              component={CampeonatosScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Torcedor"
              component={TorcedorTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="PartidaDetalhe"
              component={PartidaDetalheScreen}
              options={({ route }) => ({
                title: route.params?.titulo || 'Partida',
              })}
            />
            <Stack.Screen
              name="AdminLogin"
              component={AdminLoginScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AdminCampeonatos"
              component={AdminCampeonatosScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AdminArea"
              component={AdminDrawer}
              options={{ headerShown: false }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: cores.fundo },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.fundo,
  },
});
