# Fase 04.1.5 • Modularização da prévia

20/12/2026 · Lume, coordenação e Firefox · Iris, implementação · Argus, equivalência · Atlas, regras · Execução local

## Objetivo e escopo aprovado
Separar a prévia refatorada conforme o [plano desta rodada](../plans/fase-04-1-5-modularizacao.md). Preservar o [registro anterior](fase-04-1-5-legibilidade.md), os perfis, a persistência planejada e as alterações locais. A ordem atual substitui a distribuição em HTML único pela pasta offline.

## Alterações e evidências
A referência conferida por Argus antes de editar é a versão local com campos nomeados, generateDemoYear e calculateTaskTotals. A cópia integral em `/tmp/orbit-modulos.4dkPj5dR/preview/` foi comparada com a pasta original. SHA-256 de Orbit.html na referência — `b414805d48bf7cd90551986c1c476f2ae315afc43223d6f74c39118a043dfca7`.

Iris foi a única escritora em preview. Inspecionamos separar.mjs antes da extração temporária. A verificação intermediária esperava 11 eventos. A contagem do original confirmou dez e Iris ajustou a conferência antes de integrar. Os quatro arquivos finais são [Orbit.html](../../preview/Orbit.html), [styles.css](../../preview/styles.css), [app.js](../../preview/app.js) e [illustration.svg](../../preview/assets/illustration.svg). O SVG tem 86.427 bytes idênticos ao original decodificado e SHA-256 `518fc37ef5a2bc32e372ea8321080c6f65c001e7eaf11d474f9d50b072f16964`. Lume atualizou o [padrão permanente](../../AGENTS.md), plano, relatório e índice.

## Decisões e aprendizado
Antes, o HTML trazia `<div id="stats" style="margin-top:8px"></div>`. Agora usa `<div id="stats" class="summary-metrics"></div>` e a margem pertence ao CSS. O JavaScript continua calculando a largura da barra e as posições das células. A atribuição `cell.onfocus = showDetails;` passou a `cell.addEventListener('focus', showDetails);`. Essa divisão deixa cada responsabilidade no arquivo que a mantém.

O script clássico com defer carrega em paralelo à análise do HTML e executa quando o documento já foi analisado. Assim o formulário existe ao registrar os eventos. Evitamos um servidor para módulos e uma etapa de empacotamento sem consumidor. A contrapartida é transportar a pasta inteira com caminhos relativos. Abrir Orbit.html diretamente, mantendo os demais arquivos ao lado e a subpasta assets intacta.

## Validação e revisão
Lume executou a mesma matriz no Firefox sem janela por file://, usando perfis temporários e ações simuladas. Argus registrou a referência, conferiu os arquivos e comparou as evidências da execução. Atlas comparou os cálculos e a ordem dos sorteios em leitura. A caixa controla o filtro, o crédito permanece ao reabrir e o bônus não altera o denominador. O sorteio de bônus só ocorre com plano completo, antes de substituir os totais de hoje.

| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| Estados nas larguras internas 1366, 500 e 390 px | 22 por largura | 66/66 iguais, incluindo navegação, foco, ponteiro, clique, filtro, diálogo, rejeição de espaços, criação, totais e estatísticas |
| Mapas de 2024 a 2026 | Mesmas posições, cores, títulos e nomes acessíveis | 366, 365 e 365 células. Doze futuras em 2026 |
| Crédito e bônus | 3/4 inicial e dourado após 4/4 mais extra | Duas reabertas mantêm o dourado. Reconclusão sem duplicação e nova planejada em 4/5 |
| Capturas de 500 e 1366 px | Oito pares por largura | 16/16 sem diferença RGB |
| Recursos e acessibilidade | Referências locais, marcação preservada | Firefox confirmou folha local, script clássico, SVG com largura natural 500 e mapa ativo. Preservados 27 IDs, aria-label, aria-live e alt |
| node --check preview/app.js, npm test e node --test --test-isolation=none | Sintaxe e suíte intactas | Sintaxe válida, 3 arquivos e 53/53 testes aprovados |

Em 390 px, o quadro emulado mede 390 × 850 dentro de uma captura de 500 × 874. A primeira rodada igualou sete de oito pares. Tarefas diferiu em 2.740 pixels restritos a quatro colunas junto à borda direita. Com espera maior nessa tela, a diferença desapareceu. Outra captura rápida de 2024 diferiu nas faixas vertical e horizontal de rolagem.

Com dois segundos de espera em todas as telas nas duas versões, os oito pares de 390 px ficaram idênticos em RGB, inclusive Tarefas e 2024. Os 22 estados continuaram idênticos. O resultado é compatível com a ocultação automática das barras. Nenhuma alteração no código foi necessária entre rodadas.

A lista de recursos da API de desempenho ficou vazia em file://. A nova medição conferiu diretamente href da folha, src do script e da imagem, largura natural e efeitos no DOM. Nenhum erro JavaScript da prévia apareceu nos logs coletados. Houve avisos gráficos e de encerramento do Firefox em ambas as versões. A análise não cobre todo o console, leitores de tela, outros navegadores ou aparelho físico. A abertura local foi testada sem servidor e não há dependências remotas no código. A rede do sistema não foi desligada.

## Pendências e reversão
Evidências e cópia original em `/tmp/orbit-modulos.4dkPj5dR/`, área temporária sujeita a limpeza pelo sistema. O Git não rastreia a prévia. Para desfazer com autorização, preservar mudanças posteriores, conferir o hash original e recuperar preview/Orbit.html da cópia. Guardar separadamente os três recursos extraídos e reverter só os acréscimos documentais desta rodada, mantendo o histórico anterior. Nenhuma exclusão executada.

## Versionamento
Branch feat/daily-progress. Sem stage, commit ou push. Mensagem sugerida “Separar os recursos da prévia offline do Orbit”.
