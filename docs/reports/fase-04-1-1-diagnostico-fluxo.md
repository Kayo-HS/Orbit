# Fase 04.1.1 • Diagnóstico do primeiro fluxo funcional

20/12/2026 · Lume, coordenação técnica · Atlas, Vault, Nexus, Iris e Argus · diagnóstico concluído

## Objetivo e escopo aprovado

Avaliar criar, listar, concluir, reiniciar e consultar offline (RF01, RN01), preservando o [exercício de progresso](../plans/fase-04-1-1-progresso-diario.md). Só este relatório e uma linha no [índice](README.md). Sem scripts, dados pessoais, instalações, produção ou operações de escrita no Git.

## Alterações e evidências

Cinco perfis locais em `.codex/agents/{atlas,vault,nexus,iris,argus}.toml`, reconhecidos e acionados uma vez cada no mesmo lote, sem subdelegação. Iris declara workspace-write mas recebeu a mesma restrição de leitura dos demais. Iris e Nexus ainda não rastreados no Git. Disponibilidade nesta sessão não prova instalação global. Índice já modificado e trabalho local preservados.

### Marcos

■ exige evidência do próprio entregável. São 2 de 10, sem ponderação de esforço. ◐ parcial e □ sem demonstração completa ficam fora. Caminhos relativos à raiz.

|Marco|Evidência|Falta|
|---|---|---|
|■ Requisitos|docs/REQUIREMENTS.md, BUSINESS_RULES.md e ACCEPTANCE.md com critérios observáveis|Validar produto separadamente|
|■ Fundação|package.json, tests/foundation.test.js e [registro anterior](fase-04-0-fundacao.md) de verde|Reexecução atual não autorizada|
|◐ Progresso|src/domain/dailyProgress.js e T06|Limites, B1 e validações|
|□ Recorrência|docs/architecture/recurrence-engine.md, ADR-005|Gerador e testes de vigência|
|□ SQLite|docs/architecture/database.md, ADR-002|Migração, transações e recuperação|
|□ API|src/server/.gitkeep|Servidor e contrato exercitado|
|◐ Painel integrado|preview/Orbit.html|Conectar src/web aos dados reais|
|□ Teste ponta a ponta|tests/integration/.gitkeep|Prova pela interface após reinício|
|□ Quickshell|ADR-009 e docs/architecture/quickshell-integration.md|Publicar e verificar Q1|
|□ Distribuição|Manifesto de desenvolvimento|Pacote e instalação limpa demonstrados|

Ausência de implementação nas pastas inspecionadas não permite concluir sobre componentes externos, ambiente SQLite instalado ou distribuição fora do repositório. A prévia não comprova integração.

### Atlas • domínio

calculateDailyProgress separa rest, active_rest, partial e complete. Ignora bonus, coverage e isFuture e não valida entradas. tests/domain/dailyProgress.test.js só cobre 1/4. O [RED anterior](fase-04-1-1-red-t06.md) descreve função vazia, já diferente do código local. Confirmar T06 e variar para 1/5 (provável verde). Próximo RED T05 em dia conhecido, não futuro, com três previstas e demais totais zero. Esperar 0 e empty, leitura prevê partial. Implementar mínimo, refatorar com suíte verde, seguir T09, T08 e T10.

B1/UI2 e ADR-008, na ordem plano, créditos, bônus e atividade válida. Extra (4,4,1,5), reabrir mantém totais com pendência, reconcluir (4,4,1,6), corrigir extra (4,4,0,5). Sempre 100%, golden nas três primeiras etapas e complete ao final. A função atual devolveria complete nas quatro. O agregador futuro distinguirá data efetiva de registro e atraso real de lançamento retroativo (regras D/F).

### Vault • persistência

SQLite com chaves estrangeiras por conexão. Na criação, gravar operação, tarefa, versões de tarefa e regra única, ocorrência com slot_key única, evento, resultado e revisão numa transação. Concluir ou reabrir acrescenta evento sequencial e atualiza estado na mesma unidade de gravação. Qualquer falha desfaz o conjunto. Reconcluir produz duas atividades acumuladas e um crédito, conforme Argus e regra F.

Restaurar backup (RN02/06/08) exige suspender escritas e aguardar exportações antigas, validar cópia isolada por integridade, IDs, datas, totais e histórico, preservar original recuperável e ativar nova geração com publicação pendente. Falha antes da troca conserva original. Republicar atomicamente após conferir geração e revisão. Em Q1 aceitar B/30, impedir A/43 e retentar no reinício se falhar. A dúvida de Vault sobre chaves perdidas na restauração motiva exigir geração nas escritas.

### Nexus • contrato proposto

Folha única de hoje com inclusão explícita (ADR-006). Exemplos fictícios, sequência de conclusão iniciada em zero após criação. GET inicial fornece geração e revisão mesmo vazio.

|Pedido|Resposta|
|---|---|
|POST /api/tasks `{"title":"Alfa","date":"2026-12-20","includeInPlan":true}`|201 `{"id":"t1","occurrenceId":"o1","completed":false,"generation":"g1","revision":1}`|
|GET /api/tasks?date=2026-12-20|200 `{"items":[{"id":"t1","occurrenceId":"o1","title":"Alfa","completed":false,"sequence":0}],"generation":"g1","revision":1}`|
|POST /api/occurrences/o1/completions `{"effectiveDate":"2026-12-20","expectedSequence":0}`|200 `{"occurrenceId":"o1","completed":true,"eventId":"e1","sequence":1,"generation":"g1","revision":2}`|

Alinhar sequência com esquema antes de codificar caso criação já consuma um número. Mutações com Idempotency-Key, geração esperada e token contra requisições forjadas. Em transação serializada validar geração, buscar chave antes da sequência, comparar tipo, alvo e argumentos normalizados. Pedido igual recupera resposta persistida sem nova escrita. Geração antiga, chave divergente, sequência vencida ou conclusão já fechada com nova chave geram 409, por exemplo `{"error":{"code":"STALE_SEQUENCE"}}`. Essa última escolha resolve a dúvida de Argus para o contrato proposto, apoiada em M9 para concorrência. Registrar também instante do servidor. Responder só após confirmação do banco.

400 JSON inválido, 403 origem recusada, 404 alvo ausente, 405 método, 413 tamanho, 415 tipo, 422 campos inválidos, 503 indisponibilidade temporária. Validar Host e Origin, servir painel na mesma origem, manter banco e backups fora da raiz pública. Esboço conceitual com auxiliares ainda inexistentes.

```js
import { createServer } from 'node:http'

export function server(app) {
  return createServer(async (req, res) => {
    try {
      const command = await validateAndRoute(req)
      const { status, body } = await app.execute(command)
      sendJson(res, status, body)
    } catch (error) {
      sendSafeError(res, error)
    }
  })
}
// server(app).listen(port, '127.0.0.1')
```

### Iris • interface

preview/Orbit.html (18–51) liga form.onsubmit e onchange a tasks em memória. totals() preserva crédito mas os booleanos perdem reconclusões. draw() simula calendário fixo. Sem HTTP observado. Manter prévia como referência. Em src/web mostrar Carregando, Salvando e Concluindo, bloquear só ação pendente. Distinguir vazio de falha, manter formulário e lista válida, oferecer reenvio com mesma chave. Ignorar revisões atrasadas da mesma geração (UI1), recarregar ao trocar geração. Preservar teclado, foco e texto de estado (RN04).

## Decisões e aprendizado

Vault aponta SQLite como escolha do modelo. Nexus e Argus destacam o status formal. ADR-002/003/004/009 são propostas, ADR-006/008 aprovadas. A disponibilidade de Iris nesta rodada resolve a dúvida histórica do índice apenas nesta sessão.

Hoje a prévia recalcula localmente e o domínio recebe totais isolados. Fluxo candidato após aprovação

```mermaid
flowchart LR
  Painel --> HTTP --> Aplicação
  Aplicação --> Domínio
  Aplicação --> SQLite
  SQLite -->|estado confirmado| Aplicação
  Aplicação -->|resposta via HTTP| Painel
```

Manter memória e booleanos simplifica demonstrações rápidas, mas perde histórico e reinício. SQLite com eventos custa migrações e recuperação, preserva ambos e permite recalcular crédito. node:http atende três rotas sem instalação, ao custo de testar manualmente roteamento e validação. Um framework reduziria repetição com muitas rotas, mas introduziria dependência agora. Atualização otimista reduziria espera perceptível mas exigiria desfazer sucesso aparente em falhas. Preferir confirmação e medir latência antes de reconsiderar.

## Validação e revisão

|Verificação ou comando|Esperado|Resultado observado e evidência|
|---|---|---|
|Inspeção de perfis e retornos|Cinco pareceres|Recebidos os cinco, sem novo lote|
|Leitura de src e tests|Localizar conexão|src/application, infrastructure, server e web apenas com .gitkeep nas respectivas pastas. Sem integração em tests/integration|
|Testes e simulações|Comprovar comportamento|Nenhum executado. Sem verificação visual, de acessibilidade, rede ou recuperação|

### Argus • falhas reproduzíveis propostas, complementadas por Nexus

Servidor em porta efêmera, banco temporário em arquivo, relógio fixo e sem internet. Começar vazio em revisão zero.

1. Criar Alfa para hoje, listar, concluir no prazo, reiniciar processo na mesma base e consultar. Mesmo ID, uma conclusão, 1/1 complete, revisão 2. Perda crítica se sumir.
2. Em execução independente interromper após inserir conclusão antes da confirmação. Reiniciar e exigir pendente, 0/1, zero atividade e revisão 1. Gravação parcial crítica.
3. Perder resposta após confirmação, repetir chave após reinício e também em paralelo. Mesmo resultado, sem atividade adicional. Alterar alvo com mesma chave deve conflitar. Com chaves distintas simultâneas só uma conclusão vence (M9). M6/M7 originais tratam de correção, aqui são analogias.
4. Reabrir, reiniciar, conferir pendência com crédito, reconcluir com chave nova. Duas atividades, um crédito. Testar depois backup inválido, falha de exportação e resposta atrasada. Duplicação e perda de crédito têm impacto alto.

## Pendências e reversão

Plano candidato, sujeito à aprovação por etapa. Nenhuma decisão nova registrada como aprovada.

1. Preservar exercício guiado em src/domain/dailyProgress.js e tests/domain/dailyProgress.test.js. Validar T06 e iniciar T05 como descrito por Atlas. Critério inicial é falha pelo estado incorreto, seguida de verde e refatoração autorizados separadamente.
2. Após contrato de progresso e decisões de persistência, propor testes antes das regras de ocorrência e casos de uso em tests/domain e tests/application, implementar em src/domain e src/application. Validar adaptador disponível antes de migrações em src/infrastructure. Exigir atomicidade e histórico em base descartável.
3. Implementar as três rotas em src/server e testes em tests/integration. Exigir cenários 1–3 e recusa de origens externas. Reabertura funcional e restauração completa em etapa posterior com cenário 4.
4. Conectar src/web, testar pela tela offline com reinício, falha de leitura, teclado e duas larguras. Aceitar quando Alfa persistir com mesmo ID e estado sem sucesso falso. Recorrência geral, Quickshell e distribuição ficam fora desta fatia.

Para reverter etapas futuras, isolar mudanças por etapa e voltar à versão anterior com cópia validada da base, preservando trabalho local. Para desfazer esta rodada, mediante autorização retirar apenas este documento e sua linha. Não restaurar o índice inteiro.

## Versionamento

Branch observada `feat/daily-progress`. Mensagem sugerida `docs: registrar diagnóstico do primeiro fluxo do Orbit`. Sem stage, commit ou push. Dependem de autorização.
