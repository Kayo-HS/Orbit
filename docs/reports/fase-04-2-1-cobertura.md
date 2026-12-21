# Fase 04.2.1 • Cobertura histórica

21/12/2026 · Lume · Vault, Argus e Atlas · Validação local concluída

## Objetivo e escopo aprovado

Integrar a [primeira entrega](fase-04-2-execucao.md) do [plano SQLite](../plans/fase-04-2-persistencia-local.md) e corrigir cobertura diária conforme a [ADR-012](../decisions/ADR-012.md). Sem interface ou migração de dados pessoais.

## Alterações e evidências

- [Aplicação](../../src/application/habits.js) separa data solicitada e vigência. firstPlan e a recomposição usam dailyOccurrence com o [motor real](../../src/domain/recurrence.js).
- [Repositório](../../src/infrastructure/sqlite/repository.js) reconhece reenvios equivalentes, recompõe o intervalo inclusivo e invalida dias posteriores incompletos. Esquema v1 preservado.
- [Testes existentes](../../tests/integration/persistence.test.js) receberam apenas datas civis nos pedidos. [Cobertura](../../tests/integration/coverage.test.js) adiciona seis cenários da nuvem e quatro locais.

## Decisões e aprendizado

Antes uma inclusão inicial podia deixar um dia posterior conhecido sem a nova obrigação. Agora o padrão preserva o passado. Com confirmação, cada dia recebe todas as obrigações vigentes. Cobertura mede se conhecemos o plano inteiro. Crédito mede o que foi cumprido.

Argus conferiu o patch de testes e a ordem das inclusões. Atlas verificou o fim exclusivo e alertou sobre regras enriquecidas. Vault conferiu a transação e recomendou reconhecer o formato anterior. Sem divergência sobre D. Os especialistas tinham acesso de leitura. Lume aplicou ambos os patches após git apply --check e integrou os ajustes.

## Validação e revisão

| Verificação | Esperado | Observado |
|---|---|---|
| Node 26.15.1, node --test | Preservar referência | 63/63 antes das alterações |
| RED e GREEN | Expor defeitos e corrigir | 63 passaram e os seis novos falharam. Após correção, 69/69 |
| Segundo RED | Verificar limites e compatibilidade | Reconexão e data passaram. Formato antigo e regra ampliada falharam. O corte da saída por head causou EPIPE após a contagem |
| Refatoração e suíte completa | Um gerador de identidade | 73/73. Primeiro ID e demais dias iguais aos do intervalo real após reconexão. Crédito anterior preservado |
| Interrupção e reenvio | Reverter tudo e liberar a chave | Gatilho SQLite interrompeu 29/02. Nova tentativa passou. Alterar today gerou conflito |
| Medição exploratória | Avaliar intervalo longo | Uma regra de 01/01/2018 a 01/01/2028 em SQLite na memória levou 35,373 ms em uma execução |

A nuvem usou um simulador. Localmente o motor e SQLite foram reais, com dados fictícios. Nenhum banco prévio encontrado no projeto. O teste legado reproduziu o JSON anterior. Não houve teste com base pessoal ou perda física de energia.

## Pendências e reversão

O custo cresce com dias vezes regras e a transação retém a escrita. Lotes reduziriam a espera, mas exigiriam retomada segura. Reavaliar com medições em disco e concorrência. O dia 31/12/9999 não tem sucessor representável pelo contrato atual. Faltam painel, captura do relógio local e recuperação offline geral.

Cópia privada anterior à edição fora do repositório. Para desfazer após publicação, mediante autorização, usar um commit inverso na branch e recuperar o trabalho local da cópia em área isolada. Preservar as bases e validar compatibilidade antes de reutilizá-las.

## Versionamento

Base 90afb80 em feat/sqlite-persistence. Primeiro commit e envio autorizados após validação. Mensagem proposta “feat(sqlite): persist daily habits and reconcile historical coverage”. Conferir o hash remoto após o envio.
