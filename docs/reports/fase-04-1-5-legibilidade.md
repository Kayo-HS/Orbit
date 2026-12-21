# Fase 04.1.5 • Legibilidade e equivalência da prévia

20/12/2026 · Lume, coordenação e validação · Iris, implementação · Argus e Atlas, revisão · Concluída localmente

## Objetivo e escopo aprovado

Aplicar as etapas A, B e C do [plano](../plans/fase-04-1-5-legibilidade.md). Preservar o HTML único offline e o comportamento original. Sem alterar permissões, motores, dependências ou persistência.

## Alterações e evidências

Lume acrescentou o padrão permanente ao [AGENTS.md](../../AGENTS.md) e referências específicas nos cinco perfis de .codex/agents. A edição dos TOMLs exigiu autorização técnica pontual. Comparei as estruturas antes e depois. Apenas developer_instructions recebeu um acréscimo por perfil.

Iris efetivamente escreveu preview/Orbit.html com workspace-write. Primeiro formatou e comparou o texto normalizado. Depois separou cálculos, dados, apresentação e eventos. A prévia passou de 52 para 839 linhas. A ilustração incorporada permaneceu idêntica. O SHA-256 final conferido por Lume coincide com o informado por Iris.

- Original local — f864a55ee7c9d60b18a29129fe3f66b17176d5a4691210d97f80bd26e5412b9d
- Entrega — b414805d48bf7cd90551986c1c476f2ae315afc43223d6f74c39118a043dfca7

## Decisões e aprendizado

Na linha 24 original, a inicialização do histórico e a leitura dos totais estavam juntas.

```js
tasks.forEach(t=>t[5]=t[3]);function totals(){let p=tasks.filter(t=>!t[4]),c=p.filter(t=>t[5]).length;return [c,p.length,tasks.filter(t=>t[5]&&t[4]).length]}
```

Agora calculateTaskTotals, linha 538, recebe os dados e devolve campos nomeados. O cálculo pode ser lido sem conhecer a posição de cada valor ou os elementos da tela.

```js
function calculateTaskTotals(tasks) {
    const plannedTasks = tasks.filter(task => !task.isBonus);
    return {
        completed: plannedTasks.filter(task => task.hasCredit).length,
        planned: plannedTasks.length,
        bonus: tasks.filter(task => task.isBonus && task.hasCredit).length
    };
}
```

Antes, a mudança da caixa executava este trecho dentro da montagem da linha.

```js
t[3]=!t[3];if(t[3])t[5]=true;year.value='2026';render()
```

Agora toggleTask, linha 779, distingue a ação presente do crédito histórico.

```js
function toggleTask(task, checked) {
    task.isCompleted = checked;
    // Reabrir mantém o crédito histórico, inclusive para bônus.
    if (checked) task.hasCredit = true;
    yearSelect.value = String(demoYear);
    render();
}
```

Responsabilidade única aparece na divisão de draw em generateDemoYear, calculateYearStatistics e renderCalendar. O custo é manter uma lista intermediária de dias. DRY concentra a decisão de dourado em isGolden. KISS favorece funções diretas. YAGNI evita acrescentar classes, framework ou servidor sem consumidor. Apenas formatar manteria índices opacos. Módulos externos poderiam facilitar manutenção futura se a distribuição em arquivo único deixasse de ser necessária.

## Validação e revisão

| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| Firefox sem janela via arquivo local | Mesmas interações | 22 estados em cada largura, 44 comparações iguais em dados de interface |
| Comparação RGB automatizada | Nenhum pixel alterado | 16 pares idênticos, oito por largura. Inicial, 2024, calendário, tarefas, dourado, reabertura, diálogo e criação |
| Mapa e acessibilidade | Preservar células, posição, cores e descrições | 366, 365 e 365 células em 2024–2026. Doze futuras em 2026. Foco, clique e passagem do mouse comparados |
| Fluxo de tarefas | 3/4, 4/4, bônus e reabertura | 75% inicial, 100% dourado após bônus, duas reabertas sem perder crédito, reconclusão sem duplicação. Nova extra conservou 4/4 e nova planejada levou a 4/5 |
| Filtro e formulário | Preservar comportamento | Pendentes, lista vazia, cancelamento, rejeição de espaços, projeto, horário e navegação após envio equivalentes |
| Portabilidade | Mesmo SVG e nenhuma dependência externa | Base64 idêntico, sem referências externas necessárias. Abertura direta sem servidor |
| Sintaxe e regressão | Sem falhas | Iris verificou node --check. Lume executou npm test com 3 arquivos e node --test --test-isolation=none com 53/53 |
| Revisão local | Preservar alterações anteriores | git diff --check limpo. Sem diferenças em src e tests. Índice Git vazio |

Argus conferiu independentemente os hashes das capturas e dos JSON e revisou a qualidade do código. Atlas revisou as regras por leitura e confirmou o corte de dezembro, a sequência fictícia, o filtro pela caixa e o crédito preservado. Sem divergências finais. A prévia pressupõe ao menos uma obrigação, garantida pelas quatro iniciais. Rever se for possível excluir todas.

A automação usou Firefox com larguras internas de 1366 e 500 px. O pedido de 390 px resultou em 500 px. A largura de 390 e outros navegadores não foram testados. Sem erros JavaScript da página nos logs coletados. Houve avisos gráficos e de encerramento do navegador. A coleta não equivale a uma auditoria completa do console. Interações simuladas por automação com dados fictícios. Nenhuma validação manual de uso em aparelho físico.

## Pendências e reversão

Referência e evidências temporárias em /tmp/orbit-solid.6UWNT0xX/. O diretório temporário não é backup durável. Para desfazer mediante autorização, comparar as cópias anteriores com os arquivos atuais, preservar intervenções posteriores e reverter só esta rodada, inclusive a linha nova do índice. A prévia e parte dos perfis ainda estão fora do Git. Preservar os documentos de persistência e relatórios anteriores.

## Versionamento

Branch feat/daily-progress. Sem stage, commit ou push. Mensagem possível “Padronizar legibilidade e separar responsabilidades da prévia”.
