import { StyleSheet, View } from 'react-native';

import { cores, espacamentos, fontes } from '../../theme';
import { Icone } from '../atoms/Icone';
import { Label } from '../atoms/Label';

export function InfoChip({ icone, texto, style }) {
  // o gerador de tabela nao define local: chip so com o alfinete parece defeito
  if (!texto) return null;

  return (
    <View style={[styles.chip, style]}>
      <Icone nome={icone} tamanho={15} cor={cores.textoSecundario} />
      <Label variante="legenda" numberOfLines={1} style={styles.texto}>
        {texto}
      </Label>
    </View>
  );
}

// sem fundo nem borda: dentro de um cartao a pilula virava caixa dentro de caixa
const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.xs + espacamentos.xxs,
  },
  texto: { fontFamily: fontes.corpoMedio, color: cores.textoSecundario },
});
