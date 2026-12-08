import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { cores, espacamentos, raios } from '../../theme';
import { erroVisivel, primeiroErro, validarNome } from '../../utils/validacao';
import { Button } from '../atoms/Button';
import { IconButton } from '../atoms/IconButton';
import { Label } from '../atoms/Label';
import { ErrorMessage } from '../molecules/ErrorMessage';
import { FormField } from '../molecules/FormField';
import { SeletorImagem } from '../molecules/SeletorImagem';

export function FormCampeonato({
  campeonato = null,
  onSubmit,
  onCancelar,
  carregando = false,
  erro = null,
}) {
  const [nome, setNome] = useState('');
  const [logo, setLogo] = useState(null);
  const [tocado, setTocado] = useState(false);

  const editando = Boolean(campeonato);

  useEffect(() => {
    setNome(campeonato?.nome ?? '');
    setLogo(campeonato?.logo ?? null);
    setTocado(false);
  }, [campeonato]);

  const erros = { nome: validarNome(nome, { rotulo: 'nome do campeonato' }) };

  function enviar() {
    setTocado(true);
    if (primeiroErro(erros) || carregando) return;
    onSubmit({ nome: nome.trim(), logo });
  }

  return (
    <View style={styles.form}>
      <View style={styles.topo}>
        <Label variante="subtitulo">
          {editando ? 'Editar Campeonato' : 'Novo Campeonato'}
        </Label>
        <IconButton
          nome="X"
          rotulo="Fechar formulário"
          variante="transparente"
          tamanho={28}
          aoPressionar={onCancelar}
        />
      </View>

      <ErrorMessage mensagem={erro} />

      <SeletorImagem
        rotulo="Foto / Logo do campeonato (opcional)"
        valor={logo}
        nome={nome}
        aoEscolher={setLogo}
        desabilitado={carregando}
      />

      <FormField
        label="Nome do campeonato"
        placeholder="Ex.: Copa do Bairro"
        value={nome}
        onChangeText={setNome}
        onBlur={() => setTocado(true)}
        mensagemErro={erroVisivel({ nome: tocado }, erros, 'nome')}
        returnKeyType="done"
        onSubmitEditing={enviar}
      />

      <Button
        title={editando ? 'Salvar Alterações' : 'Criar Campeonato'}
        onPress={enviar}
        carregando={carregando}
        desabilitado={carregando}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: espacamentos.md,
    backgroundColor: cores.secundaria,
    borderRadius: raios.lg,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espacamentos.md,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
