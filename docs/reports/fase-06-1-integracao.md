# Fase 06.1 • Integração visual e funcional

22/12/2026 · Lume, integração · Iris, Atlas, Vault, Nexus e Argus · Implementada na branch de trabalho

## Objetivo e escopo aprovado

Executar as decisões C, C, C e D do pacote Orbit-06.zip segundo o [plano](../plans/fase-06-painel.md). A referência do pacote coincide byte a byte com o HTML avulso. O arquivo foi aberto no Firefox diretamente por file. Nenhum dado do estudo entrou no SQLite.

## Alterações e evidências

| Autoria | Alterações |
|---|---|
| Iris | panel/index.html, style.css, icons.js, icons.css, assets/lucide e tests/icons06.test.js. Cartão violeta, planeta, colunas responsivas, personalização, busca e catálogo |
| Atlas | Parecer de domínio e aritmética civil. Seu perfil restringe a escrita nas telas. Lume aplicou o parecer em calendar.js e calendar.css |
| Vault | panel/preferences.js, preferences.css e tests/preferences06.test.js. Normalização do armazenamento e prévia das cores |
| Nexus | src/server.js e tests/nexus06.test.js. Rotas explícitas, validação de IDs e compatibilidade do campo icon |
| Argus | Automação externa compare.py, matriz de telas e revisão dos critérios de foco. O perfil restringiu a execução do Firefox a Lume |
| Lume | panel/app.js, calendário, contraste dinâmico, scripts/install.mjs, tests/install.test.js, tests/calendar44.test.js e tests/panel.test.js. Integração, execução da matriz, extensão dos testes de navegador e documentação |

O instalador anterior já arquivava panel inteiro. Nexus recomendou preservar esse mecanismo. Lume acrescentou verifyPanel após a extração para recusar recursos ausentes antes de gravar a unidade e o comando. A tag v0.1.0 continua entregando a fase 05 original. A versão refinada só passará à instalação pessoal após outra decisão.

## Decisões e aprendizado

A [ADR-016](../decisions/ADR-016.md) compara as alternativas. Antes, renderCards percorria diretamente a lista ordenada. Agora organize separa as linhas pelo estado atual de ocorrências e vagas. Um hábito reaberto volta aos pendentes, mesmo com crédito. A ordem manual permanece independente. A função annualPosition adapta a grade proposta em painel.mjs. UTC serve apenas à diferença entre datas civis. A data selecionada vem do painel.

A origem 4318 conserva orbit.visual. As escolhas do seletor usam texto ou um identificador validado do catálogo. Ícones anteriores continuam legíveis. Nenhuma migração. A cor do hábito aparece na borda do botão. A data de hoje e os atalhos de gestão continuam disponíveis.

## Validação e revisão

| Verificação | Esperado | Resultado |
|---|---|---|
| Antes das mudanças | Preservar árvore local | Arquivo privado fase05.tar criado a partir dos arquivos rastreados e novos não ignorados. 152 testes passaram |
| Red | Evidenciar ausências | Falhas de funções de grade, organização, contraste e verificação do instalador, módulos de ícones e preferências ausentes e catálogo HTTP 404 |
| Green e refatoração | Novos contratos e regressões | 163 testes passaram. Separadas composição de linhas, posição anual, cálculo de contraste e verificação de arquivos |
| Recursos | Dados locais e licença | diff -qr sem diferenças nos 40 SVG, índice e licença da versão 0.468.0. A rota desconhecida retorna 404 |
| Limites | Preservar instalação pessoal | Somente orbit-visual-05.service reiniciado após confirmar caminho do banco fictício e porta 4318 |

Não houve divergência sobre a regra de crédito. A instalação futura da Fase 06 não foi simulada como se já existisse tag. O verificador foi testado contra o painel atual e uma cópia incompleta. A instalação temporária da revisão existente passou. Ver [evidências visuais](fase-06-2-validacao.md).

## Pendências e reversão

Cópia privada em ~/Downloads/Orbit06-aT5pJ4/fase05.tar. Para voltar a avaliar o painel anterior, parar somente orbit-visual-05.service, extrair a cópia em pasta nova e iniciar o servidor dessa pasta com banco fictício em destino separado. Preservar o repositório e os dois bancos. A cópia de fontes não inclui histórico Git nem bancos externos.

## Versionamento

feat/user-install-ui · Mensagem proposta “feat: integrar mapa anual e personalização ao painel conectado”. Sem stage, commit, merge, envio ou publicação.
