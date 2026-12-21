# Fase 04.1.1 • Iris e referência visual do Orbit

19/12/2026 · Lume · sem agentes acionados · instalação em disco concluída

## Objetivo e escopo aprovado

Verificar a instalação do perfil e importar a [referência visual oficial](../../preview/Orbit.html) com o [registro do pacote](previa-orbit.md). Preservar a branch e os trabalhos locais, inclusive domínio e testes.

## Alterações e evidências

Antes de qualquer gravação, os três destinos já existiam. Extraí os membros do ZIP em memória para comparação. Todos coincidiram integralmente com os arquivos locais. Criei apenas este relatório e acrescentei a entrada ao [índice](README.md).

O HTML reúne CSS responsivo, planeta SVG incorporado, painel, lista e mapa anual. O formulário acrescenta tarefas em memória. A função totals separa obrigações e bônus, render atualiza o painel e draw gera o histórico fictício com data de referência em 19/12/2026. A reabertura desmarca a tarefa preservando o crédito anterior.

## Decisões e aprendizado

Regravar arquivos idênticos não agregaria conteúdo e poderia alterar seus metadados. Uma divergência futura exigirá revisar o conteúdo antes de substituir. A prévia orienta a aparência. Seu cálculo de dias ativos usa créditos e bônus e não representa uma reconclusão sem crédito. O protótipo pressupõe plano positivo ao calcular o percentual. Preservar essa separação ao trabalhar com as regras reais.

## Validação e revisão

| Verificação | Esperado | Evidência |
|---|---|---|
| Git inicial | Preservar alterações | feat/daily-progress em e43222b, índice de relatórios modificado e oito arquivos não rastreados |
| ZIP e destinos | Somente arquivos previstos | Três arquivos regulares, CRC válido e conteúdo idêntico nos três caminhos |
| [Perfil](../../.codex/agents/iris.toml) | TOML válido e campos obrigatórios | tomllib leu name iris, description e developer_instructions. Local e campos correspondem ao [guia de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents). |
| Prévia | Inspeção estática | Sem integração observada com domínio ou banco. Os testes de navegador relatados no pacote não foram reproduzidos aqui. |

O perfil solicita workspace-write. A restrição a arquivos de interface e testes depende das instruções e do ambiente efetivo. Nenhuma permissão foi ampliada nesta atividade.

## Pendências e reversão

Iris não aparece entre os perfis desta sessão. Abrir nova sessão no projeto para verificar a descoberta, sem pressupor ativação. Não houve teste de execução da agente. Para reverter esta atividade, retirar somente a linha acrescida e este relatório após autorização, preservando os três arquivos preexistentes.

## Versionamento

Branch feat/daily-progress. Mensagem sugerida para avaliação futura `docs: record Iris setup and Orbit visual reference`. Sem commit ou push.
