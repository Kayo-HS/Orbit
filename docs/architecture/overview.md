# Arquitetura proposta • Aplicação local modular

O diagnóstico estático da Fase 02 descreve três entradas web. A candidata de referência é index.html com src/. Preservar main.html, listTask e files (2) até verificar uso e dados. O diagnóstico aponta incompatibilidade entre data-view-id e o HTML (D01) e risco de sobrescrever uma coleção ilegível ao tratá-la como vazia (D02). Ambos aguardam reprodução em ambiente isolado.

## Fluxo de uma conclusão

```mermaid
flowchart TD
    Web[Painel web] -->|HTTP local| API[Servidor Node.js]
    API --> App[Serviço de tarefas]
    App --> Rules[Domínio e recorrência]
    App --> Repo[Repositório]
    Repo --> DB[(SQLite)]
    DB --> Query[Consulta de ocorrências e eventos]
    Query --> Stats[Estatísticas]
    Stats -->|Resposta da API| Web
    Stats --> Export[Exportador opcional]
    Export --> File[activity.json]
    File --> QML[Quickshell]
```

As setas mostram fluxo de execução e dados. O domínio recebe datas e registros simples. O servidor conecta o domínio ao relógio e ao repositório. Essa separação permite testar uma virada de ano sem abrir navegador ou alterar o relógio da máquina.

```mermaid
sequenceDiagram
    participant W as Web
    participant S as Aplicação
    participant B as SQLite
    participant E as Exportador
    W->>S: Concluir ocorrência com chave de operação
    S->>B: Gravar evento, estado e revisão em transação
    B-->>S: Confirmar revisão
    S-->>W: Resultado confirmado
    S->>E: Solicitar atualização da revisão
    alt Falha de exportação
        E-->>S: Marcar integração pendente
    else Publicação concluída
        E-->>S: Registrar revisão publicada
    end
```

Se a transação falhar, informar erro e preservar a interface anterior. Se apenas o arquivo falhar, a tarefa continua salva. Comparar geração e revisão na inicialização permite recuperar até uma interrupção entre a transação e a publicação.

## Fronteira local

Servir painel e API na mesma origem de loopback. Validar Host, origem, tipos e limites de entrada. Exigir proteção contra requisições forjadas em mutações e restringir escritas aos métodos adequados. Servir apenas recursos web públicos. Banco, backups e arquivos de configuração ficam fora da raiz HTTP. O uso de localhost sozinho não isola outros processos do mesmo usuário.
