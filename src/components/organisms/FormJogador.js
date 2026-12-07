import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { cores, espacamentos, raios } from '../../theme';
import {
  erroVisivel,
  primeiroErro,
  validarNome,
  validarIdade,
  validarAssistencias,
  validarGols,
  validarNumeroCamisa,
  validarSelecao,
} from '../../utils/validacao';
import { Button } from '../atoms/Button';
import { IconButton } from '../atoms/IconButton';
import { Label } from '../atoms/Label';
import { ErrorMessage } from '../molecules/ErrorMessage';
import { FormField } from '../molecules/FormField';
import { SelectField } from '../molecules/SelectField';
import { SeletorImagem } from '../molecules/SeletorImagem';

export function FormJogador({
  jogador,
  times,
  onSubmit,
  onCancelar,
  carregando = false,
  erro = null,
}) {
  const [timeId, setTimeId] = useState('');
  const [nome, setNome] = useState('');
  const [numero, setNumero] = useState('');
  const [idade, setIdade] = useState('');
  const [goleiro, setGoleiro] = useState(false);
  const [gols, setGols] = useState('0');
  const [assistencias, setAssistencias] = useState('0');
  const [foto, setFoto] = useState(null);
  const [tocados, setTocados] = useState({});
  const numeroRef = useRef(null);
  const idadeRef = useRef(null);
  const editando = Boolean(jogador);

  useEffect(() => {
    setTimeId(jogador?.timeId ?? '');
    setNome(jogador?.nome ?? '');
    setNumero(jogador?.numero ? String(jogador.numero) : '');
    setIdade(jogador?.idade ? String(jogador.idade) : '');
    setGoleiro(jogador?.posicao === 'Goleiro');
    setGols(String(jogador?.gols ?? 0));
    setAssistencias(String(jogador?.assistencias ?? 0));
    setFoto(jogador?.foto ?? null);
    setTocados({});
  }, [jogador]);

  const erros = {
    timeId: validarSelecao(timeId, { rotulo: 'a equipe' }),
    nome: validarNome(nome, { rotulo: 'nome do jogador' }),
    numero: validarNumeroCamisa(numero),
    idade: validarIdade(idade),
    gols: editando ? validarGols(gols) : null,
    assistencias: editando ? validarAssistencias(assistencias) : null,
  };

  function tocar(campo) {
    setTocados(atual => ({ ...atual, [campo]: true }));
  }

  function enviar() {
    setTocados({
      timeId: true,
      nome: true,
      numero: true,
      idade: true,
      gols: editando,
      assistencias: editando,
    });
    if (primeiroErro(erros) || carregando) return;

    onSubmit({
      timeId,
      nome: nome.trim(),
      numero,
      idade,
      goleiro,
      foto,
      ...(editando ? { gols, assistencias } : {}),
    });
  }

  return (
    <View style={styles.form}>
      {editando ? (
        <View style={styles.topo}>
          <Label variante="subtitulo">Editar Jogador</Label>
          <IconButton
            nome="X"
            rotulo="Fechar formulário"
            variante="transparente"
            tamanho={28}
            aoPressionar={onCancelar}
          />
        </View>
      ) : null}

      <ErrorMessage mensagem={erro} />

      <SeletorImagem
        rotulo="Foto do Jogador"
        valor={foto}
        nome={nome}
        aoEscolher={setFoto}
        formato="redondo"
        desabilitado={carregando}
      />

      <SelectField
        label="Equipe"
        valor={timeId}
        opcoes={times.map(time => ({ valor: time.id, rotulo: time.nome }))}
        aoSelecionar={setTimeId}
        onBlur={() => tocar('timeId')}
        placeholder="Selecione a equipe"
        mensagemErro={erroVisivel(tocados, erros, 'timeId')}
      />

      <FormField
        label="Nome do Jogador"
        placeholder="Ex.: Joãozinho"
        value={nome}
        onChangeText={setNome}
        onBlur={() => tocar('nome')}
        mensagemErro={erroVisivel(tocados, erros, 'nome')}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => numeroRef.current?.focus()}
      />

      <FormField
        ref={numeroRef}
        label="Número"
        placeholder="10"
        value={numero}
        onChangeText={setNumero}
        onBlur={() => tocar('numero')}
        mensagemErro={erroVisivel(tocados, erros, 'numero')}
        keyboardType="number-pad"
        maxLength={2}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => idadeRef.current?.focus()}
      />

      <FormField
        ref={idadeRef}
        label="Idade (opcional)"
        placeholder="Ex.: 25"
        value={idade}
        onChangeText={setIdade}
        onBlur={() => tocar('idade')}
        mensagemErro={erroVisivel(tocados, erros, 'idade')}
        keyboardType="number-pad"
        maxLength={3}
      />

      <SelectField
        label="É goleiro?"
        valor={goleiro}
        opcoes={[
          { valor: false, rotulo: 'Não' },
          { valor: true, rotulo: 'Sim' },
        ]}
        aoSelecionar={setGoleiro}
      />

      {editando ? (
        <FormField
          label="Gols"
          placeholder="0"
          value={gols}
          onChangeText={setGols}
          onBlur={() => tocar('gols')}
          mensagemErro={erroVisivel(tocados, erros, 'gols')}
          keyboardType="number-pad"
        />
      ) : null}

      {editando ? (
        <FormField
          label="Assistências"
          placeholder="0"
          value={assistencias}
          onChangeText={setAssistencias}
          onBlur={() => tocar('assistencias')}
          mensagemErro={erroVisivel(tocados, erros, 'assistencias')}
          keyboardType="number-pad"
        />
      ) : null}

      <Button
        title={editando ? 'Salvar Alterações' : 'Cadastrar Jogador'}
        icone={editando ? undefined : 'UserPlus'}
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
