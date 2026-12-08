export const listaVirtualizada = {
  initialNumToRender: 8,
  maxToRenderPerBatch: 6,
  windowSize: 7,
  updateCellsBatchingPeriod: 50,
  removeClippedSubviews: true,
};

// Android 12+ estica o conteudo ao chegar no fim da rolagem. Com lista dentro de
// cartao a borda do cartao deforma junto e parece defeito, entao desligamos.
// (iOS usa `bounces`, que fica ligado por causa do pull-to-refresh.)
export const semEsticar = { overScrollMode: 'never' };

export function extrairChave(item) {
  return String(item.id);
}
