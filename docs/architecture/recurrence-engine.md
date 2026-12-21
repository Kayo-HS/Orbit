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

## Contrato implementado na 04.1.2

O [motor](../../src/domain/recurrence.js) recebe datas civis YYYY-MM-DD já resolvidas pela aplicação. Aritmética em UTC representa rótulos do calendário. O motor não determina qual é o dia atual. Em `generateOccurrences(rule, { start, end })`, o início entra e o fim fica de fora. Intervalo vazio retorna duas listas vazias.

| Campo de rule | Significado |
|---|---|
| id, start, type | Identificador textual da tarefa, âncora civil, modalidade once, daily, weekly, monthly, interval ou goal |
| weekdays, step | Para weekly, dias 0 a 6 a partir do domingo. Para interval, passo positivo desde start |
| missing | Para monthly, skip por padrão ou last. O dia original volta no próximo mês compatível |
| version, zone, changes | Versão e fuso opcionais. Alterações ordenadas por from inclusivo com version própria e campos alterados. A aplicação fornece a fronteira civil, sem reaplicar a versão nova ao passado |
| leaves, pauses, exclude, include | Identidades de folhas das regras fixas, pausas em intervalos semiabertos e listas de datas. Pausa ou exclusão bloqueia inclusão. Sem leaves, a tarefa é a folha |
| quota, weekStart, firstWeek | Meta semanal positiva, início semanal 1 por padrão, primeira parcial adiada (next) ou imediata (immediate). Se começar no início da semana, a cota já vale |
| initialQuota, dailyLimit, reservations | Ajuste da parcial imediata, limite de sessões distintas por dia e lista de { date, position } com posição a partir de 1. Enviar também as atribuições já confirmadas |

A saída é `{ occurrences, slots }`. Regras fixas geram uma ocorrência `{ id, date, leaf, zone }` por folha em ordem civil e depois na ordem das folhas. O ID codifica tarefa, versão, folha e data. Metas geram vagas `{ id, week, position, date }` para cada semana tocada pela consulta, inclusive posições reservadas fora do recorte diário. A data livre é null. A chave usa tarefa, versão na abertura da semana, início da semana e posição. Reunir recortes por chave. Edições de cota durante a semana só afetam a próxima. Uma semana toda pausada não gera vagas. Cota incompatível com a capacidade declarada requer ajuste explícito.

O auxiliar `chooseSlot(rule, date, action, completedIds)` propõe a atribuição sem registrar eventos. A ação padrão select usa a reserva do dia ou uma vaga livre. Com várias reservas de hoje, escolher reserved por id. Sem vaga livre, kind choice informa advance com IDs futuros elegíveis e extra. Ação advance com id mantém a chave e troca apenas a data. As ações extra, wait e cancel devolvem as vagas intactas. A aplicação deve reapresentar atribuições e IDs concluídos em cada consulta. Reconcluir usa a identidade já registrada. A confirmação, inclusive a verificação concorrente, cabe à aplicação futura.

Tipos obrigatórios incorretos podem gerar TypeError. Datas impossíveis, intervalos invertidos, conflitos de reserva e políticas incompatíveis geram RangeError. Fornecer versões da mesma família, mantendo tarefa e âncora. Fornecer reservas e início semanal no nível da regra. Transições de início semanal, mudanças entre meta e série fixa e datas repetidas ou puladas em viagens exigem reconciliação externa. Até haver política, não inferir datas faltantes. Preservar dias consolidados e aplicar o fuso informado só a partir da próxima data civil acordada. Ver [plano atualizado](../plans/fase-04-1-2-recorrencias.md).

## Atualização 04.1.3

A [política aprovada](../decisions/ADR-005.md) resolve a pendência de viagens acima. Repetir uma data reutiliza IDs. Recuperar datas puladas aplica as regras de cada dia sem abonar faltas. A aplicação consultará o calendário local ao abrir, recuperar foco e antes de uma ação. A consolidação e o registro de data efetiva, instante UTC e compromisso original são requisitos futuros. Hoje o motor recebe datas e reproduz chaves quando recebe as mesmas versões. Não criar uma versão de hábito só por mudar de fuso, pois isso mudaria as chaves.
