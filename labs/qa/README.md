# QA de reservas

Um minuto muda o resultado de um cancelamento. Com 24 horas de antecedência, o cliente recebe os R$ 180 de volta. Com 23h59, o reembolso é zero.

Na demonstração offline, o primeiro agente propõe três cenários e erra o resultado de **C2**. O revisor aponta a divergência com **R2**. O programa confere os IDs e calcula a cobertura do plano de testes.

| Requisito | Cenário proposto | Revisão simulada |
| --- | --- | --- |
| R1 | Cancelar 24h antes e receber R$ 180 | Aprovado |
| R2 | Cancelar 23h59 antes e receber R$ 180 | Reprovado |
| R3 | Repetir o cancelamento sem novo crédito | Aprovado |

Os três requisitos aparecem no plano, mas só dois têm ao menos um cenário aprovado (**66,7%**). Essa métrica avalia o plano. Nenhuma aplicação de reservas é executada.

## Como rodar

Na pasta `labs/`, com Node.js 24, rode a simulação e os testes sem rede.

```sh
node cli.ts qa
node --test qa/*.test.ts
```

Para testar requisitos próprios, configure o [modelo local](../README.md) e crie `arquivo.json` na pasta `labs/`.

```json
{
  "requirements": [
    { "id": "R1", "text": "Uma reserva expira após 15 minutos sem pagamento." }
  ]
}
```

```sh
node cli.ts qa --input arquivo.json --live
```

O programa rejeita referências inexistentes, IDs duplicados e revisões incompletas. A avaliação semântica ainda depende do revisor e pode errar.
