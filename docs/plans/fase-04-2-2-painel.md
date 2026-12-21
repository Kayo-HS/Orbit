# Fase 04.2.2 • Plano de integração do painel

21/12/2026 · Iris · Proposta para o [contrato de Nexus](fase-04-2-2-api.md)

## Da demonstração à leitura confirmada

Hoje [app.js](../../preview/app.js) usa tasks e demoDay. toggleTask altera a coleção e render deriva o progresso. Ao reabrir “Ler”, a caixa volta a ficar vazia, mas o crédito pode permanecer. Contar caixas marcadas perderia esse crédito. A versão conectada consultará a API na mesma origem local. A [prévia](../../preview/Orbit.html) continua independente por file://, sem chamadas de rede.

| Origem na prévia | Fonte proposta em GET /api/days/2028-03-01 | Apresentação |
|---|---|---|
| demoDay e demoYear | day e calendário civil local | Manter o rótulo civil ao formatar, evitando converter meia-noite UTC em ontem |
| tasks e createTaskRow | items com occurrenceId, title, isCompleted e creditDay | Identidade opaca, título via textContent, caixa ligada a isCompleted. Se aberta com crédito, informar “Crédito mantido” |
| calculateTaskTotals e renderDailyProgress | totals.planned, completed, bonus e activity | Separar créditos, bônus e atividades. Uma reconclusão pode aumentar somente atividades |
| percentage, isGolden e progressMessage | progress e status | Exibir a fração como percentual apenas quando disponível. Reservar dourado para golden |
| dayColor e describeDay | status do dia consultado | Usar texto junto à cor e nome acessível em cada botão |
| generateDemoYear e calculateYearStatistics | Sem consulta anual no contrato | Adiar o mapa conectado e o resumo até existir consulta por período com cobertura. Evitar centenas de consultas e mistura com amostras |

No exemplo de Nexus, a revisão 1 de g1 mostra “Ler” pendente, 0/1 e 0%. Após concluir e reabrir no mesmo dia, esperar 1/1, uma atividade e caixa aberta com crédito em 01/03. O GET ainda precisa expor tipo de item para identificar extras, dados de horário para mostrar lembretes e histórico válido para oferecer correção por targetSequence. Omitir controles dependentes até haver contrato. Não inferir esses campos pelo título ou ID.

## Interações propostas

1. Ao abrir ou recuperar foco, buscar o dia selecionado. Indicar “Carregando” em região de estado e aria-busy no painel. Validar formato, geração, revisão e dia antes de apresentar dados. Descartar respostas de seleções antigas. Na mesma geração rejeitar revisões inferiores à última confirmada. Ao detectar troca de geração, invalidar requisições anteriores e recarregar antes de aceitar ações.
2. Criar pelo POST /api/habits. Pela [ADR-012](../decisions/ADR-012.md), se hoje é 01/03/2028 e start é 28/02, oferecer “Começar hoje” como padrão. Exibir separadamente “Recalcular de 28/02 a 01/03, incluindo 29/02” e avisar sobre mudança dos percentuais anteriores. Somente após confirmação explícita enviar retroactive e confirmed verdadeiros. Cancelar sem enviar.
3. Em toggleTask, pedir POST /api/complete ou /api/reopen com occurrenceId, key inédita, day efetivo e instant UTC. Enquanto aguarda, preservar a caixa confirmada e bloquear repetição naquela linha. Depois do sucesso, buscar o dia novamente. Se apenas a leitura falhar, anunciar “Salvo. Atualização pendente” e repetir o GET. O custo é uma consulta adicional. Atualização otimista reduziria a espera, mas exigiria desfazer alterações concorrentes. Reavaliar com medições de latência.
4. Criar meta por POST /api/goals. Em slots, date nula indica vaga livre fora do total diário. Enviar POST /api/perform com id da meta e action.kind igual a select. Uma quarta com quatro créditos em quatro compromissos passa a 5/5 ao realizar uma vaga livre, sem bônus. A API precisa oferecer leitura das metas, datas e posições após recarregar, inclusive para identificar os IDs das opções.
5. Para 409 choice, abrir diálogo acessível com opções devolvidas. Selecionar reserved ou advance com o ID exato, ou extra sem ID quando permitida. Explicar que antecipar move a reserva de sexta e a extra conserva sexta. Não decidir automaticamente. Enviar a escolha com nova chave e revalidar eventual conflito. Escape ou “Cancelar” fecha sem escrita e devolve foco ao acionador.

## Estados e falhas

- unknown indica “Cobertura desconhecida”. Mostrar apenas atividade observada se disponível, sem percentual ou zeros inventados. future recebe previsão neutra. rest e active_rest ficam sem percentual. Diferenciar descanso ativo de golden por texto.
- Resposta perdida ou 503 permite repetir exatamente o mesmo corpo e chave, inclusive today e instant originais. Em 409 key_conflict ou state_conflict, suspender reenvio, atualizar o dia e solicitar revisão. Em 422 manter os campos e focar o erro associado.
- Em falha de rede ou JSON inválido, indicar indisponibilidade em texto e oferecer “Tentar novamente”. Identificar dados antigos do mesmo dia como desatualizados e bloquear escritas até recuperar o estado. Sem substituir pelos dados fictícios.

## Aceite futuro e reversão

Usar [UI1 e UI2](../ACCEPTANCE.md) com respostas fora de ordem, reabertura e correção do único bônus. Conferir que a revisão 11 dourada não substitui a 12 complete. Simular perda de resposta, troca de geração, conflito na última vaga e cancelamento retroativo. Testar foco, teclado e leitura dos estados em 360 e 1280 px. Desativar o painel conectado para voltar à demonstração isolada, preservando o banco. Nenhuma alteração visual ou execução HTTP nesta fase.
