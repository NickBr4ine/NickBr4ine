// Relatos e identificadores fictícios.
export const sample = {
  text: 'Ao exportar o extrato em CSV, o arquivo duplica os lançamentos do cartão.',
}

export const tickets = [
  { id: 'F-104', text: 'O extrato em CSV duplica os lançamentos do cartão quando há parcelas.' },
  { id: 'F-118', text: 'O extrato em CSV fica vazio ao selecionar um período de 90 dias.' },
  { id: 'F-121', text: 'O calendário trava ao filtrar por equipe.' },
  { id: 'F-137', text: 'O calendário trava ao filtrar por projeto.' },
]

export const responses: Record<string, unknown[]> = {
  search: [{ terms: ['extrato', 'CSV', 'duplica', 'lançamentos', 'cartão'] }],
  triage: [{
    decision: 'possible_duplicate',
    ticketId: 'F-104',
    feedbackQuote: 'o arquivo duplica os lançamentos do cartão',
    ticketQuote: 'duplica os lançamentos do cartão quando há parcelas',
  }],
}
