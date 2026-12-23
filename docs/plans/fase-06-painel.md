# Fase 06 • Plano de integração do painel

22/12/2026 · Lume · Aprovado pelo orquestrador após inspeção e apresentação das etapas 06.1 a 06.6.

## Problema, objetivo e limites

O HTML aprovado usa exemplos e cálculos simplificados. O painel conectado já tem gestão, vigências, créditos e leitura anual. Reproduzir a identidade do primeiro mantendo o contrato do segundo. Preservar alterações locais, prévia, tag e instalação da porta 4317. Usar somente dados fictícios.

## Escolha técnica

Em vez de duplicar cálculos do domínio ou conservar o visual da fase 05, adaptar a composição ao painel existente. A [ADR-016](../decisions/ADR-016.md) detalha alternativas, custos e fluxo.

## Execução

| Etapa | Arquivos e operações | Responsáveis | Risco e controle |
|---|---|---|---|
| 06.1 | panel/index.html e style.css | Iris | Comparar com a referência no mesmo Firefox |
| 06.2 | panel/calendar.js e calendar.css | Atlas na revisão e Lume na implementação | Preservar os oito estados e testar 54 colunas |
| 06.3 | panel/icons.js, icons.css e assets/lucide | Iris e Nexus | Resolver somente catálogo local |
| 06.4 | panel/preferences.js, preferences.css e app.js | Vault e Lume | Reutilizar orbit.visual e testar reabertura |
| 06.5 | src/server.js e scripts/install.mjs | Nexus e Lume | Separar recursos da revisão atual e da marca experimental |
| 06.6 | tests/, Firefox isolado e documentos | Argus e Lume | Comparar três larguras, dois temas e bases fictícias |

## Validação, documentação e reversão

Conferir suíte antes e depois, teclado, foco, estatísticas, grade, organização e persistência. Registrar [implementação](../reports/fase-06-1-integracao.md) e [validação](../reports/fase-06-2-validacao.md) no [índice](../reports/README.md). Para recuar, usar a cópia privada da fase 05 em uma árvore separada.

## Aprovação

Autorizados os cinco especialistas e escrita nos respectivos escopos. Sem stage, commit, merge, push, publicação, instalação global ou troca pessoal.
