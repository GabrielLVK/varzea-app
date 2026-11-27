const DIAS_SEMANA = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];

function decomporData(valor) {
  const texto = String(valor ?? '');
  const brasileira = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (brasileira) {
    return { dia: brasileira[1], mes: brasileira[2], ano: brasileira[3] };
  }
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    return { ano: iso[1], mes: iso[2], dia: iso[3] };
  }
  return null;
}

/** Aceita DD/MM/AAAA e datas ISO antigas, sempre exibe DD/MM/AAAA. */
export function formatarData(valor) {
  if (!valor) return '';
  const partes = decomporData(valor);
  if (!partes) return String(valor);
  const { ano, mes, dia } = partes;
  return `${dia}/${mes}/${ano}`;
}

/** Exibe DD/MM para datas brasileiras e ISO antigas. */
export function formatarDataCurta(valor) {
  if (!valor) return '';
  const partes = decomporData(valor);
  if (!partes) return String(valor);
  const { mes, dia } = partes;
  return `${dia}/${mes}`;
}

/** Converte DD/MM/AAAA ou ISO antigo para o dia da semana. */
export function formatarDiaHora(valor, hora) {
  if (!valor) return hora ?? '';
  const partes = decomporData(valor);
  if (!partes) return hora ?? '';
  const { ano, mes, dia } = partes;
  const data = new Date(Number(ano), Number(mes) - 1, Number(dia));
  const nomeDia = DIAS_SEMANA[data.getDay()] ?? '';
  return hora ? `${nomeDia}, ${hora}` : nomeDia;
}

export function mascararData(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '').slice(0, 8);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) {
    return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  }
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

export function mascararHora(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '').slice(0, 4);
  if (digitos.length <= 2) return digitos;
  return `${digitos.slice(0, 2)}:${digitos.slice(2)}`;
}

export function chaveOrdenacaoData(valor) {
  const partes = decomporData(valor);
  if (partes) return `${partes.ano}${partes.mes}${partes.dia}`;
  return String(valor ?? '');
}

/** pluralizar(1, 'jogador', 'jogadores') -> "1 jogador" */
export function pluralizar(quantidade, singular, plural) {
  const n = Number(quantidade) || 0;
  return `${n} ${n === 1 ? singular : plural}`;
}

export function formatarIdade(idade) {
  return idade == null ? 'Idade não informada' : `${idade} anos`;
}

/** "Unidos da Várzea" -> "UN" (usado quando o time não tem escudo) */
export function iniciaisDoTime(nome) {
  return String(nome ?? '')
    .trim()
    .slice(0, 2)
    .toUpperCase();
}

export function ordinal(posicao) {
  return `${posicao}º`;
}

export function novoId() {
  return Math.random().toString(36).slice(2, 9);
}

/** { latitude, longitude } -> "-27.09876, -52.61543" */
export function formatarCoordenadas(coords) {
  if (!coords) return '';
  return `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
}
