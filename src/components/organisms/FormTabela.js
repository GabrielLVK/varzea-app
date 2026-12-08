import { useRef, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { cores, espacamentos, raios } from '../../theme';
import {
  erroVisivel,
  primeiroErro,
  validarData,
  validarHora,
  validarIntervaloRodadas,
} from '../../utils/validacao';
import { mascararData, mascararHora } from '../../utils/formato';
import { Button } from '../atoms/Button';
import { Label } from '../atoms/Label';
import { ErrorMessage } from '../molecules/ErrorMessage';
import { FormField } from '../molecules/FormField';

const DIAS_PADRAO = '7';
const HORA_PADRAO = '15:00';

/** quantos jogos sairiam, para o organizador saber antes de confirmar */
function previsao(quantidadeTimes, turnoEReturno) {
  const porTurno = (quantidadeTimes * (quantidadeTimes - 1)) / 2;
  const jogos = turnoEReturno ? porTurno * 2 : porTurno;
  const rodadasPorTurno = quantidadeTimes % 2 === 0 ? quantidadeTimes - 1 : quantidadeTimes;
  const rodadas = turnoEReturno ? rodadasPorTurno * 2 : rodadasPorTurno;
  return { jogos, rodadas };
}

export function FormTabela({ quantidadeTimes, onSubmit, carregando = false, erro = null }) {
  const [dataInicio, setDataInicio] = useState('');
  const [hora, setHora] = useState(HORA_PADRAO);
  const [local, setLocal] = useState('');
  const [dias, setDias] = useState(DIAS_PADRAO);
  const [turnoEReturno, setTurnoEReturno] = useState(false);
  const [tocados, setTocados] = useState({});

  const horaRef = useRef(null);
  const diasRef = useRef(null);

  const erros = {
    dataInicio: validarData(dataInicio),
    hora: validarHora(hora),
    dias: validarIntervaloRodadas(dias),
  };

  function tocar(campo) {
    setTocados(atual => ({ ...atual, [campo]: true }));
  }

  function enviar() {
    setTocados({ dataInicio: true, hora: true, dias: true });
    if (primeiroErro(erros) || carregando) return;

    onSubmit({
      dataInicio,
      hora,
      local: local.trim() || null,
      diasEntreRodadas: Number(dias),
      turnoEReturno,
    });
  }

  const { jogos, rodadas } = previsao(quantidadeTimes, turnoEReturno);

  return (
    <View style={styles.form}>
      <Label variante="subtitulo">Gerar Tabela</Label>
      <Label variante="legenda">
        Monta todos contra todos de uma vez. Depois dá para ajustar data, horário e local de
        cada jogo.
      </Label>

      <ErrorMessage mensagem={erro} />

      <View style={styles.dupla}>
        <FormField
          label="Primeira rodada"
          placeholder="DD/MM/AAAA"
          value={dataInicio}
          onChangeText={valor => setDataInicio(mascararData(valor))}
          onBlur={() => tocar('dataInicio')}
          mensagemErro={erroVisivel(tocados, erros, 'dataInicio')}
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
          onSubmitEditing={() => diasRef.current?.focus()}
          style={styles.campo}
        />
      </View>

      <View style={styles.dupla}>
        <FormField
          ref={diasRef}
          label="Dias entre rodadas"
          placeholder="7"
          value={dias}
          onChangeText={valor => setDias(valor.replace(/\D/g, '').slice(0, 2))}
          onBlur={() => tocar('dias')}
          mensagemErro={erroVisivel(tocados, erros, 'dias')}
          keyboardType="number-pad"
          maxLength={2}
          style={styles.campo}
        />

        <FormField
          label="Local padrão (opcional)"
          placeholder="Ex.: Campo do Zé"
          value={local}
          onChangeText={setLocal}
          returnKeyType="go"
          onSubmitEditing={enviar}
          style={styles.campo}
        />
      </View>

      <View style={styles.linhaSwitch}>
        <View style={styles.textoSwitch}>
          <Label variante="corpo">Turno e returno</Label>
          <Label variante="legenda">Cada dupla joga duas vezes, uma em cada campo.</Label>
        </View>
        <Switch
          value={turnoEReturno}
          onValueChange={setTurnoEReturno}
          disabled={carregando}
          trackColor={{ true: cores.primaria }}
        />
      </View>

      <Label variante="legenda">
        {quantidadeTimes} equipes: {jogos} jogos em {rodadas} rodadas.
      </Label>

      <Button
        title="Gerar Tabela"
        icone="CalendarRange"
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
  linhaSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacamentos.md,
  },
  textoSwitch: { flex: 1 },
});
