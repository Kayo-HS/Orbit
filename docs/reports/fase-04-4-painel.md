# Fase 04.4 • Painel conectado e controle dos hábitos

22/12/2026 · Lume, Atlas, Vault, Nexus, Iris e Argus · Entrega local com dados fictícios

## Objetivo e escopo aprovado

Implementar o [plano](../plans/fase-04-4-painel.md) sobre o trabalho local 04.2.3 e 04.3 sem publicar. Preservar a prévia, permitir configurar hábitos e preferências e medir somente dias com cobertura conhecida.

## Alterações e evidências

| Responsável | Arquivos e contribuição efetiva |
|---|---|
| Iris | panel/index.html, app.js, style.css e tests/panel.test.js. Primeiro navegação e temas, depois cadastro único, cartões, histórico, ordem e diálogos. |
| Atlas | src/application/habits.js, day.js e tests/application44.test.js. Perfil, seis frequências, leitura anual e cálculo oficial. |
| Vault | src/infrastructure/sqlite/repository.js, catalog.js, backup.js, tests/vault44.test.js e tests/integration/weeklyMigration.test.js. Versão 4, perfil, pausas, vigência, leitura, exclusão e restauração. |
| Nexus | src/httpInput.js, src/server.js e tests/nexus44.test.js. Validação, gestão, ano e recursos públicos autorizados. |
| Argus | tests/integration/panel44.test.js. Aceite independente em HTTP e SQLite com dados sintéticos. |
| Lume | panel/calendar.js, calendar.css, tests/calendar44.test.js, integração, Firefox, revisão, plano e decisão. |

O cadastro usa POST /api/habits com rule. A compatibilidade com /api/goals continua disponível para clientes antigos. A gestão usa /api/edit, /api/archive, /api/reactivate e /api/delete. O catálogo do dia inclui históricos de conclusões válidas. Agrupar por ID permite exibir dois homônimos e evita duplicar cartões de sessões.

## Decisões e aprendizado

A [ADR-014](../decisions/ADR-014.md) detalha alternativas e custos. Uma sessão livre entra no total quando realizada. Uma reserva datada entra antes da realização. O primeiro teste de edição para meta revelou que a vaga aparecia no cartão e faltava no mapa. Vault centralizou a persistência de reservas em saveReservations e a mesma prova passou. Arquivar uma pendência preserva o plano de hoje. A exclusão permanente exige outra decisão e recalcula as estatísticas.

O cálculo continua independente da tela e do banco. O mapa recebe progresso do mesmo cálculo do painel e aplica somente a intensidade visual. Uma consulta por ano reduz tráfego. A transação ainda executa consultas internas por dia.

## Validação e revisão

| Verificação | Esperado | Observado |
|---|---|---|
| npm test antes das edições | 113 testes | 113 aprovados, sem falha inicial |
| Ciclos Red, Green e refatoração | demonstrar lacunas antes de corrigir | funções ausentes, HTTP 404 e 422, migração, reservas e cadastro falharam nos respectivos ciclos. A integração intermediária teve 134 de 139 verdes. As falhas foram corrigidas. |
| npm test e node --test finais | sucesso nas duas execuções | 145 aprovados em cada, sem falhas ou pulos |
| v3 populada e cópias isoladas | preservar identidade e crédito | colisão simulada na migração, rollback, nova tentativa e reabertura aprovados. Verificações de integridade passaram. |
| Exclusão sintética de Ahhh | confirmação, revisão, geração e isolamento | homônimo preservado, conteúdo da operação removido, cópia anterior intacta, reenvio idempotente, criação antiga bloqueada. Falha injetada por gatilho desfez a transação. |
| Recorrências | regras persistidas | seis tipos após reabertura, edição com vigência, reserva futura e pausa aprovados |
| Mapa e calendário | diferenciar 1/4 de 1/5, desconhecido, futuro e 29/02 | testes reais de API e testes da apresentação aprovados. Firefox mostrou 365 dias em 2026 e 366 em 2028. |
| Firefox isolado em 360 e 1280 px | sem rolagem lateral da página | larguras iguais às do documento, formulário semanal móvel com largura interna e de conteúdo iguais |
| Histórico e controle real | impedir exclusão acidental | Academia exibiu 2 de 3 e dois registros com hora. Escape retornou à lixeira. Enter não excluiu. Após confirmar exclusão de Ahhh, 3/4 passou a 2/3. Arquivar e reativar Ler funcionou. |
| Preferências | persistir e restaurar sem mudar totais | tema escuro e modo manual após recarga, mover Ler para cima, alternar agrupamento e restaurar padrões mantendo os créditos |
| Teclado | navegar pelo mapa | setas mudaram o foco. Enter inicialmente não ativou a data no Firefox automatizado. Após correção abriu 02/01/2028. Uma parada de Tab para o mapa. |

As medições usaram Firefox sem interface e dados fictícios em portas efêmeras. O modo automático respondeu a perfis claro e escuro, com o escuro simulado por preferência restrita ao perfil de teste. Uma tentativa separada de incorporar o painel em iframe foi bloqueada pela política de segurança esperada. Sem erros de navegador observados no fluxo final. Os testes do cliente com DOM simulado cobrem também falha de resposta, conflito de geração e atualização pendente.

Capturas privadas em `/tmp/orbit044-y4Y2eRks/` nos arquivos claro.png, escuro.png, semanal.png, exclusao.png, movel.png, estatisticas.png e mes.png. Não pertencem à base da demonstração.

## Pendências e reversão

Não foi alternado o tema global do sistema durante uma página aberta. Não houve ensaio de carga, teste com leitor de tela ou gesto físico de arrastar. A alternativa por botões foi exercitada no navegador. O horário é informativo. A próxima regra deve começar após hoje e após a última versão agendada. A leitura anual síncrona pode atrasar outros pedidos em históricos grandes. Backups antigos permanecem intocados.

A demonstração foi deixada em http://127.0.0.1:4317/ com banco temporário. Após encerrar o processo, na raiz do projeto, enquanto a pasta existir, execute:

```sh
node src/server.js /tmp/orbit044-y4Y2eRks/demo.sqlite 4317
```

A pasta temporária pode ser limpa pelo sistema. Para voltar ao código anterior sem destruir edições, compare os fontes com `/tmp/orbit044-y4Y2eRks/original/` em área separada. A cópia antecede as edições e inclui os arquivos locais da 04.3. Preserve o banco v4 e use uma base separada compatível com o servidor antigo. Não rebaixe o esquema. Não use restauração indiscriminada pelo Git, pois a 04.3 não foi publicada.

## Versionamento

feat/local-api-backup sobre 2805b52. Índice vazio, sem stage, commit, push ou merge. A prévia permaneceu idêntica à cópia inicial. Sugestão para avaliação futura, `feat: unify habit planning and local dashboard controls`. Nenhuma publicação autorizada nesta rodada.
