# Agentes de IA em TypeScript

Dois projetos exploram onde uma decisão de modelo precisa de uma verificação em código. Os dados são fictícios. O modo padrão reproduz respostas simuladas para que qualquer pessoa possa inspecionar o fluxo sem instalar um modelo.

| Projeto | O que o modelo propõe | O que o programa verifica |
| --- | --- | --- |
| [QA de reservas](./qa/) | Cenários e pareceres de revisão | IDs, decisões ausentes e cobertura dos requisitos |
| [Triagem de chamados](./triage/) | Termos de busca e possível duplicidade | Evidências literais, pontuação e empates |

## Experimente em um minuto

Com Node.js 24 ou superior, execute os comandos abaixo. Não há pacotes para instalar.

```sh
git clone --branch portfolio/agent-labs --single-branch https://github.com/NickBr4ine/NickBr4ine.git
cd NickBr4ine/labs
node cli.ts qa
node cli.ts triage
npm test
```

Na saída JSON, confira o campo `mode`, a sequência de chamadas em `steps` e a decisão em `result`. Na simulação de QA, três requisitos são citados e dois têm cenários aprovados. Na triagem, procure o chamado `F-104` e compare as duas citações. Os testes de integração usam um servidor HTTP temporário na própria máquina.

## Os testes detectam regressões?

Execute `node mutations.ts`. O [teste de mutação](./mutations.ts) primeiro verifica se os testes originais passam. Depois, introduz nove defeitos, um de cada vez, em cópias temporárias dos projetos.

Por exemplo, a triagem exige dois termos de vantagem entre o primeiro e o segundo chamado. Ao reduzir essa diferença para um, o agente de comparação é acionado indevidamente em uma disputa de quatro contra três. O teste de limite precisa falhar. A saída esperada ao fim da rodada é `9/9 alterações detectadas`. O resultado vale para essas nove mudanças específicas.

## Execute com um modelo local

O modo `--live` usa um servidor local que implemente `POST /v1/chat/completions`, aceite `response_format` com `json_object` e devolva o conteúdo em `choices[0].message.content`. Inicie o servidor e ajuste as variáveis abaixo no seu terminal.

```sh
export MODEL='nome-do-modelo-instalado'
export MODEL_PORT=11434
node cli.ts qa --live
node cli.ts triage --live
```

Cada projeto traz um exemplo de entrada para usar com `--input arquivo.json --live`. Sem esse parâmetro de entrada, o modelo recebe o mesmo caso fictício da simulação. As respostas podem variar. Use um servidor de confiança e dados de teste.

## Como o fluxo funciona

```mermaid
flowchart TD
    A["Entrada validada"] --> B{"Projeto"}
    B -->|QA| C["Planejar cenários"]
    C --> D["Revisar resultados esperados"]
    D --> E["Calcular cobertura por requisito"]
    B -->|Triagem| F["Extrair termos e buscar chamados"]
    F --> G{"Há um candidato claro?"}
    G -->|Sim| H["Comparar relatos e conferir citações"]
    G -->|Não| I["Revisão humana"]
    H -->|Evidência insuficiente| I
    H -->|Evidência confirmada| J["Sugerir duplicidade"]
```

A [interface comum](./core/agent.ts) recebe a finalidade de cada agente, os dados e uma função de validação. Cada consulta usa contexto próprio. Os dois modos passam pelas mesmas validações. O [programa de terminal](./cli.ts) seleciona o modo e registra as etapas.

O endereço do servidor é limitado a `127.0.0.1`, sem redirecionamentos. Cada chamada tem limite de 120 segundos. Se o servidor falhar, o programa exibe um erro e encerra a execução. As sugestões não alteram reservas nem chamados.
