# Fase 06.2 • Publicação experimental

23/12/2026 · Lume, integração · Concluída

## Objetivo e escopo aprovado

Após confirmação do merge, integrar main por avanço direto, testar e publicar a tag anotada. Continuação do [versionamento](fase-06-1-versionamento.md).

## Alterações e evidências

Main avançou de 62dc555 para 37876c3, com pais 62dc555 e 1ffbf96. A árvore coincide com a branch aprovada.

## Decisões e aprendizado

Marcar o merge permite reproduzir exatamente a revisão integrada. Marcar a ponta da branch dispensaria esperar o merge, mas perderia essa referência de integração. Reservar essa opção para testes prévios.

## Validação e revisão

| Verificação | Esperado | Resultado |
|---|---|---|
| node --test | Preservar a suíte | 168 aprovados, zero falhas ou ignorados |
| git ls-remote | Tag e destino conferidos | Objeto 37255dd aponta para 37876c3 |
| git rev-parse v0.1.0 | Objeto original | c151e84 preservado |

Sem release pública ou mudança de visibilidade. Execução direta por Lume, sem novas delegações.

## Pendências e reversão

Em caso de regressão, preservar ambas as tags e utilizar o [procedimento local](fase-06-3-atualizacao.md). Uma correção futura exige outra revisão.

## Versionamento

Tag anotada v0.2.0 enviada e confirmada em origin. Documentação posterior à tag mantida localmente.
