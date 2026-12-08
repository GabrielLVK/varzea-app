import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { cores, espacamentos, fontes, raios, tipografia } from '../../theme';
import { Icone } from './Icone';

/**
 * Acao destrutiva que exige segurar o dedo ate a barra encher. Toque errado
 * nao apaga nada: soltar antes do fim cancela e a barra volta.
 *
 * Substitui o Alert de confirmacao onde a tela JA explica a consequencia —
 * dois avisos para a mesma acao viram ruido e o dedo aprende a dispensar.
 */
const DURACAO_PADRAO = 1400;
const BORDA = 1;

export function BotaoSegurar({
  title,
  tituloSegurando = 'Segure para confirmar',
  icone,
  onConfirmar,
  duracao = DURACAO_PADRAO,
  desabilitado = false,
  style,
}) {
  const progresso = useRef(new Animated.Value(0)).current;
  const [segurando, setSegurando] = useState(false);
  const [larguraRosto, setLarguraRosto] = useState(0);

  function comecar() {
    setSegurando(true);
    Animated.timing(progresso, {
      toValue: 1,
      duration: duracao,
      easing: Easing.linear,
      // largura nao roda na thread nativa; o custo e aceitavel num botao so
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!finished) return;
      setSegurando(false);
      progresso.setValue(0);
      onConfirmar?.();
    });
  }

  function cancelar() {
    setSegurando(false);
    progresso.stopAnimation(() => {
      Animated.timing(progresso, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }).start();
    });
  }

  const largura = progresso.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const rotulo = segurando ? tituloSegurando : title;

  return (
    <Pressable
      onPressIn={comecar}
      onPressOut={cancelar}
      disabled={desabilitado}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint="Mantenha pressionado até a barra encher para confirmar"
      accessibilityState={{ disabled: desabilitado }}
      style={[styles.rosto, desabilitado && styles.inativo, style]}
      onLayout={(e) => setLarguraRosto(e.nativeEvent.layout.width - BORDA * 2)}>
      <View style={styles.conteudo}>
        {icone ? <Icone nome={icone} tamanho={16} cor={cores.perigo} /> : null}
        <Text style={styles.texto}>{rotulo}</Text>
      </View>

      {/* a barra vermelha cresce por cima e leva dentro uma copia branca do
          rotulo, ancorada na largura do rosto: o texto vira branco exatamente
          onde o vermelho ja passou, entao os dois estados sempre tem contraste */}
      <Animated.View style={[styles.enchimento, { width: largura }]}>
        {larguraRosto > 0 ? (
          <View style={[styles.conteudo, styles.conteudoVazado, { width: larguraRosto }]}>
            {icone ? <Icone nome={icone} tamanho={16} cor={cores.sobrePrimaria} /> : null}
            <Text style={[styles.texto, styles.textoVazado]}>{rotulo}</Text>
          </View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  inativo: { opacity: 0.45 },

  rosto: {
    minHeight: 48,
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: raios.lg,
    borderWidth: BORDA,
    borderColor: cores.perigoFundoForte,
    backgroundColor: cores.perigoFundo,
  },
  enchimento: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: cores.perigo,
  },
  conteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacamentos.sm,
    paddingHorizontal: espacamentos.md,
  },
  conteudoVazado: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  texto: {
    fontFamily: fontes.corpoBold,
    fontSize: tipografia.corpo,
    letterSpacing: 0.2,
    color: cores.perigo,
  },
  textoVazado: { color: cores.sobrePrimaria },
});
