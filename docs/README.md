# Orbit • Fundação do produto
**Fase 03.1.1 · Edição 2 · Documentação para revisão**

Comece pela [visão do produto](PRODUCT.md), confira os [requisitos verificáveis](REQUIREMENTS.md) e leia as [regras de negócio](BUSINESS_RULES.md). A seção de aplicação nos casos de borda identifica as questões que ainda admitem escolhas diferentes.

## Revisão aprovada

As regras A–F constam em BUSINESS_RULES.md. O SiteTarefas está inativo e vazio. O Orbit começa sem migração. Consulte o [roteiro de aceitação](ACCEPTANCE.md) para os achados da revisão. Em 20/12/2026 o orquestrador aprovou o modo híbrido e as ADRs 002–005, 009 e 011. A implementação de cada decisão é uma etapa separada.

## Guia de leitura

| Pergunta | Documento |
|---|---|
| Como uma conclusão chega ao painel? | [Arquitetura e sequência](architecture/overview.md) |
| O que fica registrado? | [Modelo relacional](architecture/database.md) |
| O que acontece quando o computador fica desligado? | [Recorrências](architecture/recurrence-engine.md) |
| Por que o dia recebeu esta cor? | [Estatísticas e exemplos](architecture/statistics-engine.md) |
| Como o ArchRice recebe os dados? | [Contrato Quickshell](architecture/quickshell-integration.md) |
| Qual é a próxima entrega? | [Roadmap e instrução para a Lume local](ROADMAP.md) |
| Como planejar recorrências? | [Plano e execução 04.1.2](plans/fase-04-1-2-recorrencias.md) |
| Como recuperar os créditos ao reabrir? | [Proposta SQLite](plans/fase-04-2-persistencia-local.md) |
| Como persistir metas semanais e correções? | [Plano 04.2.2](plans/fase-04-2-2-metas.md) · [API](plans/fase-04-2-2-api.md) · [Painel](plans/fase-04-2-2-painel.md) |

## Registro de decisões

“Aprovada” registra a escolha de produto ou tecnologia. “Proposta” pede avaliação técnica antes da implementação. Cada registro inclui uma alternativa e uma condição para reconsiderá-la.

- [ADR-001 · Dados locais](decisions/ADR-001.md) — Aprovada
- [ADR-002 · SQLite](decisions/ADR-002.md) — Aprovada
- [ADR-003 · Camadas modulares](decisions/ADR-003.md) — Aprovada
- [ADR-004 · Ocorrências e conclusões](decisions/ADR-004.md) — Aprovada
- [ADR-005 · Versões de recorrência](decisions/ADR-005.md) — Aprovada
- [ADR-006 · Integridade do plano](decisions/ADR-006.md) — Aprovada
- [ADR-007 · Intensidade proporcional](decisions/ADR-007.md) — Aprovada
- [ADR-008 · Golden Day](decisions/ADR-008.md) — Aprovada
- [ADR-009 · Resumo para Quickshell](decisions/ADR-009.md) — Aprovada
- [ADR-010 · Identidade independente](decisions/ADR-010.md) — Aprovada
- [ADR-011 · API local com node:http](decisions/ADR-011.md) — Aprovada
- [ADR-015 · Instalação experimental por usuário](decisions/ADR-015.md) — Aprovada
- [Plano da fase 05](plans/fase-05-instalacao-painel.md) · [Relatórios](reports/README.md)
- [ADR-016 · Painel conectado e preferências visuais](decisions/ADR-016.md) — Aprovada
- [Plano da fase 06](plans/fase-06-painel.md) · [Comparação visual](reports/fase-06-2-validacao.md)

- [Plano de versionamento das fases 05 e 06](plans/fase-06-1-versionamento.md) · [Relatório](reports/fase-06-1-versionamento.md)

## Uso local

Consulte o [guia de instalação e testes](../README.md). A instalação pessoal e a avaliação visual usam bancos e origens separados.
