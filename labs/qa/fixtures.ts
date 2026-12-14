export const sample = {
  requirements: [
    { id: 'R1', text: 'Cancelar com 24 horas ou mais de antecedência gera reembolso integral.' },
    { id: 'R2', text: 'Cancelar com menos de 24 horas de antecedência não gera reembolso.' },
    { id: 'R3', text: 'Repetir o cancelamento de uma reserva já reembolsada não gera outro crédito.' },
  ],
}

// Respostas simuladas. C2 contém um erro intencional no resultado esperado.
export const responses: Record<string, unknown[]> = {
  planner: [{
    scenarios: [
      {
        id: 'C1', requirementId: 'R1',
        given: 'Reserva de R$ 180 para amanhã às 15h.',
        when: 'O cliente cancela hoje às 15h.',
        then: 'O cliente recebe R$ 180 de volta.',
      },
      {
        id: 'C2', requirementId: 'R2',
        given: 'Reserva de R$ 180 para amanhã às 15h.',
        when: 'O cliente cancela hoje às 15h01.',
        then: 'O cliente recebe R$ 180 de volta.',
      },
      {
        id: 'C3', requirementId: 'R3',
        given: 'Reserva cancelada com um crédito de R$ 180 já emitido.',
        when: 'O cliente repete a solicitação de cancelamento.',
        then: 'O extrato continua com apenas um crédito de R$ 180.',
      },
    ],
  }],
  reviewer: [{
    reviews: [
      { scenarioId: 'C1', approved: true, reason: 'As 24 horas exatas estão incluídas em R1.' },
      { scenarioId: 'C2', approved: false, reason: 'Faltam 23h59. R2 exige reembolso de R$ 0.' },
      { scenarioId: 'C3', approved: true, reason: 'O extrato permite verificar que o crédito não foi duplicado.' },
    ],
  }],
}
