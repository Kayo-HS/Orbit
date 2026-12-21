# Fase 04.2 • Plano de persistência local

20/12/2026 · Lume · Proposta para aprovação

## Problema, objetivo e limites
Criar o hábito “Ler”, concluir hoje, fechar o Orbit, abrir novamente e recuperar o mesmo crédito. Hoje [generateOccurrences](../../src/domain/recurrence.js) prevê obrigações e [calculateDailyProgress](../../src/domain/dailyProgress.js) recebe totais em memória. Falta guardar compromisso e realização para consultar o painel e seus lembretes.

## Escolha técnica
Seguir a [ADR-002](../decisions/ADR-002.md) com SQLite local. Memória basta para testes, mas perde o crédito ao fechar. JSON simplifica exportação, porém exige implementar substituição segura e controle de duplicatas. Um servidor acrescenta administração. Reconsiderar com vários dispositivos escrevendo juntos.

```mermaid
erDiagram
    HABITOS ||--o{ VERSOES : possui
    VERSOES ||--o{ OCORRENCIAS : origina
    OCORRENCIAS ||--o{ EVENTOS : recebe
    OPERACOES ||--o{ EVENTOS : confirma
    DIAS o|--o{ OCORRENCIAS : consolida
```

Recorte do [modelo ampliado](../architecture/database.md). Cada chave primária permite recuperar o registro por identidade.

| Tabela e chave | Consulta ou garantia |
|---|---|
| habitos · id | Obter título e arquivamento sem apagar histórico |
| versoes · id e unicidade (habito_id, inicio) | Buscar a última versão iniciada até a data. Guardar regra, horário de lembrete, pausas, exceções e folhas vigentes. O próximo início encerra a anterior |
| dias · data civil | Registrar cobertura, inclusive descanso conhecido sem ocorrências. Localizar lacunas na recuperação |
| ocorrencias · id determinístico e índice (dia, versao_id) | Consultar o plano diário. Preservar data original, dia atribuído e elegibilidade. Chave fixa por tarefa, versão, folha e data. Vaga por tarefa, versão da cota, semana e posição, com dia nulo até atribuição. Extra explícita identificada pela operação e posição, fora do plano |
| operacoes · chave única do pedido | Guardar comando normalizado e resposta para devolver o mesmo resultado em nova tentativa |
| eventos · id, unicidade (ocorrencia_id, sequencia), índice (dia_efetivo, ocorrencia_id) | Reproduzir a ordem por obrigação e consultar atividade anual. Referenciar operação e ocorrência. Correção aponta para evento da mesma ocorrência com índice único no alvo para impedir dupla invalidação |

Habilitar chaves estrangeiras por conexão. Criar hábito, versão e inclusão explícita de hoje juntos. Para concluir, iniciar transação de escrita, consultar a chave do pedido e comparar conteúdo, destino e data. Pedido igual retorna a resposta salva. Conteúdo diferente com a mesma chave gera conflito. Com chave nova, verificar pendência dentro da transação. Gravar operação, eventos e eventual atribuição da vaga e confirmar juntos. Falha na última folha desfaz tudo. Rejeitar segunda conclusão sem reabertura mesmo com chave diferente.

Reabrir o aplicativo lê o histórico. Reabrir a tarefa registra um evento e preserva crédito. Reconcluir soma atividade. Corrigir invalida uma conclusão específica. Recalcular créditos distintos por obrigação elegível, bônus distintos válidos, percentuais e cores. Preservar fatos, plano consolidado e cobertura.

Aplicar a [política temporal](../decisions/ADR-005.md). Consultar data local ao abrir, recuperar foco e antes de agir. Guardar data civil efetiva, instante UTC da ação e referência original. Trabalho de 31/12 informado em 02/01 credita dezembro. Trabalho feito em janeiro para pendência de dezembro soma atividade em janeiro. Comparar anos por intervalos civis semiabertos e cobertura conhecida. Repetir datas reutiliza identidades. Recuperar dias pulados em ordem, por versão, gravando plano e cobertura de cada dia atomicamente.

## Execução
| Etapa | Arquivos e operações | Responsável autorizado | Risco e mitigação |
|---|---|---|---|
| 1 | tests/integration/persistence.test.js e src/infrastructure/sqlite/schema.sql | A definir | Primeiro RED com base temporária fictícia, reabrir conexão e exigir o mesmo ID e um crédito |
| 2 | src/infrastructure/sqlite/repository.js e src/application/habits.js | A definir | Testar repetição e interrupção antes da confirmação. Manter SQL fora do domínio |
| 3 | tests/integration/recovery.test.js e src/infrastructure/sqlite/backup.js | A definir | Restaurar em destino isolado e verificar antes de qualquer troca |

## Validação, documentação e reversão
Exigir 53 regressões verdes e testes fictícios de reinício, falha na última folha sem gravação parcial, resposta perdida seguida de repetição, conflito de conteúdo e duas chaves concorrentes. Conferir B1, B2, H1 e M2–M9 de [aceitação](../ACCEPTANCE.md) quando aplicáveis. Reprocessar o intervalo offline duas vezes sem duplicar chaves. Distinguir dia vazio conhecido de lacuna desconhecida.

Manter base, arquivos auxiliares e backups fora do Git e da raiz pública, em área privada do usuário. Testar cópia consistente e restauração isolada com checagem de integridade, referências, IDs, créditos e totais. Simular cópia inválida e preservar o original. Para desfazer, preservar base anterior e backups, voltar ao código compatível só após validação. Reservar docs/reports/fase-04-2-execucao.md e entrada no índice.

## Aprovação
Apenas planejamento autorizado. Definir biblioteca e aprovar arquivos antes do RED. Adiar migração real, servidor, interface, sincronização, exportação e índices sem consulta demonstrada. Listas e etiquetas continuam previstas no modelo ampliado.
