import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { cores, espacamentos, raios } from '../../theme';
import {
  erroVisivel,
  primeiroErro,
  validarData,
  validarHora,
  validarNome,
  validarSelecao,
  validarTimesDiferentes,
} from '../../utils/validacao';
import { formatarData, mascararData, mascararHora } from '../../utils/formato';
import { Button } from '../atoms/Button';
import { IconButton } from '../atoms/IconButton';
import { Label } from '../atoms/Label';
import { ErrorMessage } from '../molecules/ErrorMessage';
import { FormField } from '../molecules/FormField';
import { MarcadorLocal } from '../molecules/MarcadorLocal';
import { SelectField } from '../molecules/SelectField';

export function FormPartida({
  times,
  partida = null,
  onSubmit,
  onCancelar,
  carregando = false,
  erro = null,
}) {
  const [mandanteId, setMandanteId] = useState('');
  const [visitanteId, setVisitanteId] = useState('');
  const [data, setData] = useState('');
  const [hora, setHora] = useState('');
  const [local, setLocal] = useState('');
  const [coordenadas, setCoordenadas] = useState(null);
  const [tocados, setTocados] = useState({});

  const horaRef = useRef(null);
  const localRef = useRef(null);

  const editando = Boolean(partida);
  // partida finalizada ja tem sumula apontando para os jogadores destas equipes
  const equipesTravadas = partida?.status === 'finalizado';

  useEffect(() => {
    setMandanteId(partida?.mandanteId ?? '');
    setVisitanteId(partida?.visitanteId ?? '');
    setData(partida ? formatarData(partida.data) : '');
    setHora(partida?.hora ?? '');
    setLocal(partida?.local ?? '');
    setCoordenadas(partida?.coordenadas ?? null);
    setTocados({});
  }, [partida]);

  const erros = {
    mandanteId: validarSelecao(mandanteId, { rotulo: 'o time mandante' }),
    visitanteId:
      validarSelecao(visitanteId, { rotulo: 'o time visitante' }) ??
      validarTimesDiferentes(mandanteId, visitanteId),
    data: validarData(data),
    hora: validarHora(hora),
    local: validarNome(local, { rotulo: 'local' }),
  };

  function tocar(campo) {
    setTocados(atual => ({ ...atual, [campo]: true }));
  }

  function enviar() {
    setTocados({
      mandanteId: true,
      visitanteId: true,
      data: true,
      hora: true,
      local: true,
    });
    if (primeiroErro(erros) || carregando) return;

    onSubmit({
      mandanteId,
      visitanteId,
      data,
      hora,
      local: local.trim(),
      coordenadas,
    });
    if (editando) return;

    setMandanteId('');
    setVisitanteId('');
    setData('');
    setHora('');
    setLocal('');
    setCoordenadas(null);
    setTocados({});
  }

  const opcoes = times.map(time => ({ valor: time.id, rotulo: time.nome }));

  return (
    <View style={styles.form}>
      {editando ? (
        <View style={styles.topo}>
          <Label variante="subtitulo">Editar Partida</Label>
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

      {equipesTravadas ? (
        <Label variante="legenda">
          Partida finalizada: dá para corrigir data, horário e local, mas trocar de equipe
          exige despublicar a súmula antes.
        </Label>
      ) : null}

      <View style={styles.dupla}>
        <SelectField
          label="Time Mandante"
          valor={mandanteId}
          opcoes={opcoes}
          aoSelecionar={setMandanteId}
          onBlur={() => tocar('mandanteId')}
          desabilitado={equipesTravadas}
          placeholder="Selecione"
          mensagemErro={erroVisivel(tocados, erros, 'mandanteId')}
          style={styles.campo}
        />

        <SelectField
          label="Time Visitante"
          valor={visitanteId}
          opcoes={opcoes}
          aoSelecionar={setVisitanteId}
          onBlur={() => tocar('visitanteId')}
          desabilitado={equipesTravadas}
          placeholder="Selecione"
          mensagemErro={erroVisivel(tocados, erros, 'visitanteId')}
          style={styles.campo}
        />
      </View>

      <View style={styles.dupla}>
        <FormField
          label="Data"
          placeholder="DD/MM/AAAA"
          value={data}
          onChangeText={valor => setData(mascararData(valor))}
          onBlur={() => tocar('data')}
          mensagemErro={erroVisivel(tocados, erros, 'data')}
          keyboardType="number-pad"
          maxLength={10}
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => horaRef.current?.focus()}
          style={styles.campo}
        />

        <FormField
          ref={horaRef}
          label="Horário"
          placeholder="HH:MM"
          value={hora}
          onChangeText={valor => setHora(mascararHora(valor))}
          onBlur={() => tocar('hora')}
          mensagemErro={erroVisivel(tocados, erros, 'hora')}
          keyboardType="number-pad"
          maxLength={5}
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => localRef.current?.focus()}
          style={styles.campo}
        />
      </View>

      <FormField
        ref={localRef}
        label="Local / Campo"
        placeholder="Ex.: Campo do Zé"
        value={local}
        onChangeText={setLocal}
        onBlur={() => tocar('local')}
        mensagemErro={erroVisivel(tocados, erros, 'local')}
        returnKeyType="go"
        onSubmitEditing={enviar}
      />

      <MarcadorLocal
        rotulo="Onde fica o campo (opcional)"
        coordenadas={coordenadas}
        aoMarcar={setCoordenadas}
        desabilitado={carregando}
      />

      <Button
        title={editando ? 'Salvar Alterações' : 'Salvar Partida'}
        icone={editando ? 'Save' : 'CalendarPlus'}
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
  dupla: {
    flexDirection: 'row',
    gap: espacamentos.sm + espacamentos.xs,
  },
  campo: { flex: 1 },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
