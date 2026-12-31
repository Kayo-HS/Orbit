# Fase 06.1 • Reconciliação de histórico e privacidade

30/12/2026 · Lume, coordenação · Atlas, Iris e Argus · Parcial na primeira revisão

## Objetivo e escopo aprovado

Reconciliar o [versionamento](fase-06-1-versionamento.md) sem refazer o PR #4. Aplicam-se o [plano original](../plans/fase-06-1-versionamento.md) e a condição de aprovação integral para o envio documental.

## Alterações e evidências

Apenas três relatórios novos e o índice local. Os relatórios pendentes de publicação e atualização foram preservados. O merge 37876c3 tem pais 62dc555 e 1ffbf96 e a mesma árvore 4c2378a da ponta integrada. Os quatro commits separam instalação, painel, validação da versão e documentação.

## Decisões e aprendizado

Consultar o campo de visibilidade do GitHub evita confundir acesso SSH ou a proteção de publicação do pacote npm com privacidade do repositório. Suspender o envio mantém a documentação local até nova decisão.

## Validação e revisão

| Verificação | Esperado | Resultado observado |
|---|---|---|
| git fsck --full --strict --no-dangling | Histórico íntegro | Saída de sucesso sem erros |
| git ls-remote origin | Branches coincidentes | main local e remota em 37876c3. feat/user-install-ui em 1ffbf96 |
| API anônima do GitHub | Privado | HTTP 200, identidade conferida, private=false e visibility=public. Divergência crítica |

Argus não encontrou bancos ou padrões de credenciais pesquisados nas mudanças e documentos pendentes, nem conteúdo ativo pesquisado nos 40 SVGs. A triagem não exclui exposição anterior. Atlas confirmou domínio e aplicação inalterados entre tags. Iris confirmou aderência estática à [ADR-016](../decisions/ADR-016.md), incluindo mapa, teclado e preferências. Sem novo teste gráfico. A consulta atual não revela quando ou por quem a visibilidade foi definida.

## Pendências e reversão

Decidir sobre a privacidade e avaliar o histórico de exposição. Ver também [publicação](fase-06-2-reconciliacao.md) e [instalação](fase-06-3-reconciliacao.md). Para desfazer a reconciliação documental, retirar apenas os novos relatórios e suas três entradas mediante autorização, preservando as alterações anteriores.

## Versionamento

Na primeira revisão, o envio ficou suspenso em main. Em 30/12/2026, o responsável confirmou a visibilidade pública intencional e autorizou a publicação documental. As duas correções do README e os limites da verificação estão registrados no [encerramento](fase-06-4-encerramento.md).
