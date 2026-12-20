# Fase 04.1.2 • Plano de recorrências

20/12/2026 · Lume · Proposto para aprovação

## Problema, objetivo e limites

[calculateDailyProgress](../../src/domain/dailyProgress.js) recebe totais prontos. Como descobrir quais folhas estavam previstas na segunda se o Orbit só abriu na terça? A [ADR-005](../decisions/ADR-005.md) exige recuperar a regra e a árvore vigentes naquele dia. A proposta cobre previsão determinística em memória segundo [RF02 e RN05](../REQUIREMENTS.md) e a [etapa 04.1](../ROADMAP.md). Permanecem fora agregação real, persistência, servidor, painel e QML.

## Escolha técnica

Proponho expandir versões de regras e folhas, pausas, exceções, reservas e políticas de calendário em um intervalo civil com início incluído e fim excluído. Receber fuso e início semanal explicitamente. Retornar ocorrências previstas e vagas semanais com identidade estável e ordem determinística. A aplicação protegerá dias consolidados e associará eventos. Um agregador futuro produzirá os seis campos do motor diário. Consultar uma previsão não consolida o dia.

Manter apenas o cálculo diário basta para totais fornecidos, mas deixa a recuperação offline sem fonte. Gerar só hoje reduz trabalho e serviria com outro serviço reconstruindo o passado. Pré-gerar séries finitas reduz o custo de consultas repetidas, mas exige invalidar previsões após edições. Preferir cálculo sob demanda pelo intervalo pedido e reconsiderar cache se medições anuais apontarem lentidão.

### Regras já aprovadas

- [Regras R01, R04 e C–F](../BUSINESS_RULES.md) e [ADR-006](../decisions/ADR-006.md) preservam folhas, plano consolidado e datas históricas. Consolidar antes de editar. Alterações de árvore entram amanhã. Inclusões explícitas de hoje são possíveis.
- Semana configurável com segunda por padrão, primeira cota ajustável, limite diário por hábito e pausa preservando sequência. Mês curto permite pular ou usar o último dia.
- Pela [ADR-004](../decisions/ADR-004.md), uma reconclusão preserva a identidade. Uma vaga livre realizada transforma 4/4 em 5/5. Uma reserva já planejada recebe só crédito ao ser cumprida. Excedente exige classificação explícita de extra.

### Decisões abertas e recomendação

- Validar o contrato acima e chaves propostas em [Recorrências](../architecture/recurrence-engine.md). Para fixas, tarefa, versão e data original. Para metas, tarefa, versão vigente na abertura da cota, início semanal e posição. Congelar essa versão até a próxima semana evita cota dupla ao editar. Uma versão imediata exigiria reconciliar reservas. Decidir como resolver conflitos explícitos sem descarte silencioso.
- Sugerir pular o mês curto por padrão para manter o dia exato. Último dia serve melhor a compromissos mensais obrigatórios. Março volta ao dia 31 nos dois casos.
- Sugerir cota integral inicial quando viável, com aviso e ajuste explícito quando faltar capacidade. Começar na primeira semana completa reduz pressão, mas deixa a semana inicial sem meta. Confirmar como tratar capacidade insuficiente.
- Propor seleção explícita da vaga acumulada da semana original. Consumo automático simplifica a interação, mas pode usar a vaga errada. Aplicar mudança de fuso prospectivamente e alinhar mudança de semana à próxima fronteira. Confirmar o instante de transição para evitar sobreposição.

## Execução

Primeiro RED proposto, ainda não executado. Preveja as datas de uma folha diária desde 28/02/2028 até 02/03/2028 exclusivo. Em node:test, comparar com assert.deepStrictEqual as datas retornadas com `['2028-02-28', '2028-02-29', '2028-03-01']`. Exigir falha da asserção com a função importável. Falha de importação indica infraestrutura. Se passar, registrar cobertura. Para GREEN, avançar um dia civil por vez até o limite exclusivo. Somar 24 horas pode deslocar a data quando o fuso muda. Refatorar apenas com testes verdes.

Caminhos candidatos para cada ciclo são tests/domain/recurrence.test.js e src/domain/recurrence.js. Conferir antes de criar. Usar os [cenários de aceitação](../ACCEPTANCE.md).

| Etapa | Arquivos e operações | Responsável autorizado | Risco e mitigação |
|---|---|---|---|
| 1 | Teste e motor, diária bissexta e troca de offset | A definir | Conferir limites, calendário e ausência de duplicatas |
| 2 | Mesmos arquivos, única, semanal fixa, diária a cada três dias desde 30/12 até 03/01 exclusivo, mensal | A definir | Esperar 30/12 e 02/01. R4 testa fevereiro de 2027 e 2028 nas duas políticas. Vazio retorna lista vazia, invertido e passo zero devem falhar |
| 3 | Mesmos arquivos, pausas, versões, folhas, intervalos sobrepostos | A definir | A2/R1, H1 e R5. Comparar união por chave com intervalo inteiro. Esperar 1, 1 e 3 folhas. Previsão consultada não altera abril |
| 4 | Mesmos arquivos, vagas e reservas com eventos simulados | A definir | M3, R2 e R3. Sexta com domingo pausado permite cota dois e depois três. Vaga antiga deixa três novas. Cancelar uma reserva preserva a outra |
| 5 | Suíte completa e revisão do domínio | A definir | Repetir com entradas congeladas, comparar chaves, ordem e conteúdo. Nenhum acesso a relógio, rede ou banco |

No ciclo 4, reservar segunda e sexta e realizar quarta livre. Reabrir e reconcluir quarta, depois registrar extra no sábado. Recalcular duas vezes. Exigir três vagas idênticas, sem criar outra ao cumprir reserva. Como critério futuro de integração, esperar 3/3, um crédito na quarta e bônus apenas no sábado. A interface poderá apresentar sessões, próxima reserva e vagas livres.

## Validação, documentação e reversão

Após aprovação, rodar node --test tests/domain/recurrence.test.js a cada passo, npm test e node --test --test-isolation=none ao final. Preservar os 25 testes existentes. Registrar ciclos em docs/reports/fase-04-1-2-motor-recorrencias.md e no [índice](../reports/README.md) após conferir disponibilidade. A fase 04.2 deverá testar reinício real e concorrência. Preservar cópias e reverter apenas diferenças próprias mediante autorização. Sem migração.

## Aprovação

Autorizados apenas planejamento e [relatório](../reports/fase-04-1-2-planejamento.md) locais. Contrato, decisões abertas, execução e versionamento aguardam aprovação.

## Execução aprovada em 20/12/2026

A ordem do orquestrador autorizou o motor e os testes em memória. Esta seção atualiza as propostas acima e preserva o planejamento original. A primeira semana parcial **começa sem cobrança por padrão**, substituindo a sugestão de cota integral imediata. A tarefa pode optar pela cobrança imediata. Começar no primeiro dia configurado já produz semana completa. Em mês curto, pular é o padrão e usar o último dia é opcional. A âncora permanece. Integridade das identidades independe dessas preferências.

Sem vaga livre e com reservas futuras, exigir escolha antes de mover uma reserva específica. Extra, espera e cancelamento do diálogo mantêm reservas. O novo fuso só afeta datas a partir da fronteira civil explicitamente fornecida pela aplicação, posterior ao último dia consolidado. Uma viagem que repete ou pula uma data continua pendente de decisão. Comparar manter a sequência de origem com reconciliar no destino antes de informar a vigência.

Consulte o [contrato implementado](../architecture/recurrence-engine.md) e o [relatório de execução](../reports/fase-04-1-2-motor-recorrencias.md). Versionamento permanece pendente.

### Encerramento 04.1.3

A pendência sobre datas repetidas e puladas foi resolvida pela [política temporal](../decisions/ADR-005.md). A [revisão](../reports/fase-04-1-3-encerramento.md) distingue as garantias em memória das futuras responsabilidades da aplicação.
