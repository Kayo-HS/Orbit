# Fase 04.1.5 • Plano de modularização da prévia

20/12/2026 · Lume · Aprovado pelo orquestrador conforme EXECUTAR.md

## Problema, objetivo e limites

O [trabalho anterior](../reports/fase-04-1-5-legibilidade.md) separou responsabilidades dentro de um HTML único. Na referência local, calculateTaskTotals e generateDemoYear já usam dados nomeados. O documento ainda concentra a folha de estilos, os eventos e uma longa ilustração codificada. A nova ordem substitui a exigência de distribuir um único arquivo pela portabilidade da pasta offline. Preservar IDs, textos, acessibilidade, desenho e resultados.

## Escolha técnica

O HTML passará a apontar para CSS, script clássico com defer e ilustração local. O navegador pode carregar o script enquanto lê o documento e o executa depois de analisar o HTML. Assim, os botões existem ao registrar seus eventos. Manter tudo embutido simplifica o envio de um arquivo, mas mistura alterações de estilos, arte e código. Separar exige carregar a pasta completa e permite revisar cada parte isoladamente. Reconsiderar empacotamento só se o destinatário exigir arquivo único. Módulos ES poderiam organizar dependências maiores, mas o carregamento local pode exigir servidor. Não há essa necessidade agora.

## Execução

| Etapa | Arquivos e operações | Responsável autorizado | Risco e mitigação |
|---|---|---|---|
| 1 | Cópia integral de preview fora do Git e matriz do Firefox | Lume e Argus | Conferir hash local e estados antes da edição |
| 2 | Revisar cálculos e sequência pseudoaleatória | Atlas em leitura | Evitar perder crédito ou deslocar células anuais |
| 3 | Revisar extração temporária e integrar somente Orbit.html, styles.css, app.js e assets/illustration.svg em preview | Iris | Preservar bytes, strings, ordem, valores dinâmicos e caminhos relativos |
| 4 | Atualizar AGENTS.md, conferir recursos, regressões e diferenças | Lume, Argus e Atlas na revisão | Comparar as mesmas ações e telas, relatar lacunas |

## Validação, documentação e reversão

Comparar 22 estados e oito capturas por largura a 500 e 1366 px. Medir também 390 px em quadro emulado. Verificar os três anos, mapa, foco, mouse, diálogo, filtros, crédito, bônus e resumo anual. Conferir os 53 testes separadamente. Registrar evidências no [relatório próprio](../reports/fase-04-1-5-modularizacao.md) e no [índice](../reports/README.md). Para desfazer após autorização, preservar alterações posteriores, recuperar o HTML original da cópia e isolar os três recursos criados. Reverter apenas os acréscimos documentais desta atividade.

## Aprovação

Somente Iris escreve na prévia. Não alterar perfis, domínio ou SQLite. Sem instalação, exclusão, stage, commit ou push.
