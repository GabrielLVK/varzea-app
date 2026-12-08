import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { fonteImagem, imagens } from '../../constants/imagens';
import { obterCampeonatoAtivo } from '../../services/campeonato';
import { cores, espacamentos, fontes, raios } from '../../theme';
import { Icone } from '../atoms/Icone';
import { Label } from '../atoms/Label';

/** o `animate-ping` do Tailwind, feito com a Animated API */
function PontoPulsante() {
  const escala = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animacao = Animated.loop(
      Animated.timing(escala, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    animacao.start();
    return () => animacao.stop();
  }, [escala]);

  return (
    <View style={styles.ponto}>
      <Animated.View
        style={[
          styles.pontoEco,
          {
            opacity: escala.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0] }),
            transform: [
              { scale: escala.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) },
            ],
          },
        ]}
      />
      <View style={styles.pontoCheio} />
    </View>
  );
}

export function CabecalhoCampeonato({
  titulo = 'Copa Várzea 2026',
  subtitulo = 'Visão do Torcedor',
  status,
  onAbrirAdmin,
  onVoltar,
  acaoDireita,
}) {
  const [campeonato, setCampeonato] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      obterCampeonatoAtivo().then(item => {
        if (ativo) setCampeonato(item);
      }).catch(erro => {
        console.warn('Não foi possível carregar o campeonato ativo:', erro);
      });
      return () => {
        ativo = false;
      };
    }, []),
  );

  const tituloExibido =
    titulo === 'Copa Várzea 2026' ? campeonato?.nome ?? titulo : titulo;
  const logo =
    titulo === 'Copa Várzea 2026'
      ? fonteImagem(campeonato?.logo) ?? imagens.copa
      : imagens.copa;

  return (
    <View style={styles.cabecalho}>
      {/* o resto do app e branco e usa icone escuro; sobre a faixa some */}
      <StatusBar style="light" />

      <View style={styles.identidade}>
        {/* o logo e de quem organiza o campeonato e pode ter qualquer cor:
            a placa branca da a ele o mesmo fundo neutro do resto do app */}
        <View style={styles.placa}>
          <Image
            source={logo}
            accessibilityLabel={`Logo de ${tituloExibido}`}
            resizeMode="contain"
            style={styles.escudo}
          />
        </View>

        <View style={styles.textos}>
          <Label variante="titulo" cor={cores.sobreFaixa} numberOfLines={2}>
            {tituloExibido}
          </Label>
          <Label variante="legenda" cor={cores.sobreFaixaSuave}>
            {subtitulo}
          </Label>
        </View>
      </View>

      <View style={styles.acoes}>
        {acaoDireita}

        {onVoltar ? (
          <Pressable
            onPress={onVoltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar para a lista de campeonatos"
            style={({ pressed }) => [styles.pilula, pressed && styles.pressionado]}>
            <Icone nome="ArrowLeft" tamanho={15} cor={cores.sobreFaixa} />
            <Label variante="legenda" cor={cores.sobreFaixa} style={styles.textoPilula}>
              Campeonatos
            </Label>
          </Pressable>
        ) : null}

        {onAbrirAdmin ? (
          <Pressable
            onPress={onAbrirAdmin}
            accessibilityRole="button"
            accessibilityLabel="Área do organizador"
            style={({ pressed }) => [
              styles.pilula,
              styles.pilulaSolida,
              pressed && styles.pressionado,
            ]}>
            <Icone nome="KeyRound" tamanho={15} cor={cores.primaria} />
            <Label variante="legenda" cor={cores.primaria} style={styles.textoPilula}>
              Área do ADM
            </Label>
          </Pressable>
        ) : null}
      </View>

      {status ? (
        <View style={styles.status}>
          <PontoPulsante />
          <Label variante="legenda" cor={cores.sobreFaixa} style={styles.textoStatus}>
            {status}
          </Label>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cabecalho: {
    backgroundColor: cores.faixa,
    paddingHorizontal: espacamentos.tela,
    paddingTop: espacamentos.md,
    paddingBottom: espacamentos.lg,
  },
  identidade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm + espacamentos.xs,
  },
  placa: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raios.md,
    backgroundColor: cores.fundo,
  },
  escudo: { width: 38, height: 38 },
  textos: { flex: 1 },

  acoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: espacamentos.sm,
    marginTop: espacamentos.md,
  },
  pilula: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.xs,
    borderRadius: raios.pill,
    borderWidth: 1,
    borderColor: cores.sobreFaixaContorno,
    paddingHorizontal: espacamentos.sm + espacamentos.xs,
    paddingVertical: espacamentos.sm,
  },
  /** a entrada do ADM e a unica acao da faixa: inverte para virar o ponto claro */
  pilulaSolida: {
    backgroundColor: cores.fundo,
    borderColor: cores.fundo,
  },
  textoPilula: { fontFamily: fontes.corpoBold },
  pressionado: { opacity: 0.7 },

  status: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: espacamentos.sm,
    marginTop: espacamentos.md,
    borderRadius: raios.pill,
    backgroundColor: cores.sobreFaixaTenue,
    paddingHorizontal: espacamentos.sm + espacamentos.xs,
    paddingVertical: espacamentos.xs + espacamentos.xxs,
  },
  textoStatus: { fontFamily: fontes.corpoBold },
  ponto: { width: 8, height: 8, alignItems: 'center', justifyContent: 'center' },
  pontoEco: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: raios.pill,
    backgroundColor: cores.sobreFaixa,
  },
  pontoCheio: {
    width: 8,
    height: 8,
    borderRadius: raios.pill,
    backgroundColor: cores.sobreFaixa,
  },
});
