# Fase 06.1 • Versionamento das fases 05 e 06

23/12/2026 · Lume, coordenação · Atlas, Vault, Nexus, Iris e Argus · Parcial até confirmação remota

## Objetivo e escopo aprovado

Conforme o [plano](../plans/fase-06-1-versionamento.md), revisar e enviar a branch privada. O merge cabe ao orquestrador. A numeração desta atividade segue a nova sequência aprovada e preserva os relatórios anteriores.

## Alterações e evidências

Preservados 73e43d7 e 2842d74. A [ADR-016](../decisions/ADR-016.md) registra a identidade oficial. Atualizados guias, índices e package.json. Em scripts/install.mjs, resolveRelease confere a tag anotada e o pacote antes de extrair pelo hash. O manifesto separa aplicação e ferramentas para scripts/cli.mjs. Os testes de instalação e reinício selecionam explicitamente o marco anterior.

## Decisões e aprendizado

Nexus e Argus apontaram que mudar apenas o rótulo conservaria o painel antigo. A revisão fixa continua útil para reproduzir v0.1.0. A instalação padrão aguarda a nova tag. Conferir a versão evita confusão entre pacotes, mas a procedência ainda depende da conferência com o remoto.

## Validação e revisão

| Verificação | Esperado | Resultado |
|---|---|---|
| node --test em cópia temporária de 2842d74 | Preservar os 163 registrados | 167 aprovados na referência |
| node --test na árvore atual | Todos aprovados | 165 passaram e três falharam inicialmente. Corrigido o repasse da versão pela linha de comando. Depois 168 passaram, sem falhas ou ignorados |
| Simulação de respostas Git | Recusar tag leve e pacote divergente | Teste aprovado. Sem criar v0.2.0 |
| Acesso remoto | Evitar exposição pública | SSH autenticado alcançou main em 62dc555. API anônima retornou 404. Sem leitura autenticada do campo de visibilidade |

Atlas confirmou a separação entre conclusão e crédito e apontou risco residual na virada do dia. Vault confirmou esquema v4 inalterado. Iris revisou mapa, ícones e preferências por origem. Argus não identificou bloqueios na busca por bancos, credenciais ou conteúdo ativo em SVG. Revisões estáticas sem divergências pendentes. A busca textual não garante ausência de segredos. Sem nova validação gráfica nem acesso à base pessoal.

## Pendências e reversão

Conferir envio e PR. Sem CLI GitHub ou conexão à API para abrir PR durante a revisão. Aguardar confirmação do merge. Reverter por novos commits se autorizado. Preservar as duas portas, dados e tag anterior. Validar backup e restauração antes da futura troca.

## Versionamento

Branch feat/user-install-ui. Commits e envio autorizados. Mensagens propostas para preparar a versão experimental e registrar a identidade oficial. Nenhum merge ou publicação de tag nesta etapa.
