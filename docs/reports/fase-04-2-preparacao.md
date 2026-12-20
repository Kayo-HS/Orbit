# Fase 04.2 • Preparação da base SQLite

20/12/2026 · Lume · Sem delegações · Revisão local anterior à publicação

## Objetivo e escopo aprovado
A opção B autoriza três commits separados em feat/daily-progress. Publicar só essa referência em avanço direto e criar feat/sqlite-persistence localmente após confirmar igualdade dos hashes. A [primeira entrega](../plans/fase-04-2-persistencia-local.md) será desenvolvida sem versionar.

## Alterações e evidências
Agrupar AGENTS.md e os cinco perfis, os quatro arquivos da prévia e, por último, os planos, relatórios e índices. Preservar o histórico da [modularização](fase-04-1-5-modularizacao.md). Excluir do conjunto provas temporárias, pacote experimental, bancos e dados pessoais.

Para cumprir a exclusão de dados pessoais, substituí apenas a saudação nominal por “Olá!” no HTML da demonstração. A cópia original foi preservada fora do projeto. A validação visual da 04.1.5 refere-se à versão anterior à anonimização. Conferi os três outros arquivos por comparação direta e a sintaxe do script. Não repeti a comparação de pixels para o novo texto.

## Decisões e aprendizado
Separar governança, prévia e documentação facilita revisar cada entrega. Um commit único reduziria comandos, mas dificultaria isolar uma alteração. Criar a branch só após confirmação remota evita basear o desenvolvimento em uma revisão não publicada.

O experimento da nuvem sugere três testes úteis. Adaptar reinício entre processos, repetição com conflito e falha antes de inserir o evento. A unicidade por vaga do experimento impediria reconclusões. Usar a identidade da obrigação e sequências distintas de eventos no Orbit.

## Validação e revisão
| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| Git inicial e consulta SSH | Base comum e nome livre | 4f69bd5 local e remoto, índice vazio e nova branch ausente nas duas consultas |
| npm test e node --test --test-isolation=none | Base estável | 3 arquivos e 53 testes passaram |
| Node v26.15.1 | SQLite nativo | DatabaseSync disponível |
| Experimento externo | Revisão sem incorporar o pacote | Leitura dos dois módulos e do relato. Os resultados da nuvem não foram contados como testes locais |

## Pendências e reversão
Verificar a árvore, os três commits e o resultado remoto após este registro. Se houver divergência, preservar o trabalho local. Eventual reversão de commits publicados exige nova autorização e preservação da base. Sem reescrever histórico.

## Versionamento
Branch feat/daily-progress. Mensagem prevista “docs: document modularization and SQLite persistence plan”. O envio e a criação da nova branch dependem das verificações finais.
