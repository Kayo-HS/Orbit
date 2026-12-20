# Orbit • Fundação do produto
**Fase 03.1.1 · Edição 2 · Documentação para revisão**

Comece pela [visão do produto](PRODUCT.md), confira os [requisitos verificáveis](REQUIREMENTS.md) e leia as [regras de negócio](BUSINESS_RULES.md). A seção de aplicação nos casos de borda identifica as questões que ainda admitem escolhas diferentes.

## Revisão aprovada

As regras A–F constam em BUSINESS_RULES.md. O SiteTarefas está inativo e vazio. O Orbit começa sem migração. Consulte o [roteiro de aceitação](ACCEPTANCE.md) para os achados da revisão. As tecnologias e detalhes de implementação continuam como propostas.

## Guia de leitura

| Pergunta | Documento |
|---|---|
| Como uma conclusão chega ao painel? | [Arquitetura e sequência](architecture/overview.md) |
| O que fica registrado? | [Modelo relacional](architecture/database.md) |
| O que acontece quando o computador fica desligado? | [Recorrências](architecture/recurrence-engine.md) |
| Por que o dia recebeu esta cor? | [Estatísticas e exemplos](architecture/statistics-engine.md) |
| Como o ArchRice recebe os dados? | [Contrato Quickshell](architecture/quickshell-integration.md) |
| Qual é a próxima entrega? | [Roadmap e instrução para a Lume local](ROADMAP.md) |

## Registro de decisões

“Aprovada” registra a escolha de produto. “Proposta” pede avaliação técnica antes da implementação. Cada registro inclui uma alternativa e uma condição para reconsiderá-la.

- [ADR-001 · Dados locais](decisions/ADR-001.md) — Aprovada
- [ADR-002 · SQLite](decisions/ADR-002.md) — Proposta
- [ADR-003 · Camadas modulares](decisions/ADR-003.md) — Proposta
- [ADR-004 · Ocorrências e conclusões](decisions/ADR-004.md) — Proposta
- [ADR-005 · Versões de recorrência](decisions/ADR-005.md) — Proposta
- [ADR-006 · Integridade do plano](decisions/ADR-006.md) — Aprovada
- [ADR-007 · Intensidade proporcional](decisions/ADR-007.md) — Aprovada
- [ADR-008 · Golden Day](decisions/ADR-008.md) — Aprovada
- [ADR-009 · Resumo para Quickshell](decisions/ADR-009.md) — Proposta
- [ADR-010 · Identidade independente](decisions/ADR-010.md) — Aprovada

## Uso local

O ZIP contém apenas docs/. Extraia em uma pasta temporária e compare com qualquer documentação existente antes de copiar para a raiz do projeto. Preserve relatórios anteriores e o AGENTS.md local. Os exemplos são fictícios. Nenhuma implementação, migração ou publicação acompanha esta edição.
