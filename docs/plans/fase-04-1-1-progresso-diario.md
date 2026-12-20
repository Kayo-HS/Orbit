# Fase 04.1.1 • Plano do motor de progresso diário

19/12/2026 · Lume · contrato proposto para avaliação antes do RED

## Problema, objetivo e limites

Hoje há exemplos em [Estatísticas](../architecture/statistics-engine.md) e um teste de configuração em `tests/foundation.test.js`. O diretório `src/domain/` contém apenas .gitkeep. Ainda não há função para distinguir uma lacuna histórica de um domingo de descanso. Ambos podem chegar sem eventos. Só no domingo conhecido há evidência de que o plano foi zero.

O objetivo é fixar o significado de uma chamada para um dia civil. As [regras R01–R07 e decisões A–F](../BUSINESS_RULES.md) e as ADRs aprovadas [006](../decisions/ADR-006.md), [007](../decisions/ADR-007.md) e [008](../decisions/ADR-008.md) sustentam o denominador histórico, a razão por folha e o dourado. A precedência publicada em Estatísticas é proposta. A representação de cobertura, as validações e os erros abaixo também dependem de aprovação.

## Escolha técnica

Recomendo uma função pura, ou seja, o resultado depende exclusivamente dos dados recebidos. Para a mesma terça-feira, abrir o calendário amanhã não pode mudar o cálculo por uma leitura interna do relógio.

`calculateDailyProgress({ planned, completed, bonus, activity, coverage, isFuture }) → { progress, status }`

Hoje o fluxo existe em documentos. No fluxo proposto, a aplicação resolve data civil e cobertura. A agregação anterior à chamada preserva o plano, identifica folhas e vagas, elimina créditos duplicados e aplica correções pela data efetiva. O motor valida totais e classifica. Painel e exportador recebem o mesmo resultado. Apenas a apresentação arredonda. A [integração proposta](../architecture/quickshell-integration.md) exporta dias conhecidos até o corte, sem exigir persistência dos oito estados.

| Entrada | Tipo e responsabilidade |
|---|---|
| planned (P) | number. Obrigações elegíveis, inclusive vagas atribuídas. Ocultar uma pendência não remove a obrigação. |
| completed (C) | number. Ocorrências de P com crédito válido, uma vez por identidade. O pai não acrescenta crédito. |
| bonus (B) | number. Extras distintas concluídas e válidas. Uma vaga livre dentro da cota aumenta P e C, sem gerar B. |
| activity (A) | number. Eventos válidos de conclusão no dia efetivo, incluindo reconclusões e atrasos. |
| coverage | string obrigatória, `known` ou `unknown`. A segunda inclui o período anterior ao acompanhamento e lacunas. |
| isFuture | boolean obrigatório. A aplicação compara a data civil com hoje no fuso pertinente. Hoje é false. |

Retornar um objeto novo com exatamente dois campos. `progress` é number finito em [0,1] ou null. `status` é uma das oito strings da tabela. Null indica taxa inaplicável ou indisponível. Zero indica plano positivo sem crédito.

### Validação antes da classificação

1. Aceitar um objeto de dados simples com campos próprios. Rejeitar ausência do argumento, null, arrays e tipos incorretos com `TypeError`. Exigir ambos os controles. Exigir os quatro contadores para known com isFuture=false. Nos demais casos permitir omissões, inclusive de todos os contadores. Um campo presente com undefined ou null é inválido. Ignorar propriedades adicionais sem copiá-las.
2. Sem conversão implícita. Usar `TypeError` para ausência obrigatória ou tipo errado. Usar `RangeError` para string de cobertura fora do conjunto e números fora do intervalo de inteiros seguros de 0 a M = Number.MAX_SAFE_INTEGER. Aceitar −0 como zero e devolver zero positivo. Nunca truncar, limitar ou preencher lacunas. Validar forma e tipos antes de faixas e relações. Testar a classe do erro sem fixar a redação.
3. Mesmo com cobertura insuficiente, validar os valores fornecidos. Quando os operandos existirem, exigir C ≤ P, C ≤ A e B ≤ A. Com C, B e A presentes exigir B ≤ A − C. Com C e B presentes sem A exigir B ≤ M − C, pois nenhuma atividade representável comportaria soma maior. A subtração evita somas fora da faixa segura. No futuro aceitar previsão P e somente zeros ou ausência em C, B e A. Um erro prevalece sobre qualquer estado.
4. Essa relação pressupõe que cada crédito e cada extra exigem eventos distintos no mesmo dia. Em [M2](../ACCEPTANCE.md), fechar duas folhas pendentes em uma operação deve contar duas conclusões. Confirmar a unidade de A antes do RED. Se o produto contar um clique coletivo como um evento, retirar essa restrição e rever os casos associados. Totais isolados não provam identidade, classificação de extras ou elegibilidade.

### Estados em ordem de decisão

Aplicar a primeira linha satisfeita após validar. Só dividir nos quatro últimos casos.

| Condição | status | progress |
|---|---|---|
| isFuture, qualquer cobertura | future | null |
| coverage = unknown | unknown | null |
| P = 0 e A = 0 | rest | null |
| P = 0 e A > 0 | active_rest | null |
| P > 0 e C = 0 | empty | 0 |
| 0 < C < P | partial | C/P |
| P > 0, C = P e B = 0 | complete | 1 |
| P > 0, C = P e B > 0 | golden | 1 |

Comparar inteiros para classificar. Um dia com 999 de 1000 obrigações pode aparecer como 100% após formatação e continua parcial. Atividade sem crédito é possível. Fazer na terça uma tarefa vencida na segunda aumenta A na terça. Informar na terça que o trabalho ocorreu na segunda afeta a segunda.

### Alternativas e critérios

| Escolha | Benefício e custo | Risco e condição para reconsiderar |
|---|---|---|
| Manter apenas exemplos | Nenhum código a manter, sem verificação compartilhada | Painel e exportador podem divergir. Serve enquanto as regras estiverem em discussão. |
| Seis campos e função pura, recomendada | Uma regra verificável, com custo de validar combinações | Exige agregação confiável. Rever se a função precisar explicar identidades individuais. |
| Um campo known, unknown ou future | Menos combinações e validações | Perde a prova local de precedência. Preferível se um serviço único já resolver o calendário. |
| Indicadores de presença de A e B | Bastam para escolher estados, contrato menor | Perde validação quantitativa. Usar se a origem garantir consistência. Sem A, descanso e reconclusão se confundem. Sem B, 4/4 com cinco eventos é ambíguo. |
| Exigir ausência de totais em lacunas | Menos combinações parciais | Descarta evidência disponível. Preferível se a origem nunca fornecer dados incompletos. |
| Receber eventos brutos | Permite auditar identidades | Acopla classificação a recorrência e correções. Preferível em um agregador separado quando houver eventos. |

## Matriz unitária proposta

Cada tupla usa (P,C,B,A). Salvo indicação, usar known e false. Cada seta separa chamadas independentes. Conferir ambos os campos e a ausência de campos extras. Os exemplos de evolução testam as respostas aos totais, sem comprovar a montagem deles.

| ID | Entrada ou variação | Resultado esperado (progress, status) |
|---|---|---|
| T01 | unknown, false, sem totais ou com quatro zeros ou apenas P=3 | null, unknown em todos, inclusive hoje |
| T02 | true com unknown sem totais ou known com P=3 e demais zeros | null, future nos dois |
| T03 | (0,0,0,0) | null, rest |
| T04 | (0,0,0,1) e (0,0,2,2) | null, active_rest mesmo sem bônus ou só com extras |
| T05 | (3,0,0,0) e (3,0,1,1) | 0, empty em ambos |
| T06 | (4,1,0,1) e (5,1,0,1) | 0,25 e 0,20, partial |
| T07 | (4,2,0,2) após ocultação → (5,3,0,3) com vaga livre | 0,5 → 0,6, partial |
| T08 | (4,3,2,5) | 0,75, partial apesar de duas extras |
| T09 | (1,1,0,1) e (4,4,0,5) | 1, complete mesmo com reconclusão |
| T10 | (4,4,1,5) → repetir após reabrir → (4,4,1,6) → (4,4,0,5) | 1 sempre, golden nas três primeiras e complete após correção da extra (B1) |
| T11 | (3,1,0,1), (999,998,0,998), (M,M−1,1,M) | 1/3, 998/999 e (M−1)/M na precisão nativa, sempre partial |
| T12 | (M,M,0,M), (0,0,M,M), (1,−0,0,0) | 1 complete, null active_rest, +0 empty |
| T13 | B2, dezembro e janeiro para registro tardio (1,1,0,1) e (0,0,0,0), depois atraso real (1,0,0,0) e (0,0,0,1) | 1 complete e null rest, depois 0 empty e null active_rest |
| E01 | Argumento ausente, null, array, primitivo, cada chave obrigatória ausente ou herdada | TypeError por variante |
| E02 | Cada contador com string numérica, boolean, bigint, null ou undefined. isFuture=1, coverage=false | TypeError, inclusive contador opcional presente |
| E03 | Cada contador com −1, 0,5, NaN, ±Infinity ou M+1. coverage="partial" | RangeError por variante |
| E04 | (0,1,0,1), (2,3,0,3), (2,2,0,1), (0,0,2,1), (2,1,1,1), (M,M,1,M) | RangeError por relação impossível |
| E05 | true com A=1 isolado, C=1 isolado ou B=1 isolado. unknown com P=0 e C=1, ou C=M e B=1 sem A | RangeError antes do estado |
| Q01 | Congelar T08 e E04, comparar campos antes e depois, repetir com metadado adicional | Mesma resposta ou erro, entrada intacta, metadado ignorado |
| Q02 | Executar T10 inicial → T03 → cópia de T10 inicial. Alterar a primeira saída antes de repetir | Objetos independentes e resultados equivalentes para entradas iguais |
| Q03 | Inspecionar dependências e observar chamadas com relógio, aleatoriedade, console e E/S monitorados em isolamento | Nenhuma leitura ambiental, gravação ou log, inclusive em erro. Restaurar observadores ao terminar. |

## Execução futura por ciclos TDD

| Etapa | Arquivos e operações | Responsável autorizado | Risco e mitigação |
|---|---|---|---|
| Preparação atual | Branch, este plano, relatório e índice | Lume com Atlas e Argus em leitura | Evitar assumir aprovações. Parar antes do RED. |
| 1 | T06, começar por 1/4 e depois variar P | A designar | Evitar constante que passe só no primeiro exemplo |
| 2 | T05, T09 e T08, um limite por vez | A designar | Distinguir crédito de volume |
| 3 | T10 e T07 | A designar | Separar bônus, correções e vagas |
| 4 | T03 e T04 | A designar | Impedir divisão por zero |
| 5 | T01, T02 e T13 | A designar | Provar precedência e lacunas |
| 6 | E01–E05 por classe de falha | A designar | Validar antes de classificar |
| 7 | T11, T12 e Q01–Q03 | A designar | Proteger precisão e independência entre chamadas |

Após autorização, caminhos sugeridos são `tests/domain/dailyProgress.test.js` e `src/domain/dailyProgress.js`. Em cada passo, RED significa adicionar um exemplo e observar a falha esperada. Uma falha de importação só comprova que falta o módulo. Confirmar a falha comportamental com a assinatura mínima antes de implementar a regra. GREEN significa escrever o mínimo para passar. Em REFACTOR, remover duplicação mantendo a suíte verde. Se o caso novo já passar, registrar cobertura adicional sem inventar uma falha.

## Validação, documentação e reversão

Na execução futura, usar `node --test tests/domain/dailyProgress.test.js` e `npm test`. Exigir resultados previstos para todos os casos, oito estados cobertos, nenhuma regressão e revisão de efeitos colaterais. Registrar evidências de cada ciclo na atividade autorizada. Nesta etapa basta validar base Git, escopo, links e formatação do [relatório](../reports/fase-04-1-1-analise-contrato.md), plano e [índice](../reports/README.md). Para desfazer, preservar cópias, reverter apenas a nova linha e retirar os dois documentos mediante autorização. Voltar à main com trabalho preservado. Nenhum dado de usuário é migrado.

## Aprovação

O orquestrador autorizou apenas preparação, análise e planejamento. Avaliar especialmente os eventos por folha, os campos opcionais, a rejeição de eventos futuros e a política de erros. Aguardar autorização explícita para iniciar RED. Sem instalação, configuração, commit ou push.

## Atualização de 20/12/2026 · conclusão

O orquestrador aprovou o modo híbrido, o contrato e os sete ciclos por TDD, as ADRs 002–005, 009 e a criação da [011](../decisions/ADR-011.md). Cada folha concluída soma uma atividade. Lume implementou e testou o domínio com Atlas e Argus em leitura. Os 24 testes de domínio passaram, incluindo B1 e B2 por totais. Consulte o [relatório](../reports/fase-04-1-1-motor-progresso.md). Integrações, commit e push ficaram fora da execução.
