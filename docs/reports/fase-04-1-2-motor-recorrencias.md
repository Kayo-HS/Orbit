# Fase 04.1.2 • Motor de recorrências

20/12/2026 · Lume, implementação e testes · Argus, Atlas, Vault, Nexus e Iris em leitura · Concluída em memória

## Objetivo e escopo aprovado
Executar o [plano atualizado](../plans/fase-04-1-2-recorrencias.md) por TDD. Gerar previsões civis e sinalizar escolhas sem registrar realizações. Preservar os 25 testes anteriores e o [planejamento](fase-04-1-2-planejamento.md). Sem alterações no progresso diário, dependências, infraestrutura ou interface.

## Alterações e evidências
Criei o [motor](../../src/domain/recurrence.js) e os [testes](../../tests/domain/recurrence.test.js). Atualizei o [contrato](../architecture/recurrence-engine.md), o plano e os índices de documentação e relatórios. Entram regra e intervalo. Saem ocorrências por folha ou vagas por semana. Uma escolha devolve uma proposta sem alterar a entrada.

Argus forneceu o teste inicial e expectativas por ciclo, revisou os resultados em leitura e identificou a fronteira de 9999, pausas e capacidade. Atlas propôs o avanço civil após o primeiro RED e revisou antecipação, limites e laços. Ambos tinham perfil somente leitura. Lume escreveu todos os arquivos e executou os comandos. Vault recomendou congelar versão da cota e distinguir reprocessamento de transação. Nexus separou previsão e escolha. Iris propôs preferências visíveis, próxima cobrança e diálogo por teclado. Sem telas ou novas delegações.

## Decisões e aprendizado
A aprovação substitui a sugestão inicial de cota integral. A parcial é adiada salvo opção imediata. Uma reserva antecipada mantém a chave. Escolher automaticamente a próxima reserva seria mais curto, mas mudaria o plano sem consentimento. O auxiliar só aceita antecipação diante do conflito. A aplicação precisa reapresentar vagas atribuídas para o limite diário funcionar.

Comparar datas civis evita deslocamentos locais. Percorrer cada dia e buscar vigências custa mais que saltar entre ocorrências. Medir intervalos longos antes de otimizar. A geração materializa todas as vagas solicitadas em memória e pressupõe cotas e períodos de tamanho operacional.

## Validação e revisão
| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| Base npm test e node --test --test-isolation=none | Preservar fundação e motor diário | 2 arquivos, 25 testes verdes |
| 1 · diária | 28, 29 e 01 | RED lista vazia, GREEN 1 com avanço UTC |
| 2 · única e semanal | Apenas dias elegíveis | RED dias excedentes, GREEN 3 após seleção em matches |
| 3 · mensal e intervalo | Fevereiro conforme preferência, março 31 e janeiro 02 | RED listas vazias, GREEN 5 com âncora original |
| 4 · validação | Vazio aceito, erros rejeitados | Vazio verde. RED faltou RangeError, GREEN 7 com validação civil e de passo |
| 5 · metas | Primeira parcial e versão semanal | RED tipo rejeitado, GREEN 9 com chaves por posição |
| 6 · reservas e escolhas | Datas, conflito, avanço e extra | RED datas null. Teste de 9999 travou e exigiu encerramento forçado após TERM. Comparação numérica antes de formatar corrigiu o laço. GREEN 11, RED escolha vazia, GREEN 13, simulação verde 14 |
| 7 · histórico | H1, R2, R5, pausas e versões | RED 1/1/1 em vez de 1/1/3, pausa e ajuste ausentes. GREEN 17. RED fuso ausente e versão inválida aceita. GREEN 20, horário de verão já passava |
| Revisão | Impedir conflitos e preservar vigências | Três falhas em pausa versionada, antecipação e capacidade. M3 verde. Correções até 24. R3 verde, troca de identidade aceita indevidamente, correção e refatoração de validateVersion até 26. Dois RED em redução posterior e capacidade integral. GREEN 28 |
| node --test tests/domain/recurrence.test.js | Foco | 1 arquivo aprovado |
| TZ=America/New_York node --test --test-isolation=none tests/domain/recurrence.test.js | Mesmo calendário civil | 28/28 passaram |
| npm test e node --test --test-isolation=none | Sem regressão | 3 arquivos e 53/53 testes passaram |

A simulação em memória deduplicou eventos por identidade e chamou o motor diário. Quarta passou de 4/4 a 5/5 e seis atividades após reconclusão. Sábado extra preservou 3/3. A seleção antiga de R3 foi simulada por ID. A viagem comparou o mesmo instante em São Paulo e Lisboa com fronteira fornecida. Créditos históricos foram representados por um conjunto de IDs. Não foram testados armazenamento, auditoria, reinício real, concorrência ou agregador de produção.

## Pendências e reversão
Datas puladas ou repetidas exigem decisão entre calendário de origem e reconciliação no destino. A aplicação protegerá a consolidação e resolverá mudanças do início semanal. Não há leitura de relógio atual, rede ou disco no motor por inspeção. Dados de teste fictícios. Revisar limites de volume antes de expor entradas externas.

Para desfazer, preservar cópias e retirar apenas as seções desta execução do plano, contrato e índices, restaurando o rótulo anterior no guia. Arquivar motor, teste e relatório novos mediante autorização. Preservar a prévia, perfis, planejamento e seu relatório. Não há migração.

## Versionamento
Branch `feat/daily-progress`, base `938f3ae`. Mensagem sugerida “Implementar recorrências civis e escolhas de reservas”. Sem stage, commit ou push. Aguardar autorização.
