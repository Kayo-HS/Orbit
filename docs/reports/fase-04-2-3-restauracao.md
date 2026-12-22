# Fase 04.2.3 • Backup e restauração isolada

22/12/2026 · Lume, Vault e Argus · Concluída com bases sintéticas

## Objetivo e escopo aprovado

Preservar o histórico e restaurar para destino inédito sem alterar a base em uso. Ver [ADR-013](../decisions/ADR-013.md).

## Alterações e evidências

O módulo backup.js e a migração em repository.js já estavam em desenvolvimento local. Vault corrigiu o uso de opções padrão, a conferência de chaves primárias, índices e transições e a comparação após ativação. Argus ampliou local.test.js. Lume acrescentou restauração v1 e v2 em weeklyMigration.test.js com esquemas congelados.

## Decisões e aprendizado

Copiar apenas o arquivo aberto pode omitir transações no diário WAL. A API nativa mantém uma leitura de referência e compara as linhas ordenadas antes de publicar. A cópia recebe modo 0600. Um vínculo físico no diretório de destino impede substituição. A leitura prolongada pode atrasar escritores sem WAL e o sistema de arquivos deve permitir vínculos. Cópia simples só mereceria revisão com base fechada e diário consolidado.

## Validação e revisão

| Caso | Esperado | Resultado |
|---|---|---|
| Histórico iniciando em 3, índice ausente ou tabela sem chave primária | rejeição | Red aceitou, Green rejeitou após validação de Vault |
| Truncamento, base alheia, versão futura, interrupção e destino ocupado | preservar originais | passaram |
| Escrita paralela com WAL em base fictícia | estado consistente | passou |
| Restaurar v1 e v2 | migrar só destino | originais e backups mantiveram versão, destino v3 com revisão 7, identidade, crédito e total preservados |
| Restauração v3 | nova geração | estado diário equivalente e aba antiga bloqueada |

A refatoração reutiliza describeOccurrence e nextSequence. A reprodução do histórico pode ser cara para muitas reconclusões. Sem simulação de queda de energia ou prova contra toda adulteração possível do esquema.

## Pendências e reversão

Com a variável de diretório da [demonstração](fase-04-3-painel-http.md), use destinos inéditos fora do projeto.

```sh
node src/infrastructure/sqlite/backup.js backup "$base/orbit.sqlite" "$base/copia.sqlite"
node src/infrastructure/sqlite/backup.js restore "$base/copia.sqlite" "$base/restaurado.sqlite"
```

Para simular a troca, encerre o servidor, inicie com o restaurado e confira os dados. Para voltar, encerre e aponte ao original. Preserve ambos. Escritas posteriores não se fundem automaticamente.

## Versionamento

feat/local-api-backup sobre 2805b52. Sem stage, commit ou publicação. Mensagem proposta para autorização futura em conjunto com o painel, `feat: protect SQLite snapshots and connect local panel`.
