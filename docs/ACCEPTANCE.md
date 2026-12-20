# Roteiro de aceitação • 03.1.1

Cenários de mesa para a futura suíte. Usar dados fictícios, relógio e fuso controlados. Cada linha é independente.

| ID | Preparação e ação | Resultado esperado |
|---|---|---|
| A1 | Mover uma tarefa com duas etiquetas entre listas do mesmo projeto | Um único item no total. Rejeitar lista de outro projeto sem transferência explícita. |
| A2/R1 | Apenas um de dois perfis idênticos consulta abril antes de ambos trocarem diária por semanal | Mesmos planos em abril. Reserva explícita conflitante exige decisão. |
| B1 | 4/4 e uma extra. Reabrir, reconcluir e depois corrigir o único bônus | Dourado até a correção. Depois complete, quatro créditos e cinco conclusões válidas. |
| B2 | Comparar trabalho de 31/12 registrado em 02/01 com tarefa de 31/12 feita em 02/01 | Primeiro credita dezembro. Segundo soma atividade em janeiro, sem bônus. |
| B3 | Domingo livre com uma reconclusão | P=C=B=0, A=1, active_rest e percentual ausente. |
| M1 | Corrigir um evento e tentar corrigi-lo novamente com outra chave | Uma única invalidação. Ordem preservada e segunda correção rejeitada. |
| M2 | Fechar pai com três folhas, uma já concluída. Simular falha na última | Falha preserva 1/3. Sucesso soma duas. Repetir chave devolve resultado. Alterar argumentos gera conflito. |
| M3 | Reservar duas sessões permitidas na terça e cancelar uma antes da consolidação | Só a vaga escolhida é afetada. Com limite diário de uma, rejeitar a segunda reserva. |
| R2 | Começar sexta com meta três, domingo pausado e limite diário um | Permitir cota inicial dois. Semana seguinte volta a três. Pausa integral preserva sequência. |
| R3 | Uma vaga vencida acumulada e três novas | Selecionar a antiga deixa três novas disponíveis. |
| R4 | Repetir dia 31 em fevereiro de 2027 e 2028 | Pular ambos ou usar 28 e 29 conforme política. Março mantém dia 31. |
| R5 | Alterar fuso e início da semana após consolidar domingo | Domingo permanece intacto. Nova semana sem duplicação de vagas. |
| H1 | Segunda offline com uma folha. Terça abrir e criar três filhas. Interromper consolidação e reiniciar | Segunda e terça mantêm uma unidade cada. Quarta passa a três se diárias. Sem duplicatas. |
| H2 | Instalar em julho e comparar com ano completo | Janeiro a junho desconhecidos. Mostrar cobertura e comparar pares disponíveis. |
| Q1 | Publicação A/42. Restaurar B/30, falhar exportação e reiniciar | Painel indica pendência até publicar B/30. Aceitar B/30. Impedir sobrescrita por A/43 atrasada. |
| D01/D02 | Abrir painel e simular leitura inválida | Inicialização verificável. Falha visível, sem envio acidental pela URL e sem sobrescrever dados. |

## Fundação 04.0 • Cenários adicionais

Cada cenário é independente. O conteúdo de uma solicitação inclui tipo, destino, argumentos normalizados, data efetiva e folhas confirmadas, quando aplicável. Ver [invariantes propostos](architecture/database.md) e [regra F](BUSINESS_RULES.md).

| ID | Preparação e ação | Resultado esperado |
|---|---|---|
| M4 | Enviar simultaneamente duas conclusões no prazo da mesma obrigação elegível de hoje, pendente e sem crédito, com chave e conteúdo iguais | Ambas obtêm o mesmo resultado confirmado. Uma operação, um evento de conclusão, um crédito e um único avanço de revisão. |
| M5 | Após concluir uma obrigação, reutilizar a chave para outra obrigação | Conflito. Preservar o resultado original, a segunda pendência, os eventos e a revisão. |
| M6 | Em B1 após reconcluir, interromper a correção da extra entre inserir o evento e atualizar a revisão, antes de confirmar. Reabrir a aplicação | Preservar a revisão e o dourado com quatro créditos, um bônus e seis conclusões válidas. Nenhuma invalidação nem sucesso parcial. |
| M7 | Confirmar a correção de B1, perder a resposta e reenviar a mesma chave e conteúdo | Devolver o resultado salvo sem nova gravação ou avanço de revisão. Manter quatro créditos, zero bônus e cinco conclusões válidas. |
| M8 | Após corrigir a extra de B1, enviar nova chave para invalidar a mesma conclusão | Rejeitar conforme M1. Manter uma única invalidação, a revisão e o estado complete com cinco conclusões válidas. |
| M9 | Concluir simultaneamente no prazo a mesma obrigação elegível de hoje, pendente e sem crédito, com chaves distintas, sem reabertura | Apenas uma conclusão tem sucesso. Rejeitar a outra sem efeito adicional. Um evento de conclusão, um crédito e um avanço de revisão. |
| UI1 | Na mesma geração, exibir a revisão 12 após corrigir a extra de B1 e depois receber a resposta atrasada da revisão 11, ainda dourada | Manter a revisão 12, complete, 100%, zero bônus e cinco conclusões válidas. |
| UI2 | Em B1, reabrir uma obrigação e recarregar o painel antes de reconcluir | Exibir a pendência e o texto Golden Day com 100%, quatro créditos, um bônus e cinco conclusões válidas. |
