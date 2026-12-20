# Regras de negócio

## Decisões de produto

| Regra | Efeito observável |
|---|---|
| R01 • Unidade | Uma tarefa sem filhos conta por si. Com subtarefas, contam apenas as folhas. O agrupador não concede crédito adicional. |
| R02 • Agenda | Cada tarefa define repetição e política de pendências. Dias de descanso programados preservam a sequência do hábito. |
| R03 • Planejamento | Excluir ou ocultar pendências de um dia já planejado mantém o denominador. Alterações futuras preservam o passado. |
| R04 • Flexibilidade | Uma sessão semanal livre contribui para a meta semanal e para o dia da execução. É possível agendar sessões antecipadamente. |
| R05 • Histórico | Uma nova conclusão após reabrir registra outra atividade. A conclusão anterior permanece. Permitir registro retroativo. |
| R06 • Intensidade | Cada ocorrência planejada elegível vale uma fração igual do dia. Cumprimento vai de zero a 100%. |
| R07 • Golden Day | Exige plano com pelo menos uma unidade, todas cumpridas e pelo menos uma atividade extra concluída. Extras não cobrem pendências. |
| R08 • Integração | O calendário QML apenas exibe o progresso do Orbit. A agenda própria de lembretes mantém suas funções. |

## Decisões A–F aprovadas • edição 03.1.1

| Decisão | Regra | Por quê |
|---|---|---|
| A • Organização | Um projeto contém listas. Cada tarefa pertence a no máximo uma lista e pode ter várias etiquetas. | Uma lista indica onde trabalhar. Etiquetas oferecem classificação transversal sem duplicar o total. |
| B • Hierarquia | O pai mostra a fração de folhas concluídas e fecha automaticamente quando todas fecham. Reabrir uma folha reabre o pai. Fechar o pai manualmente exige confirmar o conjunto de pendentes. | A confirmação evita marcar trabalho por engano. O pai nunca gera crédito adicional. |
| C • Plano | Consolidar à meia-noite local, inclusive ao recuperar dias offline. Acrescentar compromissos explícitos de hoje. Extras não aumentam o plano. Excluir preserva a obrigação. Nova árvore entra amanhã e alterações de recorrência são prospectivas. | O progresso de ontem permanece explicável. |
| D • Atraso | Fazer terça o que venceu segunda encerra a pendência e soma atividade na terça, sem crédito de segunda nem bônus automático. Informar terça uma execução real de segunda credita segunda. | A data do trabalho mede cumprimento. A data de registro permite auditoria. |
| E • Calendário | Semana configurável, segunda por padrão. Primeira cota ajustável. Permitir pular mês curto ou usar último dia. Configurar por hábito se aceita várias sessões por dia. Pausas programadas preservam sequências. Manter datas civis históricas ao mudar o fuso. | Rotinas diferentes exigem escolhas explícitas. |
| F • Crédito | Reabrir preserva conclusões válidas e o dourado. Reconcluir soma atividade. Corrigir um registro inválido exige uma ação separada que recalcula créditos, bônus, dias dourados e sequências afetadas. | Repetir uma atividade e corrigir um engano têm efeitos diferentes. |

## Aplicação nos casos de borda

Cada vaga semanal livre realizada acrescenta uma unidade ao plano e outra ao cumprido no dia efetivo. Reservar antes cria apenas um compromisso para o dia escolhido. Realizar essa reserva não duplica o plano. Além da cota, exigir classificação explícita como extra. Reabrir uma vaga preserva sua identidade.

Propostas de detalhe para validar com exemplos antes de programar: remover da lista conserva a tarefa no projeto, arquivar lista só a oculta da navegação e a pontualidade usa o fim do dia civil mesmo com horário definido. Para os demais casos, consultar [recorrências](architecture/recurrence-engine.md) e [estatísticas](architecture/statistics-engine.md).
