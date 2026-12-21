# Fase 04.2 • Planejamento da persistência local

20/12/2026 · Lume · Sem delegação · Planejamento concluído

## Objetivo e escopo aprovado
Planejar a recuperação de um hábito e seu crédito após fechar o Orbit. Sem programação ou instalação.

## Alterações e evidências
Criei o [plano](../plans/fase-04-2-persistencia-local.md) e atualizei os índices. Os motores atuais recebem dados em memória. A [ADR-002](../decisions/ADR-002.md) aprova SQLite. O esquema específico permanece proposto.

## Decisões e aprendizado
Separar ocorrência, evento e operação permite reabrir sem apagar conclusões e repetir uma solicitação sem duplicá-la. São mais relações do que um campo booleano. Este bastaria para uma lista sem histórico. O plano concentra o primeiro fluxo e adia infraestrutura sem consumidor.

## Validação e revisão
| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| Revisão documental | Compatibilidade com regras e decisões | Modelo confrontado com ADRs 002, 004, 005 e 006, cobertura e exemplos de aceitação |
| Reinício, concorrência, recuperação e backup | Critérios verificáveis | Cenários propostos, nenhum banco criado ou testado |

O diagrama é conceitual. Não valida SQL nem desempenho. Usar apenas exemplos fictícios e manter dados privados fora do repositório.

## Pendências e reversão
Aguardar aprovação do recorte e escolha da biblioteca. Reverter apenas referências novas e arquivar plano e relatório mediante autorização. Nenhuma migração.

## Versionamento
feat/daily-progress. Sem stage, commit ou envio. Mensagem possível “Planejar persistência local de hábitos”.
