# Estatísticas • Como explicar a cor de cada dia

P é a quantidade de ocorrências planejadas elegíveis do dia, incluindo vagas flexíveis atribuídas. C conta quantas dessas ocorrências possuem crédito válido, uma vez por identidade. B conta ocorrências extras distintas concluídas. A conta todos os eventos de conclusão válidos no dia efetivo, inclusive reconclusões. A pode superar C + B.

Para P positivo, progresso = C / P. Arredondar apenas para exibição. Comparar inteiros para decidir o dourado. Rejeitar C maior que P em vez de esconder o erro. Um dia sem dados confiáveis fica indisponível.

| Caso | P | C | B | Progresso | Estado |
|---|---:|---:|---:|---:|---|
| Segunda | 4 | 1 | 0 | 25% | partial |
| Terça | 5 | 1 | 0 | 20% | partial |
| Duas pendências excluídas | 4 | 2 | 0 | 50% | partial |
| Uma sessão livre após 2 de 4 | 5 | 3 | 0 | 60% | partial |
| Extras com pendência | 4 | 3 | 2 | 75% | partial |
| Quatro cumpridas e uma reconclusão | 4 | 4 | 0 | 100% | complete |
| Planejamento completo e uma extra | 4 | 4 | 1 | 100% | golden |
| Só extras | 0 | 0 | 2 | null | active_rest |
| Descanso | 0 | 0 | 0 | null | rest |
| Plano em aberto sem crédito | 3 | 0 | 0 | 0% | empty |

Tratar datas futuras antes de calcular o cumprimento. Mostrar o plano previsto com estilo neutro. A ausência de uma chave histórica não prova descanso.

## Painel anual e comparação

- **Cumprimento ponderado proposto** = soma de C dividida pela soma de P nos dias conhecidos até o corte. Segunda e terça da tabela somam 2/9, ou 22,22%. A média simples seria 22,5% e daria o mesmo peso a dias de cargas diferentes. Sem denominador exibir “sem plano”.
- **Dias ativos** contam datas distintas com A positivo. Dias dourados são subconjunto de dias com plano completo. Se a interface somar categorias exclusivas, separar complete e golden. Exibir extras e total de eventos em indicadores próprios.
- **Sequência por hábito** percorre apenas oportunidades vencidas e cumpridas, pulando descanso e pausa. Uma falta vencida interrompe a sequência. Hoje ainda em aberto não a quebra. Metas livres formam sequência em semanas, evitando escolher dias arbitrários.
- **Comparação** usa anos civis e o mesmo corte de mês e dia. Para 29/02 usar 28/02 em ano comum e informar a diferença. Mostrar diferença de taxas em pontos percentuais. Identificar períodos incompletos e evitar comparar lacunas como zeros.
- **Retroatividade** recalcula dia efetivo, semana, sequência posterior e ambos os anos envolvidos quando o registro cruza dezembro. Exemplo de teste — conclusão de 31/12 informada em 02/01 pertence ao histórico de dezembro.

## Cobertura e precedência • proposta 03.1.1

1. Data futura recebe future. Data anterior ao início ou com cobertura insuficiente recebe unknown. Ambas ficam sem percentual e fora dos denominadores. Um mês sem evidência não equivale a um mês de faltas.
2. Em dia conhecido sem plano, usar active_rest quando A for positivo, inclusive por atraso ou reconclusão sem bônus. Caso contrário usar rest. Ambos preservam descansos previstos.
3. Com plano, calcular créditos distintos válidos. Usar golden se C=P e B>0, complete se C=P e B=0, empty se C=0, partial nos outros casos. Atrasos reais só aumentam A no dia da execução. Reabertura não invalida evento. Correção pode retirar o dourado se remover o único bônus válido.
4. Na comparação anual exibir dias conhecidos sobre dias decorridos. Propor comparar apenas pares de mês e dia conhecidos em ambos os anos, exibindo cobertura e totais brutos separadamente. Excluir dia sem par, como 29/02, da diferença comparativa. Sem pares suficientes para calcular as duas taxas, omitir a diferença. Uma lacuna interrompe a comprovação de sequência e deve aparecer como incerteza.

Exemplo: se o acompanhamento começou em julho, comparar julho a dezembro entre dois anos fechados com dados nesse intervalo. Não imputar zero de janeiro a junho.
