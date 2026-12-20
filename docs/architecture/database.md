# Modelo relacional proposto • SQLite

Uma tarefa descreve a intenção. Uma ocorrência identifica uma obrigação concreta. Um evento registra o que aconteceu. Separar esses objetos permite editar a rotina sem reconstruir o passado com a configuração de hoje.

```mermaid
erDiagram
    PROJECTS o|--o{ TASKS : agrupa
    TASKS o|--o{ TASKS : contem
    TASKS ||--o{ RULE_VERSIONS : configura
    RULE_VERSIONS ||--o{ EXCEPTIONS : ajusta
    RULE_VERSIONS ||--o{ OCCURRENCES : gera
    OCCURRENCES ||--o{ EVENTS : registra
    PROJECTS {
        text id PK
        text name
    }
    TASKS {
        text id PK
        text project_id FK
        text parent_id FK
        text title
        text archived_at
    }
    RULE_VERSIONS {
        text id PK
        text task_id FK
        date valid_from
        date valid_until
        text frequency
        text config_json
        text missed_policy
        text timezone
    }
    EXCEPTIONS {
        text id PK
        text rule_id FK
        date local_day
        text kind
    }
    OCCURRENCES {
        text id PK
        text rule_id FK
        text slot_key UK
        date planned_day
        date due_day
        text kind
        text state
        boolean eligible
    }
    EVENTS {
        text id PK
        text occurrence_id FK
        text operation_key FK
        text kind
        text occurred_at
        date local_day
        text recorded_at
    }
```

## Contratos e integridade

- Ativar chaves estrangeiras por conexão. Usar IDs estáveis, impedir ciclos entre pai e filhos e restringir remoção física com dependentes. Guardar datas civis em texto ISO e indicadores como 0 ou 1. Validar datas reais.
- Cada tarefa tem uma versão inclusive para execução única ou extra. Validar config_json por frequência. Intervalos positivos, dias válidos e vigências sem sobreposição. Uma exceção por versão, data e escopo (dia inteiro ou chave da vaga). Preservar versões históricas.
- slot_key identifica tarefa, período e vaga de maneira determinística. planned_day fixa o dia creditado. Pode ficar vazio para vaga semanal livre até sua atribuição. due_day guia a lista operacional e pode mudar. eligible congela se era uma folha contabilizável. kind distingue plano, flexível e extra.
- Eventos de criação, conclusão, reabertura, cancelamento e reagendamento preservam a ordem por ocorrência com número sequencial único adicional. Para correções, prever referência ao evento corrigido. occurred_at guarda o instante real quando conhecido, local_day o dia declarado e recorded_at o instante de registro UTC. Evitar inventar horários antigos.
- operation_key impede gravar duas vezes uma requisição repetida. Rejeitar reutilização com conteúdo diferente. Uma nova conclusão requer reabertura e uma nova chave. Atualizar evento, estado e revisão na mesma transação.
- Indexar ocorrências por dia planejado e eventos por ocorrência e dia local. Manter metadados de versão do esquema e revisões de exportação. O diagrama mostra as entidades centrais e omite esses metadados auxiliares.

## Extensão do modelo • edição 03.1.1

O diagrama acima apresenta a base. Usar parent_id de TASKS apenas como projeção atual caso seja mantido. A estrutura válida em cada dia vem das versões abaixo. Os campos de EVENTS e EXCEPTIONS aqui complementam a mesma tabela do primeiro diagrama.

```mermaid
erDiagram
    PROJECTS ||--o{ LISTS : organiza
    LISTS o|--o{ TASK_VERSIONS : classifica
    TASKS ||--|{ TASK_VERSIONS : possui
    TASKS o|--o{ TASK_VERSIONS : agrupa
    TASKS ||--o{ TASK_TAGS : recebe
    TAGS ||--o{ TASK_TAGS : identifica
    TASK_VERSIONS ||--o{ OCCURRENCES : fundamenta
    OPERATIONS ||--o{ EVENTS : produz
    EVENTS o|--o| EVENTS : corrige
    LISTS {
        text id PK
        text project_id FK
        text name
        text archived_at
    }
    TASK_VERSIONS {
        text id PK
        text task_id FK
        text parent_id FK
        text project_id FK
        text list_id FK
        text title
        date valid_from
        date valid_until
    }
    TASK_TAGS {
        text task_id PK,FK
        text tag_id PK,FK
    }
    TAGS {
        text id PK
        text name
    }
    OPERATIONS {
        text operation_key PK
        text canonical_request
        text result
    }
    EVENTS {
        text operation_key FK
        int sequence_no
        text corrected_event_id FK
    }
    OCCURRENCES {
        text task_version_id FK
    }
    EXCEPTIONS {
        text scope_key
    }
    DAY_COVERAGE {
        date local_day PK
        text timezone
        text quality
        text reason
    }
    SYNC_STATE {
        text generation PK
        int revision
        int published_revision
        date processed_through
    }
```

### Invariantes propostos

- A lista precisa pertencer ao projeto da versão. Impedir ciclos em cada intervalo vigente. Fechar a versão anterior sem apagar seu conteúdo. Incorporar descrição, prioridade e horário quando presentes. Configurar política de mês curto, limite diário e cota inicial na versão de regra.
- Na consolidação, gravar obrigações, versão da árvore, elegibilidade, cobertura e avanço do processamento juntos. Um dia conhecido sem obrigações comprova descanso. Dia sem evidência ou com lacuna recebe qualidade desconhecida e motivo. A data de início do acompanhamento delimita o primeiro período observável.
- Uma operação pode gerar vários eventos. A chave é única em OPERATIONS. Comparar tipo, destino, argumentos normalizados, data efetiva e conjunto confirmado de folhas. Repetir a mesma solicitação devolve o resultado salvo. Conteúdo diferente com a mesma chave gera conflito. Conferir se as pendências mudaram antes de confirmar o lote.
- Exigir unicidade por ocorrência e sequência. Uma correção referencia um evento anterior da mesma ocorrência e só o invalida uma vez. Recalcular com os eventos válidos remanescentes. Reabrir preserva o crédito. Um erro em qualquer folha desfaz a operação inteira.
- Uma geração ativa por base. Publicação pendente quando a revisão publicada estiver ausente ou atrasada. Em restauração iniciar geração nova e invalidar a publicação anterior.

## Início e recuperação

O responsável pelo projeto confirmou que o SiteTarefas está sem uso e sem dados. Inicializar o Orbit vazio, sem importar localStorage ou fabricar registros anteriores. A confirmação dispensa um conversor legado. Não autoriza excluir arquivos. Para dados futuros do Orbit, validar backup em base isolada, conferir integridade, IDs e totais antes da troca, manter a base anterior recuperável e executar o [protocolo de restauração](quickshell-integration.md).
