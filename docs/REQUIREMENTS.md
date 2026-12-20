# Requisitos e critérios de aceitação

Os critérios descrevem o produto pretendido. A coluna final indica como verificar cada entrega futura com dados fictícios.

| ID | Capacidade | Verificação |
|---|---|---|
| RF01 | Organizar projetos, tarefas, listas e subtarefas | Criar, editar, listar, concluir, reabrir e arquivar. Três folhas cumpridas geram três créditos mesmo ao fechar a tarefa principal. |
| RF02 | Configurar recorrências por tarefa | Conferir datas para execução única, diária, semanal, mensal, intervalo de dias e meta semanal livre ou agendada. |
| RF03 | Escolher o tratamento de pendências | Duas tarefas perdidas no mesmo dia podem acumular ou encerrar independentemente. |
| RF04 | Manter a memória do planejamento | Excluir duas pendências após cumprir duas de quatro mantém 50%. Alterar a rotina futura preserva a contagem anterior. |
| RF05 | Registrar e corrigir atividade | Registrar ontem hoje conserva as duas datas. Reabrir e concluir outra vez preserva ambos os eventos. |
| RF06 | Consultar o painel anual | Alternar anos, comparar períodos, inspecionar um dia, ver sequência, cumprimento, extras e dias dourados. |
| RF07 | Consultar calendário e listas | Alternar ano, mês, semana e dia. Filtrar atrasadas preservando a lista de concluídas. |
| RF08 | Reconhecer esforço extra | Conferir os casos de Golden Day na [tabela de exemplos](architecture/statistics-engine.md). |
| RF09 | Integrar Quickshell opcionalmente | Comparar uma semana nas duas telas. Lembretes e clima continuam disponíveis. A grade não edita tarefas Orbit. |

## Critérios técnicos propostos

| ID | Qualidade | Ensaio de aceitação |
|---|---|---|
| RN01 | Autonomia | Desconectar a internet, iniciar localmente sem Quickshell, concluir e conferir após reiniciar. |
| RN02 | Integridade | Simular falha de leitura, escrita e restauração. Preservar o original e mostrar erro sem anunciar sucesso. |
| RN03 | Privacidade | Verificar escuta apenas em loopback, rejeição de origens externas nas escritas e ausência de dados pessoais no Git e de títulos no JSON. |
| RN04 | Acessibilidade | Concluir pelo teclado, verificar foco após fechar modal e ler percentual e estado sem depender da cor. |
| RN05 | Reprodutibilidade | Reprocessar a mesma semana duas vezes com relógio controlado e comparar os resultados e IDs. |
| RN06 | Recuperação | Restaurar backup em destino isolado e conferir IDs, datas, contagens e histórico antes de trocar a base ativa. |

## Critérios adicionais da edição 03.1.1

| ID | Ensaio |
|---|---|
| RF10 | Mover tarefa entre listas mantendo várias etiquetas. Cada folha conserva um único crédito. |
| RF11 | Cancelar confirmação do pai mantém todas as folhas. Confirmar altera somente as pendentes em uma transação. |
| RF12 | Comparar atraso, retroatividade, reabertura e correção pelos exemplos do [roteiro](ACCEPTANCE.md). |
| RN07 | Interromper a consolidação, reiniciar e verificar vigências, progresso e lacunas. |
| RN08 | Restaurar revisão inferior à publicada. A geração restaurada deve substituir a anterior após recuperação da exportação. |
