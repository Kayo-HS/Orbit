# Fase 05.1 • Marco experimental

22/12/2026 · Lume, coordenação · Atlas, domínio · Concluída

## Objetivo e escopo aprovado

Identificar a integração do PR #3 e criar somente o marco local conforme o [plano](../plans/fase-05-instalacao-painel.md).

## Alterações e evidências

Após git fetch origin, origin/main apontava para 62dc5554ef0996651c95be8ed9366c3432c61a53. Pais 2805b52 e f64c3d2. A árvore 856fb5f0ce54fbc1c2729b25be61915f9966d99c coincide com a ponta do PR. A main avançou por fast-forward a partir do primeiro pai, sem criar commit. A tag anotada local tem mensagem “Orbit v0.1.0 — versão experimental”.

## Decisões e aprendizado

Marcar a integração mantém a relação com os dois pais. Marcar a ponta da funcionalidade preservaria os arquivos, mas perderia essa evidência. Comparar árvores e histórico seria essencial em caso de squash.

## Validação e revisão

| Verificação | Esperado | Resultado |
|---|---|---|
| git status --porcelain, git tag e git ls-remote --tags origin | Árvore limpa e nome livre | Sem entradas antes da marcação |
| node --test no marco | 145 testes | 145 passaram, zero falhas ou ignorados |
| git for-each-ref e git rev-list -1 v0.1.0 | Objeto tag e alvo integrado | Confirmados |
| Atlas, domínio e aplicação | Sem alteração de cálculo | Quatro arquivos de teste passaram. O cenário de 1/4 e 1/5 mantém 25% e 20% e exclui futuro do denominador de cobertura |

A verificação de domínio não cobre o navegador. Nenhuma divergência relatada.

## Pendências e reversão

Para consultar o marco sem trocar a árvore de trabalho, usar git show v0.1.0. Manter a referência local intacta. Remoção ou publicação exigiria outra autorização.

## Versionamento

Branch feat/user-install-ui criada na tag. Mensagem proposta “docs: registrar marco experimental”. Sem stage, commit ou envio.
