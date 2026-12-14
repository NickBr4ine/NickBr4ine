# Triagem de feedback

Um usuário relatou lançamentos duplicados no extrato em CSV. Esse problema já foi registrado? O exemplo sugere o chamado `F-104` e mostra os dois trechos que sustentam a comparação.

Na pasta `labs/`, com Node.js 24, execute o exemplo reproduzível ou os testes.

```sh
node cli.ts triage
node --test triage/*.test.ts
```

Para consultar o [modelo local](../README.md), salve um relato fictício em `arquivo.json`.

```json
{"text":"Meu calendário trava ao filtrar."}
```

```sh
node cli.ts triage --input arquivo.json --live
```

O modelo escolhe até seis palavras do relato. A busca local compara esses termos com quatro chamados fictícios, ignorando caixa e acentos. O primeiro resultado precisa de pelo menos três correspondências e, se houver concorrente, de dois termos de vantagem. O campo `trace` mostra a consulta e os resultados.

A segunda chamada compara os sintomas. O código verifica o identificador e exige duas citações literais com três termos da busca em comum. Uma dúvida, um empate ou uma citação sem suporte leva a `human_review`. No exemplo do calendário, dois chamados empatam se a pesquisa usar os três termos.

`possible_duplicate` é uma sugestão. A busca pode perder sinônimos e as citações não provam a causa do erro. Nenhum chamado é alterado. O modo ao vivo envia o relato e os candidatos ao servidor local do modelo.
