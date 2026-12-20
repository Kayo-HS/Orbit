# Fase 04.1.5 • Plano de legibilidade e refatoração da prévia

20/12/2026 · Lume · Etapas A, B e C aprovadas pelo orquestrador. Numeração documental após a 04.1.4.

## Problema, objetivo e limites

Na versão local de preview/Orbit.html, a linha 24 inicializa o crédito e calcula totais por índices. draw mistura dados fictícios e criação de elementos. O objetivo é tornar o código ensinável e preservar a abertura direta de um único HTML, inclusive sem internet. Manter o padrão de desenvolvimento no [AGENTS.md](../../AGENTS.md). Sem alterações em domínio, SQLite, dependências ou permissões.

## Escolha técnica

Manter o código atual economiza a revisão inicial, mas exige memorizar posições. Só formatar melhora a leitura e ainda deixa a regra de crédito implícita. Usar campos nomeados e funções simples permite testar o significado das operações e custa mais linhas. Arquivos separados seriam úteis se a distribuição deixasse de exigir um HTML único. Adiar frameworks até surgir uma necessidade que justifique dependências.

## Execução

| Etapa | Arquivos e operações | Responsável autorizado | Risco e mitigação |
|---|---|---|---|
| A | AGENTS.md, fonte única das diretrizes | Lume | Evitar abstrações sem consumidor e manter aprovação e TDD |
| B | .codex/agents/*.toml, referências por especialidade | Lume | Comparar dados TOML antes e depois, preservando permissões |
| C1 | Preservar original local e registrar comportamento | Lume, Argus e Atlas em revisão | Git não contém a prévia. Usar cópia local independente |
| C2 | Formatar preview/Orbit.html e conferir diferenças | Iris, escritora exclusiva | Preservar arte, textos e espaços visíveis |
| C3 | Separar estado, cálculos, eventos e apresentação | Iris, escritora exclusiva | Manter sequência pseudoaleatória e crédito ao reabrir |
| C4 | Revisar equivalência funcional, visual e de negócio | Lume, Argus e Atlas | Comparar os mesmos estados com a referência preservada |

## Validação, documentação e reversão

Comparar as três opções de ano, cores e detalhes de cada célula, foco, mouse, navegação, filtro, formulário, totais, dourado, reabertura e reconclusão. Conferir capturas largas e estreitas, erros disponíveis e recursos incorporados. Separar evidência automatizada de inspeção manual no [relatório](../reports/fase-04-1-5-legibilidade.md) e registrar no [índice](../reports/README.md). Para desfazer, comparar com a cópia anterior, preservar edições posteriores e restaurar apenas as diferenças autorizadas desta atividade.

## Aprovação

O orquestrador autorizou o padrão permanente e a refatoração por Iris com revisão de Argus e Atlas. Instalação, exclusão, stage, commit, push e implementação da persistência estão fora do escopo.
