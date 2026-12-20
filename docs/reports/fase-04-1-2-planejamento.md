# Fase 04.1.2 • Planejamento de recorrências

20/12/2026 · Lume · Síntese de cinco pareceres fornecidos, sem novas delegações · Planejamento concluído

## Objetivo e escopo aprovado
Confrontar a proposta complementar com o domínio e a documentação atual. Preparar o [plano](../plans/fase-04-1-2-recorrencias.md) sem implementar ou versionar.

## Alterações e evidências
Criei plano e relatório e acrescentei referências aos índices de documentação e relatórios. O motor diário recebe totais. A etapa 04.1 do [roteiro](../ROADMAP.md) prevê regras de recorrência antes da persistência da 04.2.

## Decisões e aprendizado
Nexus separa previsão, aplicação e agregação. Vault recomenda chaves estáveis e uma versão por cota. Iris exemplifica 4/4 para 5/5. Atlas propõe o primeiro RED bissexto. Argus combina reservas e reconclusão. São recomendações recebidas na proposta, sem consulta independente aos pareceres originais.

A regra E já permite duas políticas mensais e ajuste da primeira cota. R2 e R4 impedem tratar os padrões sugeridos como opções únicas. O intervalo sob demanda preserva recuperação offline com custo de recalcular. Pré-geração finita fica como alternativa se consultas anuais forem lentas.

## Validação e revisão
| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| Inspeção de RF02, RN05, regras C–F, ADRs 004–006 e [aceitação](../ACCEPTANCE.md) | Localizar restrições | M3, A2/R1, R2–R5 e H1 associados aos ciclos |
| Cenário bissexto | 28 e 29 de fevereiro e 1 de março | Proposta de teste, sem execução |
| Suíte de recorrências | Implementação autorizada | Não executada. Os 25 testes anteriores pertencem à 04.1.1 |

Exemplos fictícios. A projeção em memória não comprova gravação concorrente, recuperação de falhas ou montagem dos créditos.

## Pendências e reversão
Aguardar contrato, padrões, conflitos de reserva, transições e autorização de implementação. Para desfazer, preservar cópias, retirar somente as duas entradas novas e arquivar os dois documentos mediante autorização. Preservar a linha local da prévia.

## Versionamento
Branch observada `feat/daily-progress`. Planejamento local sem stage, commit ou push. Mensagem possível se autorizado futuramente “Planejar recorrências civis e metas semanais”.
