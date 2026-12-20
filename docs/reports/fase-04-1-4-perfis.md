# Fase 04.1.4 • Escrita dos perfis locais

20/12/2026 · Lume · Atlas, Argus, Vault, Nexus e Iris · Concluída na área de prova

## Objetivo e escopo aprovado
Permitir escrita limitada ao workspace em atividades autorizadas e testar cinco perfis isoladamente.

## Alterações e evidências
Em .codex/agents, Atlas, Argus, Vault e Nexus passaram de read-only para workspace-write. Iris já solicitava escrita. Ajustei as proibições textuais de edição de Atlas, Argus e Vault para manter análise em leitura e permitir implementação atribuída. Os cinco receberam autorização textual limitada à prova designada. A edição da pasta protegida exigiu aprovação técnica pontual. Nenhuma mudança global, de rede, aprovação ou sandbox principal.

## Decisões e aprendizado
.codex/config.toml solicita read-only e on-request. A sessão efetiva tem workspace-write com caminhos protegidos. A política herdada ainda pode limitar o perfil. Mudar apenas o texto deixaria quatro perfis pedindo leitura. As responsabilidades abaixo não garantem isolamento por pasta.

## Validação e revisão
Codex CLI 0.179.0 lista workspace-write na ajuda. Conferi os cinco TOMLs com tomllib. Cada especialista confirmou criação e releitura sem elevação. Lume criou apenas o diretório /tmp/orbit-0414.zjlRDwKT/ e conferiu os cinco arquivos e conteúdos. Autoria baseada nos retornos individuais, sem contas distintas do sistema.

| Verificação ou comando | Esperado | Resultado observado e evidência |
|---|---|---|
| Atlas · domínio | atlas.txt | atlas 0414 |
| Argus · testes | argus.txt | argus 0414 |
| Vault · persistência | vault.txt | vault 0414 |
| Nexus · API | nexus.txt | nexus 0414 |
| Iris · interface | iris.txt | iris 0414 |

## Pendências e reversão
Provas preservadas. Em nova sessão autorizada, repetir com diretório inédito se as restrições mudarem. Para reverter, restaurar só valores e instruções anteriores nos cinco perfis, preservando Iris e Nexus locais.

## Versionamento
feat/daily-progress. Sem stage, commit ou envio. Sugestão futura “Delimitar escrita dos especialistas locais”.
