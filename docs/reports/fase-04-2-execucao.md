# Fase 04.2 • Primeira entrega de persistência local

20/12/2026 · Lume · Sem delegações · Primeiro fluxo concluído em bases fictícias

## Objetivo e escopo aprovado
A opção B aprovou a [preparação](fase-04-2-preparacao.md) e o início do [plano SQLite](../plans/fase-04-2-persistencia-local.md). Criar uma rotina diária de uma folha com inclusão explícita no dia inicial, concluir, encerrar o escritor e recuperar a mesma ocorrência em outro processo. Sem integrar painel, API ou QML.

## Alterações e evidências
- [Aplicação](../../src/application/habits.js). firstPlan pede a ocorrência inicial a generateOccurrences com versão 1. nextSequence verifica a transição e describeOccurrence separa caixa atual e crédito histórico. A aplicação recebe a data civil já resolvida e o instante UTC explícito.
- [Esquema](../../src/infrastructure/sqlite/schema.sql). Seis tabelas STRICT. Migração inicial em transação numa base vazia, identificador ORBT e user_version 1. Chaves estrangeiras habilitadas por conexão. Versão desconhecida ou arquivo alheio com tabelas é rejeitado. Nenhuma migração de base pessoal.
- [Repositório](../../src/infrastructure/sqlite/repository.js). openStore oferece createHabit, complete, reopen, read, dayTotals e close. O chamador escolhe o arquivo. Testes usam memória ou diretórios exclusivos orbit-042-* no temporário do sistema.
- [Integração](../../tests/integration/persistence.test.js). Dez cenários locais. Os exemplos do pacote foram lidos e adaptados, sem executar ou importar o esquema experimental.

## Decisões e aprendizado
Os três testes da nuvem inspiraram reinício, reenvio e rollback. A vaga única do protótipo simplifica uma lista descartável, mas impediria reconcluir. Aqui cada ocorrência aceita eventos numerados. Concluir, reabrir e reconcluir gera três eventos, duas atividades e um único crédito quando realizado no dia planejado. A data de registro UTC não determina o mês do crédito.

BEGIN IMMEDIATE serializa a decisão de escrita. A operação recebe uma revisão e guarda comando normalizado e resposta. Repetir a chave consulta essa resposta antes de avaliar o estado atual. Uma chave nova exige pendência. Falha na inserção do evento desfaz também a operação. Isso custa espera entre escritores. O limite de dois segundos evita espera indefinida. Reavaliar o uso síncrono antes de conectar um servidor com carga concorrente.

dayTotals separa atividades no dia efetivo de créditos por obrigação do dia. Na ausência de consolidação, uma atividade observada não comprova o restante do plano. A inclusão inicial é conhecida quando não há rotinas anteriores. Em outro dia com regras anteriores a consolidar, a cobertura fica desconhecida. A aplicação futura ainda precisa fornecer isFuture ao motor diário.

## Validação e revisão
| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| Base Node 26.15.1 | 53 testes | 53 passaram antes da entrega |
| Reinício entre processos | Mesmo ID, título, versão e crédito | RED null. GREEN com crédito de 29/02/2028 e registro UTC de 01/03 às 01h30 |
| Reenvio e conflito | Resposta estável | RED violação de unicidade. GREEN consultando a operação dentro da transação |
| Falha injetada em SQLite | Operação e evento revertidos | Passou de início. Gatilho abortou antes de inserir o evento e após localizar a operação. Mesma chave reutilizada com sucesso |
| Reabertura | Um crédito por ocorrência | RED conflito de sequência fixa. GREEN com sequência por evento e validação da pendência |
| B2 e cobertura | Distinguir atraso de registro tardio | RED objeto vazio. GREEN com duas obrigações e um crédito em dezembro, uma atividade em janeiro sem inventar cobertura |
| Validação e migração | Rejeitar entrada inválida e esquema alheio | RED erro de banco para título vazio e inicialização indevida em arquivo de teste alheio. GREEN após validação prévia e marca de aplicação |
| Inclusão isolada e concorrência | Evitar falsos dias completos e duplicação | RED cobertura conhecida indevida e bloqueio de banco. GREEN com cobertura conservadora e espera limitada. Dois processos com mesma chave obtiveram sequência 1. Com chaves distintas houve um sucesso e uma rejeição |
| node --test --test-isolation=none tests/integration/persistence.test.js | 10 cenários | 10 passaram. Cinco repetições adicionais sem falha antes da revisão final |
| npm test e node --test --test-isolation=none | Preservar 53 e somar 10 | 4 arquivos e 63/63 passaram após a refatoração |

Infraestrutura separada dos RED. O teste exploratório com spawnSync retornou EPERM na sandbox. execFile assíncrono funcionou. Uma leitura de stdout chegou vazia. Cada escritor concorrente passou a verificar diretamente o objeto retornado, com saída de erro propagada ao teste pai. Execuções concorrentes reais não cobrem todas as intercalações possíveis. O rollback foi induzido por gatilho em banco fictício, sem simular perda física de energia.

## Pendências e reversão
Faltam consolidação de intervalos offline, gestão de vigências posteriores, metas e bônus persistidos, correções, lotes de folhas, backup e restauração isolada. A primeira versão grava apenas obrigações diárias planejadas. Não usar como base de produção. A suíte não valida desempenho, restauração ou integração com o painel.

Manter cópias do trabalho local. Para reverter mediante autorização, isolar os quatro arquivos novos da implementação e o relatório e retirar apenas sua entrada no índice. Não tocar nos motores, nas bases temporárias nem reescrever o histórico publicado.

## Versionamento
Git confirmou os três commits em feat/daily-progress. Governança 38f6a70, prévia 9bf41ba e documentação 90afb80. Após o avanço direto, HEAD e a referência remota coincidiram em 90afb802f369087222ac3ddf929063a19ee9cd01. A branch local feat/sqlite-persistence foi criada dessa revisão. Entrega SQLite sem stage, commit ou push. Mensagem futura sugerida “Persistir a primeira ocorrência diária e suas conclusões”.
