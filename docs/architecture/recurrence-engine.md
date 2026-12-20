# Motor de recorrência • Proposta de cálculo

Para um intervalo civil, descobrir quais compromissos deveriam existir mesmo que o Orbit tenha ficado fechado. Calcular previsões em memória. Consolidar somente até hoje. Evitar materializar uma série infinita.

| Modalidade | Regra | Exemplo de teste |
|---|---|---|
| Única | Uma data | 10/01 aparece uma vez |
| Diária | Cada dia elegível | 28/02 a 01/03 de 2028 inclui 29/02 |
| Semanal fixa | Dias da semana selecionados | Seg, qua e sex deixam o fim de semana livre |
| Mensal | Dia escolhido no mês | Para dia 31, pular fevereiro ou usar seu último dia conforme configuração |
| A cada N dias | Diferença civil desde a âncora divisível por N | A cada 3 desde 30/12 resulta em 02/01 |
| Meta semanal | N vagas únicas por semana | Duas marcadas e uma livre em meta de três |

## Algoritmo

1. Usar o fuso configurado e intervalos de vigência com início incluído e fim excluído. Avançar por datas civis. Somar 24 horas pode errar em mudanças de horário.
2. Selecionar a versão válida de cada dia, aplicar pausas e exceções prospectivas. Preservar o plano de dias consolidados. Usar segunda por padrão, configurável.
3. Para regras fixas, gerar uma vaga por data prevista. Para metas, reservar vagas pela data inicial da semana e posição. Agendar consome uma vaga existente. Uma execução espontânea utiliza uma vaga livre e grava o dia da realização.
4. Inserir por chave única dentro de transação. Repetir a geração preserva as ocorrências já existentes. Trocas de meta semanal entram na semana seguinte por padrão, evitando criar uma segunda cota no meio do período.
5. Ao vencer, encerrar como perdida ou acumular conforme a tarefa. Acumular mantém a identidade e o plano original da pendência. A próxima execução tem identidade própria. Uma vaga livre não usada reduz o resultado semanal sem criar uma falta diária arbitrária.

## Teste de referência

Meta de três. Segunda agendada e cumprida, quarta livre realizada, sexta agendada e cumprida. Resultado de 3/3. Reabrir quarta e reconcluir não cria quarta vaga. Uma sessão extra explícita no sábado conta como bônus de sábado. Rodar todo o cálculo novamente mantém três vagas semanais.

## Ordem das operações

1. Consultar o futuro calcula previsões descartáveis. Uma reserva explícita é persistente. Se uma edição futura conflitar com ela, pedir uma escolha de remarcação antes de alterar.
2. Recuperar dias até hoje, em ordem, antes de editar. Usar árvore, regra, fuso e pausas vigentes em cada data. Se faltar evidência, registrar lacuna e excluir o dia do cálculo. Nunca deduzir descanso da falta de registros.
3. Aplicar mudanças de árvore amanhã. Tarefas adicionadas explicitamente ao plano atual entram hoje. Para viagens, preservar dias consolidados. Propor mudança de fuso na próxima virada local e de início semanal após o período corrente, sem sobrepor cotas.
4. Oferecer cota inicial ajustável ao começar no meio da semana. Validar se cabe nos dias disponíveis e no limite de sessões do hábito. Reservas encerradas ou pausadas não produzem créditos fictícios. Propor suspender a sequência de uma semana inteiramente pausada e pedir ajuste da meta parcial quando impossível.
5. Distinguir pausa do dia e cancelamento de uma sessão. Aplicar o limite a sessões distintas, sem contar tentativas repetidas. Para pendências acumuladas de semanas anteriores, propor seleção explícita da vaga antiga. Ela não consome uma vaga nova nem gera crédito retroativo se feita fora do prazo.
