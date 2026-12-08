import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { cores, espacamentos, fontes, raios, tipografia } from '../../theme';
import { Icone } from './Icone';

/**
 * Botao chapado. O toque responde trocando a cor do rosto, nao afundando:
 * no celular o dedo ja cobre o botao, entao relevo e sombra so sujam a tela.
 */
const VARIANTES = {
  primario: {
    face: cores.primaria,
    pressionada: cores.primariaEscura,
    texto: cores.sobrePrimaria,
  },
  secundario: {
    face: cores.secundaria,
    pressionada: cores.borda,
    texto: cores.sobreSecundaria,
  },
  // destrutivo pede confirmacao, nao atencao: fica tingido para a acao
  // principal da tela continuar sendo a unica cheia de cor
  perigo: {
    face: cores.perigoFundo,
    pressionada: cores.perigoFundoForte,
    texto: cores.perigo,
  },
  fantasma: {
    face: 'transparent',
    pressionada: cores.secundaria,
    texto: cores.primariaClara,
  },
};

const RAIO_POR_TAMANHO = { md: raios.lg, sm: raios.md, pill: raios.pill };
const ALTURA_POR_TAMANHO = { md: 48, sm: 40, pill: 38 };

export function Button({
  title,
  onPress,
  variante = 'primario',
  tamanho = 'md',
  icone,
  iconeDireita,
  carregando = false,
  desabilitado = false,
  style,
}) {
  const inativo = desabilitado || carregando;
  const tema = VARIANTES[variante] ?? VARIANTES.primario;

  return (
    <Pressable
      onPress={onPress}
      disabled={inativo}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inativo, busy: carregando }}
      style={({ pressed }) => [
        styles.botao,
        {
          minHeight: ALTURA_POR_TAMANHO[tamanho],
          borderRadius: RAIO_POR_TAMANHO[tamanho],
          backgroundColor: pressed && !inativo ? tema.pressionada : tema.face,
        },
        variante === 'secundario' && styles.contornado,
        variante === 'perigo' && styles.destrutivo,
        inativo && styles.inativo,
        style,
      ]}>
      {carregando ? (
        <ActivityIndicator color={tema.texto} />
      ) : (
        <View style={styles.conteudo}>
          {icone ? <Icone nome={icone} tamanho={16} cor={tema.texto} /> : null}
          <Text style={[styles.texto, { color: tema.texto }]}>{title}</Text>
          {iconeDireita ? <Icone nome={iconeDireita} tamanho={16} cor={tema.texto} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espacamentos.md,
  },
  contornado: { borderWidth: 1, borderColor: cores.bordaClara },
  destrutivo: { borderWidth: 1, borderColor: cores.perigoFundoForte },
  inativo: { opacity: 0.45 },

  conteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
  },
  texto: {
    fontFamily: fontes.corpoBold,
    fontSize: tipografia.corpo,
    letterSpacing: 0.2,
  },
});
