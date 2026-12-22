# Fase 04.3 • Painel e HTTP local

22/12/2026 · Lume, Atlas, Vault, Nexus, Argus e Iris · Fluxo local validado

## Objetivo e escopo aprovado

Executar o [plano HTTP](../plans/fase-04-2-2-api.md) e o [plano do painel](../plans/fase-04-2-2-painel.md). Preservar preview, sem QML, mapa anual ou horários inventados.

## Alterações e evidências

Já havia implementação local sem commit. Atlas revisou day.js e habits.js sem editar. Vault reutilizou validEvents para as sequências e tratou colisão de identidade no repositório. Nexus revisou server.js e restringiu ações e cota em httpInput.js. Iris criou style.css, reforçou validação e foco em app.js e escreveu tests/panel.test.js. Argus ampliou a integração de banco e HTTP. Lume conferiu Git, migração, servidor e Firefox. Sem divergências pendentes de contrato.

## Decisões e aprendizado

Na prévia, toggleTask altera uma lista em memória. No painel, o evento aguarda confirmação e uma nova leitura. Uma caixa aberta com crédito em 100% ilustra por que contar caixas perderia o histórico. A [ADR-013](../decisions/ADR-013.md) registra custos e alternativas.

```mermaid
flowchart LR
    P[Painel] -->|POST com geração e chave| H[node:http]
    H -->|mutate| S[SQLite]
    S -->|commit e revisão| H
    H -->|confirmação| P
    P -->|GET do dia| A[readDay]
    A -->|snapshot| S
    A --> D[calculateDailyProgress]
    D --> P
```

Loopback, Host com porta, Origin exato nas escritas e lista de três recursos públicos. JSON limitado a 16 KiB e cota HTTP a 1000 vagas para limitar alocação. Cinco segundos para recepção HTTP e dois para espera de bloqueio SQLite. Não há prazo rígido de execução de consultas. Não há rotas de arquivos ou restauração.

## Validação e revisão

| Verificação | Esperado | Observado |
|---|---|---|
| Red → Green → refatoração | erros de contrato reproduzíveis | ID repetido passou de 500 a 409, cancelamento interno de 200 a 422, validação de item sem identidade e foco corrigidos |
| npm test e node --test no Node 26.15.1 | suíte completa | 113 aprovados em cada execução, zero falhas |
| HTTP e SQLite reais | recusa segura e revisão estável | passaram Host, origem, mídia, tamanho, dados inválidos, 503, reenvio, disputa e dia desconhecido |
| Firefox sem interface, 360 e 1280 px | sem rolagem horizontal | largura do documento igual à janela nas duas medidas |
| Criar Ler, concluir, reiniciar em outro processo, reabrir | manter crédito | 100% após reinício, caixa vazia com Crédito mantido após reabertura |
| Trocar para restaurado e usar aba anterior | exigir revisão | bloqueio confirmado no navegador |
| Meta de uma vaga, segunda sessão e Escape | cancelar escolha | foco voltou a Registrar sessão |
| Perda de resposta simulada no Firefox após POST real | repetir sem duplicação | reconclusão na sequência 3, uma única vez |
| DOM e rede simulados | revisão antiga e GET falho | 11 não substituiu 12, leitura pendente repetiu só GET |

## Pendências e reversão

Na raiz do Orbit, para uma demonstração vazia e isolada, execute no mesmo terminal.

```sh
base=$(mktemp -d /tmp/orbit-demo-XXXXXXXX) && node src/server.js "$base/orbit.sqlite" 4317
```

Abra http://127.0.0.1:4317/ e encerre com Ctrl+C. Para reiniciar, repita só o comando node. A porta 4317 respondeu com o título do painel e foi liberada. Use apenas dados fictícios. O sistema pode limpar /tmp. Para reverter à prévia, abra preview/Orbit.html diretamente. Sem avaliação de leitor de tela, comparação visual por pixels ou ensaio de carga. A criação pelo painel usa vagas livres. Reservas específicas podem ser enviadas pela API.

## Versionamento

feat/local-api-backup em 2805b52. Sem stage, commit, push ou merge das fases novas. Proposta de mensagem no [relatório de restauração](fase-04-2-3-restauracao.md).
