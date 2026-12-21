# Fase 04.2.2 • Plano da API local

21/12/2026 · Nexus · Proposta de integração, sem servidor nesta fase

## Fronteiras

O [repositório](../../src/infrastructure/sqlite/repository.js) expõe read e dayTotals. Falta consultar a lista do dia e sua revisão numa única leitura consistente. Conforme a [ADR-011](../decisions/ADR-011.md), node:http limitará o transporte a interpretar JSON e traduzir resultados. A aplicação resolve o calendário civil, consulta o repositório e passa totais e isFuture a [calculateDailyProgress](../../src/domain/dailyProgress.js). Chamadas diretas bastam nos testes, mas o navegador precisa de transporte. Um framework reduziria a validação repetida se o número de rotas crescer.

Servidor futuro em 127.0.0.1 apenas. Servir painel conectado na mesma origem. Validar Host com porta configurada, recusar Origin divergente ou null e exigir origem exata nas escritas. Sem CORS aberto ou escrita por GET. A prévia file:// continua isolada. Manter banco fora da raiz pública. Propor limite de 16 KiB por JSON e 5 segundos por pedido. Recusar tipo de mídia incorreto, campos extras, texto vazio, datas impossíveis e instante sem UTC. Não enviar SQL, pilhas ou caminhos ao cliente.

## Percurso mínimo proposto

Enviar POST /api/habits com JSON. A aplicação fornece today local na preparação e mantém a data original no reenvio. Pelo [contrato temporal](../decisions/ADR-012.md), preservar start solicitado, iniciar hoje por padrão se anterior e só retroagir com retroactive e confirmed verdadeiros.

```json
{"key":"criar-1","id":"ler","title":"Ler","today":"2028-03-01","start":"2028-03-01"}
```

Após commit, responder 200 com a identidade opaca. A geração distingue bases restauradas e a revisão identifica a escrita confirmada. Ambos exigem integração futura.

```json
{"generation":"g1","revision":1,"result":{"occurrenceId":"[\"ler\",1,\"ler\",\"2028-03-01\"]"}}
```

GET /api/days/2028-03-01 retorna 200. Em cobertura desconhecida, totals contém coverage igual a unknown e atividade se observada, sem inventar zeros. progress é null. Datas futuras usam status future.

```json
{"generation":"g1","revision":1,"day":"2028-03-01","totals":{"coverage":"known","planned":1,"completed":0,"bonus":0,"activity":0},"progress":0,"status":"empty","items":[{"occurrenceId":"[\"ler\",1,\"ler\",\"2028-03-01\"]","title":"Ler","isCompleted":false,"creditDay":null}]}
```

POST /api/complete recebe o pedido abaixo. POST /api/reopen reutiliza a identidade com nova chave e novo instante. Ambos retornam o envelope de confirmação com result contendo occurrenceId e sequence. As sequências 1 e 2 deixam uma pendência com crédito preservado. Consultar o dia após cada escrita. A confirmação independe da atualização da tela e da exportação para Quickshell.

```json
{"key":"feito-1","occurrenceId":"[\"ler\",1,\"ler\",\"2028-03-01\"]","day":"2028-03-01","instant":"2028-03-01T15:00:00Z"}
```

## Metas e correções

| POST | Corpo JSON de exemplo | Resultado em result |
|---|---|---|
| /api/goals | `{"key":"m1","id":"correr","title":"Correr","start":"2028-02-28","quota":3,"dailyLimit":1,"reservations":[{"date":"2028-03-03","position":1}]}` | slots com id, week, position e date anulável. Para semana parcial admitir firstWeek e initialQuota |
| /api/perform | `{"key":"m2","id":"correr","day":"2028-03-01","instant":"2028-03-01T16:00:00Z","action":{"kind":"select"}}` | occurrenceId e sequence ou escolha pendente |
| /api/correct | `{"key":"c1","occurrenceId":"[\"ler\",1,\"ler\",\"2028-03-01\"]","targetSequence":1,"day":"2028-03-01","instant":"2028-03-01T17:00:00Z"}` | occurrenceId e sequence da correção de uma conclusão válida da mesma identidade |

Sem vaga livre, responder 409 com `{"code":"choice","advance":["id-futuro"],"extra":true}`. Múltiplas reservas de hoje usam reserved com IDs. Cancelar localmente sem mutação. Reenviar decisão com nova chave e action de kind advance ou reserved com id, ou extra sem id. Revalidar sob transação, pois outra conexão pode ter escolhido a última vaga.

## Erros e aceite futuro

Para o [painel de Iris](fase-04-2-2-painel.md), uma resposta 422 por campo inválido incluirá `field` com o nome do campo para associar o aviso e direcionar o foco. Exemplo para uma cota zero em POST /api/goals.

```json
{"code":"invalid_quota","field":"quota"}
```

Duas lacunas ficam para a próxima definição do contrato. A leitura do dia ainda precisa informar tipo do item, horário e conclusões válidas com sequência para correção. Também falta uma consulta para recuperar metas e vagas com IDs, datas e posições após recarregar o painel.

- 400 para JSON inválido, 403 para origem recusada, 404 para destino ausente, 413 para excesso, 415 para mídia inválida e 422 para regra inválida. Erros com code estável.
- Dentro da transação, comparar key e pedido normalizado. Mesma chave e conteúdo retornam a resposta salva sem incrementar revisão. Conteúdo diferente gera 409 key_conflict. Transição inválida gera 409 state_conflict. Em 503 por bloqueio ou resposta perdida, repetir o pedido idêntico.
- Testar com bases fictícias a sequência criar, consultar, concluir e reabrir, a disputa em duas conexões, falha antes do commit, origem externa, corpo excessivo e resposta antiga após correção. Na mesma geração descartar revisões menores. Ao trocar geração recarregar o estado. Desativar o adaptador para reverter sem apagar dados.
