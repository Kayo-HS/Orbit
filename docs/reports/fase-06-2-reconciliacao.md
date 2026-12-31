# Fase 06.2 • Reconciliação de publicação experimental

30/12/2026 · Lume, coordenação · Atlas, Nexus e Iris · Parcial na primeira revisão

## Objetivo e escopo aprovado

Verificar o [registro de publicação](fase-06-2-publicacao.md), preservar ambas as tags e executar a suíte integral.

## Alterações e evidências

Este relatório e o índice registram a conferência. Nenhuma referência Git foi modificada.

## Decisões e aprendizado

Comparar o objeto anotado e o commit permite detectar uma anotação substituída mesmo quando o código permanece igual. Republicar a tag antiga mudaria o alcance do [marco local](fase-05-1-marco.md).

## Validação e revisão

| Verificação | Esperado | Resultado observado |
|---|---|---|
| git show-ref --tags -d e git cat-file -t | Marco local anotado | v0.1.0, objeto c151e84, destino 62dc555. Ausente da listagem remota como previsto |
| git ls-remote --tags origin | Versão publicada igual à local | v0.2.0 anotada, objeto 37255dd, destino 37876c3 em ambos |
| node --test com Node v26.15.1 | 168 casos | 168 aprovados, zero falhas, cancelados, ignorados ou pendentes |

Atlas não encontrou remoção de casos desde 2842d74. O [relatório anterior](fase-06-1-versionamento.md) registra 167 na referência e um caso adicional. A contagem sozinha não identifica nominalmente os 163 históricos. Nexus e Iris apontaram que README.md linha 3 ainda trata a integração como futura. Nexus também identificou a frase sobre primeira instalação na linha 30, ambígua após a atualização. O README principal permanece intacto.

## Pendências e reversão

Submeter a atualização do README principal à aprovação. O resultado da suíte não comprova qual processo atende a porta pessoal. Para desfazer a reconciliação documental, retirar apenas os novos relatórios e suas três entradas mediante autorização, preservando as alterações anteriores.

## Versionamento

Na primeira revisão, o envio ficou suspenso em main. Em 30/12/2026, o responsável confirmou a visibilidade pública intencional e autorizou a publicação documental. As duas correções do README e os limites da verificação estão registrados no [encerramento](fase-06-4-encerramento.md).
