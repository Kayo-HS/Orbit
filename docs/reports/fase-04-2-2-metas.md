# Fase 04.2.2 • Integração da persistência e metas semanais

21/12/2026 · Lume · Vault, Atlas, Argus, Nexus e Iris · Execução local

## Objetivo e escopo aprovado

Conferir a publicação da [04.2.1](fase-04-2-1-cobertura.md), integrar somente a revisão validada em main e executar o [plano de metas](../plans/fase-04-2-2-metas.md) em branch isolada. Autorização de publicação restrita à entrega anterior. Somente dados fictícios para os testes.

## Alterações e evidências

- Lume verificou Git e a suíte, coordenou os ciclos e manteve o plano, os índices e este relatório. Os cinco perfis em .codex/agents receberam ajustes de escopo para aplicação, planos ou validação com aprovação pontual. A sessão principal e .codex/config.toml continuam em leitura com aprovação sob demanda. Sem mudança de rede, controles globais ou sandbox. A escrita foi verificada em arquivos reais. Não foi preciso reiniciar a sessão e não há confirmação de recarga dinâmica dos perfis.
- Argus escreveu [migração](../../tests/integration/weeklyMigration.test.js) e [metas](../../tests/integration/weeklyGoals.test.js). O esquema v1 congelado no teste coincide com o SQL da revisão de origem.
- Vault implementou o [esquema v2](../../src/infrastructure/sqlite/schema.sql) e o [repositório](../../src/infrastructure/sqlite/repository.js). Na migração, renomeia as tabelas de ocorrências e eventos dentro da transação, recria as estruturas, copia IDs e valida integridade. As operações originais permanecem na mesma tabela.
- Nexus redigiu o [plano da API](../plans/fase-04-2-2-api.md) e Iris o [plano do painel](../plans/fase-04-2-2-painel.md). O limite de quatro especialistas simultâneos levou Iris a iniciar após a primeira versão de Nexus, ainda durante a implementação. Na revisão cruzada, Nexus acrescentou o campo de erro de validação que Iris precisava para posicionar o foco.
- Atlas escreveu [weekly.js](../../src/application/weekly.js) e [habits.js](../../src/application/habits.js). A regra de meta e a seleção usam o motor existente. A aplicação compartilha o intervalo de um dia entre metas e rotinas e calcula o estado com eventos válidos.

## Decisões e aprendizado

O modelo diário exigia planned_day. Em uma meta semanal isso faria a vaga livre contar antes da realização. A nova posição tem semana e número fixos, com data opcional. O motor decide entre reserva, atribuição livre, antecipação e escolha. O SQLite confirma sob BEGIN IMMEDIATE. Duas leituras sem essa proteção poderiam escolher a mesma vaga. O custo é a espera entre escritores. Reavaliar com carga concorrente medida.

Para corrigir a extra de B1, a operação aponta para a sequência da conclusão na própria ocorrência. Uma chave estrangeira composta evita alvo de outra ocorrência e a unicidade impede dupla invalidação. Manter só uma caixa marcada simplificaria a leitura, mas perderia a explicação das cinco atividades para quatro créditos. A leitura individual e a agregação SQL precisam concordar sobre eventos válidos. Os testes comparam as duas.

O motor de progresso continua responsável pelo dourado. A consulta devolve contagens e dispensa armazenar cores. Compartilhar insertHabit remove duas gravações equivalentes de hábito e versão. A persistência das semanas reservadas evita gravar a mesma semana para cada posição. Sem repositório genérico ou servidor adicional.

## Validação e revisão

| Verificação | Esperado | Observado |
|---|---|---|
| Git e revisão limpa | Conferir revisão e relação entre branches | fetch e ls-remote coincidiram com os dois topos. Base comum igual à ponta SQLite. Mesma árvore de conteúdo. Nove caminhos na entrega original, sem configuração, banco ou pacote baixado |
| node --test e npm test | Manter os 73 testes nas duas revisões | 73/73 em cada comando tanto em 6293ff4 como em 07209a6, incluindo reconexão e concorrência |
| Migração | RED, transação e nova abertura | Três falhas iniciais e uma proteção já existente. GREEN 4/4, suíte 77/77. Colisão em events_v1 após a primeira renomeação, reversão e nova migração. user_version 2, foreign_key_check vazio e integrity_check ok |
| Metas e correções | Falhar antes da implementação | Argus observou oito falhas pela ausência de createGoal e uma pela ausência de correct. Na repetição de Lume sem permissão temporária, três casos falharam por EROFS, excluídos como evidência funcional |
| Vagas e escolha | Usar três posições e preservar identidade | Quarta passou de 4/4 para 5/5 sem bônus. Reconclusão somou atividade. Cota parcial de duas voltou a três. Cancelamento não avançou revisão. Antecipação conservou a chave. Extra manteve sexta e gerou active_rest em dia sem plano |
| Regressão extra | Reabrir sexta não permite transferir crédito para quarta | RED isolado observado por Lume, Argus e Vault. A primeira solução verificava apenas se a caixa estava marcada. Vault passou a impedir deslocamento de posição com histórico. GREEN 16/16 nos dois arquivos novos |
| B1, M6 a M8 e B2 | Preservar revisão e dourado após falha | Gatilho AFTER INSERT abortou a correção. Após reconexão, quatro créditos em quatro, seis atividades e um bônus. Repetir com sucesso resultou em complete com cinco atividades e zero bônus. Reenvio sem duplicação. B2 preservado |
| Disputa da última vaga | Um evento confirmado | Dois processos com mesma chave recuperaram a mesma resposta. Com chaves distintas um recebeu a escolha. Conteúdo divergente gerou conflito. Três repetições adicionais dos dois casos e da falha M6 passaram |
| Suíte final | Preservar os 73 e incluir 16 | node --test e npm test passaram com 89/89 em cada execução |

Na revisão dos arquivos locais, conferir também os arquivos novos sem stage, exemplos JSON, links, perfis TOML, espaços, nomes de arquivos, possíveis credenciais e ausência de bancos. Não houve divergência de produto entre os especialistas. O caso de reabertura mostrou que pendência e ausência de histórico são condições diferentes.

## Pendências e reversão

A migração copia duas tabelas e exige espaço e tempo proporcionais ao histórico. Apenas bases fictícias foram exercitadas. Gatilhos simulam falha controlada, sem provar recuperação de falha de energia. As disputas não esgotam todas as ordens de execução. Antes de dados reais, validar cópia e restauração isolada. Preservar v1 antes da conversão. Para desfazer o código, guardar o trabalho local e retomar a base validada em área separada com SQLite compatível. Não rebaixar user_version manualmente.

Os planos são propostas. Definir leitura consistente de itens, revisão e geração, recuperação de metas após recarga, tipo do item, horários e histórico corrigível antes de conectar o painel. Falta a consulta anual. Sem testes HTTP ou visuais, alteração na prévia, QML ou servidor. Se uma sessão herdar apenas leitura e impedir gravações, o comando local codex resume --sandbox workspace-write permite selecionar a sessão sob a política de aprovação vigente, quando permitido pelo ambiente.

## Versionamento

- feat/sqlite-persistence local e remota em 6293ff4dd03978fec14034c1baf733c9ca340110.
- main local passou de e43222b744b0eb0ddb482e7f78ecd9e70a51fb48 para 07209a6d1dc713e7d7a0a20181706dbea39ab518 por avanço direto. main remota já estava nesse último hash pelo PR #2 e foi reconferida. Sem novo merge ou push.
- feat/weekly-goals local criada em 6293ff4. Trabalho da 04.2.2 sem stage, commit ou publicação.
