# Fase 04.1.1 • Motor de progresso diário

20/12/2026 · Lume, implementação e testes · Atlas e Argus, leitura · Concluída

## Objetivo e escopo aprovado
Concluir os sete ciclos do [plano](../plans/fase-04-1-1-progresso-diario.md) em modo híbrido. Oito estados, seis campos de entrada e saída exata com progress e status. Sem integrações.

## Alterações e evidências
Ampliei [a função](../../src/domain/dailyProgress.js) e [os testes](../../tests/domain/dailyProgress.test.js) locais preservando o T06 original. Registrei aprovação das ADRs 002–005 e 009, criei a [011](../decisions/ADR-011.md) e atualizei plano e índices de documentação e relatórios. Nenhuma exclusão.

## Decisões e aprendizado
Atlas derivou a precedência e o limite por subtração. Argus destacou independentemente a reconclusão e os totais parciais. Sem divergência sobre o contrato. Cada folha concluída soma uma atividade. Inferir bônus pelo excedente falha em B1. Receber eventos permitiria auditar identidades, mas misturaria agregação e classificação. Reavaliar em um agregador quando houver eventos reais.

## Validação e revisão
Node v26.15.1. A contagem padrão neste ambiente agrupa por arquivo. Com `--test-isolation=none` o executor detalhou os testes individuais.

| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| Base npm test e node --test tests/domain/dailyProgress.test.js | Preservar T06 | 2 arquivos e 1 arquivo passaram respectivamente |
| 1 · T06 | 1/4 e 1/5 | 2 verdes com divisão existente |
| 2 · T05, T09, T08 | Zero sem crédito | RED partial em lugar de empty, GREEN 3 após tratar zero, demais até 7 verdes |
| 3 · T10 B1, T07 | Separar bônus e vaga | RED complete em lugar de golden, GREEN 8 consultando bônus, 9 com vaga |
| 4 · T03, T04 | Sem divisão por zero | 10 e 11 verdes sem alteração |
| 5 · T01, T02, T13 B2 | Futuro antes da lacuna | RED NaN e complete, GREEN 12 com unknown. RED unknown, GREEN 13 com future. B2 levou a 14 |
| 6 · E01–E05 | TypeError antes de RangeError | Cinco RED por exceção ausente. GREEN sucessivos 15–19 por forma, tipos, faixas, relações e dados parciais ou futuros. Extração de validate e simplificação dos estados mantiveram 19 |
| 7 · T11, T12, Q01–Q03 | Precisão e independência | 20–23 verdes. spawnSync EPERM na sandbox foi infraestrutura. Diagnóstico externo 24 verdes. Worker isolado na sandbox 24 verdes |
| Final npm test e node --test tests/domain/dailyProgress.test.js | Sem regressões | 2/2 arquivos e 1/1 arquivo. Contagem individual 25/25 incluindo fundação |

A revisão estática final de Argus confirmou a matriz e os documentos. A função pressupõe dados simples e estáveis. Um getter que muda a cada leitura pode invalidar essa premissa. Se esse tipo de entrada passar a ser aceito, capturar cada campo uma vez. A revisão dos 12 arquivos da rodada incluiu os não rastreados, sem segredos identificados, espaços finais ou destinos ausentes nos 55 links locais. `git diff --check` passou nos rastreados.

B1 e B2 simulam totais. Não verificam identidade, deduplicação, calendário ou persistência. O domínio não importa dependências. Q03 observou relógio, aleatoriedade, console e operações selecionadas de E/S durante sucesso e erro, com restauração em finally. A observação é limitada às chamadas monitoradas e não prova pureza.

## Pendências e reversão
Agregação, HTTP, banco, recorrências, painel e QML permanecem fora desta entrega. Para desfazer, preservar cópias locais, reverter apenas os acréscimos e ajustes desta rodada nos dois arquivos de código, plano, ADRs e índices. Preservar o material prévio não rastreado e arquivar os dois documentos novos mediante autorização. Sem migração.

## Versionamento
Branch `feat/daily-progress`. Mensagem proposta “Concluir motor de progresso diário e documentar decisões”. Sem commit ou push, ambos dependem de autorização.
