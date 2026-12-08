import { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { cores, espacamentos, fontes, raios, tipografia } from '../../theme';
import { Icone } from './Icone';

export const Input = forwardRef(function Input(
  {
    erro = false,
    icone,
    iconeDireita,
    rotuloIconeDireita,
    onPressIconeDireita,
    style,
    containerStyle,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const [focado, setFocado] = useState(false);

  return (
    <View
      style={[
        styles.container,
        focado && styles.focado,
        erro && styles.comErro,
        containerStyle,
      ]}>
      {icone ? (
        <Icone
          nome={icone}
          tamanho={16}
          cor={erro ? cores.perigo : cores.textoSecundario}
        />
      ) : null}
      <TextInput
        ref={ref}
        placeholderTextColor={cores.textoSecundario}
        {...props}
        style={[styles.input, style]}
        onFocus={evento => {
          setFocado(true);
          onFocus?.(evento);
        }}
        onBlur={evento => {
          setFocado(false);
          onBlur?.(evento);
        }}
      />
      {iconeDireita ? (
        <Pressable
          onPress={onPressIconeDireita}
          accessibilityRole="button"
          accessibilityLabel={rotuloIconeDireita}
          style={({ pressed }) => [styles.acaoDireita, pressed && styles.pressionado]}>
          <Icone nome={iconeDireita} tamanho={18} cor={cores.textoSecundario} />
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
    minHeight: 48,
    backgroundColor: cores.superficie,
    borderWidth: 1.5,
    borderColor: cores.bordaClara,
    borderRadius: raios.lg,
    paddingHorizontal: espacamentos.md,
  },
  focado: { borderColor: cores.bordaFoco },
  comErro: { borderColor: cores.perigo },
  input: {
    flex: 1,
    paddingVertical: espacamentos.sm,
    fontSize: tipografia.corpo,
    fontFamily: fontes.corpoSemi,
    color: cores.texto,
  },
  acaoDireita: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: { opacity: 0.65 },
});
