import { StyleSheet, Text } from 'react-native';

import { cores, fontes, tipografia } from '../../theme';

export function Label({ children, variante = 'corpo', cor, style, ...props }) {
  return (
    <Text style={[styles[variante], cor && { color: cor }, style]} {...props}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  display: {
    fontFamily: fontes.display,
    fontSize: tipografia.display,
    letterSpacing: -0.5,
    color: cores.texto,
  },
  titulo: {
    fontFamily: fontes.display,
    fontSize: tipografia.titulo,
    letterSpacing: -0.3,
    color: cores.texto,
  },
  subtitulo: {
    fontFamily: fontes.displayBold,
    fontSize: tipografia.subtitulo,
    letterSpacing: -0.1,
    color: cores.texto,
  },
  corpo: {
    fontFamily: fontes.corpoSemi,
    fontSize: tipografia.corpo,
    color: cores.texto,
  },
  legenda: {
    fontFamily: fontes.corpo,
    fontSize: tipografia.legenda,
    color: cores.textoSecundario,
  },
  rotulo: {
    fontFamily: fontes.corpoBold,
    fontSize: tipografia.rotulo,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: cores.textoSecundario,
  },
  micro: {
    fontFamily: fontes.corpoSemi,
    fontSize: tipografia.micro,
    color: cores.textoSecundario,
  },
  /** placar e pontuacao: tabular para a coluna nao dancar a cada gol */
  numero: {
    fontFamily: fontes.display,
    fontSize: tipografia.subtitulo,
    color: cores.texto,
    fontVariant: ['tabular-nums'],
  },
});
