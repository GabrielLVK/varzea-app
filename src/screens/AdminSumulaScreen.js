import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { STATUS_PARTIDA } from '../constants/campeonato';
import { EstadoCarga } from '../components/molecules/EstadoCarga';
import { ListaVazia } from '../components/molecules/ListaVazia';
import { SectionCard } from '../components/molecules/SectionCard';
import { SuccessMessage } from '../components/molecules/SuccessMessage';
import { FormSumula } from '../components/organisms/FormSumula';
import { ScreenTemplate } from '../components/templates/ScreenTemplate';
import { avisarSumulaPublicada } from '../services/avisos';
import { listarElenco } from '../services/jogador';
import {
  despublicarSumula,
  eventosPorJogador,
  listarPartidas,
  obterSumula,
  publicarSumula,
} from '../services/partida';
import { espacamentos } from '../theme';

export function AdminSumulaScreen() {
  const [partidas, setPartidas] = useState([]);
  const [elencos, setElencos] = useState({});
  const [sumula, setSumula] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroLista, setErroLista] = useState(null);
  const [erroForm, setErroForm] = useState(null);
  const [sucesso, setSucesso] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroLista(null);
    try {
      const lista = await listarPartidas();
      // As publicadas continuam na lista: corrigir sumula agora e possivel, e
      // sem elas aqui a correcao nao teria por onde comecar. Agendadas primeiro,
      // que e o caso comum.
      const agendada = item => item.status !== STATUS_PARTIDA.finalizado;
      setPartidas([...lista.filter(agendada), ...lista.filter(item => !agendada(item))]);
    } catch (e) {
      setErroLista(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  /**
   * Carrega os dois elencos só quando a partida é escolhida — e, se ela já tem
   * súmula publicada, a súmula gravada, para o formulário abrir preenchido.
   */
  const handleSelecionarPartida = useCallback(
    async id => {
      const partida = partidas.find(item => item.id === id);
      if (!partida) return;

      setSumula(null);
      setErroForm(null);
      try {
        const [casa, fora, gravada] = await Promise.all([
          listarElenco(partida.mandanteId),
          listarElenco(partida.visitanteId),
          partida.status === STATUS_PARTIDA.finalizado ? obterSumula(id) : null,
        ]);

        setElencos({
          [partida.mandanteId]: casa,
          [partida.visitanteId]: fora,
        });
        if (gravada) {
          // a API manda um evento por linha; o formulário trabalha por jogador
          setSumula({ ...gravada, eventos: eventosPorJogador(gravada.eventos) });
        }
      } catch (e) {
        setErroForm(e.message);
      }
    },
    [partidas],
  );

  async function handleSubmit({
    partidaId,
    placarMandante,
    placarVisitante,
    eventos,
    goleiros,
  }) {
    setSalvando(true);
    setErroForm(null);
    try {
      const partida = partidas.find(item => item.id === partidaId);
      const corrigindo = partida?.status === STATUS_PARTIDA.finalizado;
      await publicarSumula(partidaId, { placarMandante, placarVisitante, eventos, goleiros });

      const resumo = `${partida?.mandante?.nome} ${placarMandante} x ${placarVisitante} ${partida?.visitante?.nome}`;
      setSucesso(corrigindo ? `Súmula corrigida: ${resumo}.` : `Súmula publicada: ${resumo}.`);

      // Aviso só na primeira publicação: corrigir um cartão lançado errado não
      // é notícia para o torcedor, e notificaria a cada salvar.
      // O aviso respeita a preferência, e falhar nele não derruba a publicação.
      if (!corrigindo) await avisarSumulaPublicada(resumo);

      await carregar();
      // relê do servidor: o formulário passa a mostrar o que ficou gravado
      const gravada = await obterSumula(partidaId);
      setSumula({ ...gravada, eventos: eventosPorJogador(gravada.eventos) });
    } catch (e) {
      setErroForm(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function handleDespublicar(partidaId) {
    setSalvando(true);
    setErroForm(null);
    try {
      await despublicarSumula(partidaId);
      setSucesso('Súmula despublicada: a partida voltou para agendada.');
      setSumula(null);
      await carregar();
    } catch (e) {
      setErroForm(e.message);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando || erroLista) {
    return (
      <EstadoCarga
        carregando={carregando && !erroLista}
        erro={erroLista}
        onTentarDeNovo={carregar}
      />
    );
  }

  return (
    <ScreenTemplate>
      <SectionCard
        titulo="Lançamento de Súmula e Resultados"
        descricao="Registre o placar e os eventos de cada partida.">
        {sucesso ? (
          <View style={styles.sucesso}>
            <SuccessMessage mensagem={sucesso} />
          </View>
        ) : null}

        {partidas.length === 0 ? (
          <ListaVazia mensagem="Nenhuma partida cadastrada. Agende um jogo na seção Jogos." />
        ) : (
          <FormSumula
            partidas={partidas}
            elencos={elencos}
            sumula={sumula}
            onSelecionarPartida={handleSelecionarPartida}
            onSubmit={handleSubmit}
            onDespublicar={handleDespublicar}
            carregando={salvando}
            erro={erroForm}
          />
        )}
      </SectionCard>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  sucesso: { marginBottom: espacamentos.md },
});
