# Fase 04.1.3 • Encerramento das recorrências

20/12/2026 · Lume · Sem delegações · Revisão concluída antes do envio

## Objetivo e escopo aprovado
Revisar e preparar a publicação do [motor](../../src/domain/recurrence.js), [testes](../../tests/domain/recurrence.test.js) e documentação da 04.1.2. Manter prévia, perfis e SQLite fora do commit.

## Alterações e evidências
Atualizei a [ADR-005](../decisions/ADR-005.md), o [contrato](../architecture/recurrence-engine.md), o [plano](../plans/fase-04-1-2-recorrencias.md) e o índice. A aplicação futura consultará a data local na abertura, no foco e antes da ação. Recuperará o período pendente por vigência, reutilizando obrigações em datas repetidas e processando datas puladas sem justificar faltas. Preservará dias consolidados, data civil de realização, instante UTC e compromisso original.

## Decisões e aprendizado
Em recurrence.js, generateOccurrences recebe datas explícitas. As chaves incluem versão. R5 simula uma versão na fronteira e verifica domingo, sem provar deduplicação persistida. Trocar versão apenas por viagem poderia recriar obrigações. A aplicação deverá manter a versão e recuperar a identidade consolidada. O domínio não detecta viagens nem impõe trocas, portanto a publicação em memória é compatível.

Em effective, percorrer mudanças por dia custa tempo proporcional às vigências. Adiar cache até medir consultas anuais evita invalidar previsões antigas incorretamente. Em weeklySlots, retirar a chave da semana simplificaria a geração, mas duplicaria cotas em recortes. Em chooseSlot, automatizar a antecipação eliminaria uma escolha ao custo de deslocar reservas sem consentimento. Manter preferências por tarefa. Adiar relógio contínuo, histórico de fusos e detecção de viagem até existir consumidor.

## Validação e revisão
| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| npm test | Três arquivos | 3 passaram |
| node --test --test-isolation=none | 25 anteriores e 28 novos | 53 passaram |
| node --test --test-isolation=none tests/domain/recurrence.test.js | Mês curto, cota, antecipação, históricos e recortes | 28 passaram |
| Git inicial | Base comum e índice livre | HEAD e referência remota em 938f3ae, sem alterações preparadas |

Agregação, créditos históricos e viagem são simulações. Sem banco ou reinício real. Nenhuma alteração no código durante a revisão.

## Pendências e reversão
Confirmar preparação e envio pelo Git. Validar recuperação persistente na 04.2. Se publicado, reverter apenas este commit em nova operação autorizada, mantendo arquivos locais alheios.

## Versionamento
Branch feat/daily-progress. Commit autorizado “feat(domain): generate recurring habit occurrences”. Resultado a verificar após execução.
