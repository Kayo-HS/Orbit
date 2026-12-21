# Fase 04.2.2 • Metas semanais e correções

21/12/2026 · Lume · Execução local aprovada em feat/weekly-goals

## Problema e fluxo

Em [v1](../reports/fase-04-2-1-cobertura.md), createHabit grava uma ocorrência diária com data obrigatória. dayTotals conta conclusões sem invalidações. Uma meta de três sessões com segunda e sexta reservadas ainda tem uma posição livre. Inventar quarta antecipadamente aumentaria o denominador antes da escolha.

```mermaid
flowchart LR
    Pedido --> Transação
    Transação --> Chave{Pedido salvo?}
    Chave -->|Igual| Resposta
    Chave -->|Diferente| Conflito
    Chave -->|Novo| Motor[generateOccurrences e chooseSlot]
    Motor --> Vaga[Identidade semanal e atribuição]
    Vaga --> Eventos[Eventos e operação]
    Eventos --> Confirmação --> Resposta
    Eventos --> Totais[Conclusões válidas por dia]
    Totais --> calculateDailyProgress
```

## Responsáveis e ciclos de teste

Argus escreve os cenários em tests/integration/weekly*.test.js. Vault cuida de src/infrastructure/sqlite/ e Atlas de src/application/. Lume confere os resultados com os motores existentes, mantém os perfis locais e registra a [execução](../reports/fase-04-2-2-metas.md). [Nexus](fase-04-2-2-api.md) e [Iris](fase-04-2-2-painel.md) planejam os consumidores. Sem servidor, prévia, QML ou publicação da fase.

| Ordem | Risco e exemplo | Evidência exigida |
|---|---|---|
| 1 | Perder eventos ao permitir data nula | Base v1 fictícia populada, falha intermediária, nova abertura e comparação com criação v2, integridade e referências |
| 2 | Cobrar a quarta antes da escolha ou duplicar a vaga na reconclusão | Quarta passa de 4/4 a 5/5 sem bônus, mesmas chaves no reprocessamento, cotas parcial e seguinte independentes |
| 3 | Gastar reserva sem autorização | Cancelar conserva o estado, antecipar move a mesma posição, extra mantém sexta. Descanso ativo sem percentual |
| 4 | Apagar histórico ou creditar duas vezes | [B1, B2 e M1](../ACCEPTANCE.md), invalidação por alvo, outra conclusão válida permanece |
| 5 | Dois escritores escolherem a última vaga ou falha retirar o dourado | Processos ou conexões independentes, chaves repetidas e diferentes, conflito e falha M6 antes do commit. Reabrir e repetir |

Antes da implementação, executar os testes novos sobre a entrega validada e separar falhas esperadas de erros na preparação. Após cada correção, rever as diferenças e repetir a suíte com node --test e npm test, incluindo os 73 testes anteriores.

## Escolhas, custos e reversão

A chave da vaga depende da semana e posição. A data é uma atribuição mutável. Usar a data na identidade simplificaria consultas de compromissos fixos, mas antecipar sexta criaria outra obrigação. A regra semanal fica no [motor](../architecture/recurrence-engine.md). A [ADR-012](../decisions/ADR-012.md) continua limitada às rotinas diárias.

Invalidar uma conclusão por referência custa uma consulta adicional e permite auditar a correção. Substituir o evento seria mais barato em uma lista descartável sem histórico. A transação de escrita serializa escolhas concorrentes e pode causar espera. Reavaliar se houver muitos escritores. Evitar uma camada genérica de armazenamento enquanto só existe SQLite.

Usar bases temporárias fora do projeto. A transação deve desfazer falhas sem consumir chaves. Preservar as alterações locais em cópia antes de uma reversão autorizada. Retomar a revisão 6293ff4 com uma cópia v1 compatível, sem abrir uma base v2 com código antigo. Não alterar bases pessoais.
