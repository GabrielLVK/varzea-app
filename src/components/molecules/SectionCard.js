import { StyleSheet, View } from 'react-native';

import { espacamentos, fio } from '../../theme';
import { Label } from '../atoms/Label';

/**
 * Secao de tela: titulo, descricao e conteudo. NAO desenha caixa.
 *
 * Quando desenhava, toda tela virava cartao-dentro-de-cartao — o conteudo ja
 * vem dentro de outros cartoes. Quem agrupa aqui e o fio e o espaco.
 */
export function SectionCard({ titulo, descricao, children, style }) {
  return (
    <View style={[styles.secao, style]}>
      <View style={styles.cabecalho}>
        <Label variante="titulo">{titulo}</Label>
        {descricao ? (
          <Label variante="legenda" style={styles.descricao}>
            {descricao}
          </Label>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  secao: { gap: espacamentos.md },
  cabecalho: {
    paddingBottom: espacamentos.sm + espacamentos.xs,
    borderBottomWidth: 1.5,
    borderBottomColor: fio.forte,
  },
  descricao: { marginTop: espacamentos.xs },
});
