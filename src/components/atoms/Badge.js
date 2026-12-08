import { StyleSheet, View } from 'react-native';

import { cores, espacamentos, raios } from '../../theme';
import { Label } from './Label';

const VARIANTES = {
  destaque: { fundo: cores.destaque, texto: cores.sobreDestaque, borda: cores.bordaClara },
  neutro: { fundo: cores.secundaria, texto: cores.textoSecundario, borda: cores.borda },
  primario: { fundo: cores.primaria, texto: cores.sobrePrimaria, borda: cores.primaria },
};

export function Badge({ texto, variante = 'neutro', children, style }) {
  const paleta = VARIANTES[variante] ?? VARIANTES.neutro;

  return (
    <View
      style={[
        styles.base,
        { backgroundColor: paleta.fundo, borderColor: paleta.borda },
        style,
      ]}>
      {children}
      <Label variante="micro" cor={paleta.texto}>
        {texto}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: espacamentos.xs,
    borderWidth: 1,
    borderRadius: raios.pill,
    paddingHorizontal: espacamentos.sm,
    paddingVertical: espacamentos.xs,
  },
});
