# Fase 06.3 • Atualização pessoal

23/12/2026 · Lume, instalação e validação · Concluída

## Objetivo e escopo aprovado

Ativar a [versão experimental](fase-06-2-publicacao.md) na porta 4317 com dados preservados e início manual, sem importar a avaliação em 4318.

## Alterações e evidências

O manifesto e ExecStart confirmaram orbit.sqlite na raiz pessoal do Orbit. O serviço estava inativo. Foi criada uma cópia consistente com orbit backup e restaurada em destino isolado com orbit restore. A raiz é `${XDG_DATA_HOME:-$HOME/.local/share}/orbit`.

O instalador preparou v0.2.0 em ambiente separado. A nova cópia passou a releases/v0.2.0. Foram atualizados tools/cli.mjs, tools/install.json e a unidade de usuário. O lançador permaneceu igual. O diretório rollback-v0.1.0 guarda as ferramentas anteriores, unidade, lançador, before.sqlite e restored.sqlite. A versão anterior permanece em releases/v0.1.0.

## Decisões e aprendizado

A cópia paralela ocupa mais espaço e permite recuar sem reconstruir a instalação. A substituição direta perderia essa vantagem. A [ADR-015](../decisions/ADR-015.md) mantém o banco independente das versões. Apenas src/server.js mudou em src, sem migração.

## Validação e revisão

| Verificação | Esperado | Observado |
|---|---|---|
| SQLite antes e depois | Esquema v4, integridade e chaves válidas | Aprovado nas três bases |
| Comparação das tabelas | Preservar hábitos, histórico e créditos | Igualdade integral entre banco e backup. Só lineage diferiu na restauração |
| CLI | Operar na porta pessoal | start, stop, restart, status, open, backup e --version executados com sucesso |
| Serviço | Início manual | Unidade static, ativa em 127.0.0.1:4317 |
| Firefox isolado | Mapa e preferência após recarga | 365 células e paleta violeta mantida |

Lume executou os testes. O perfil pessoal não foi inspecionado. O teste isolado comprova persistência, sem verificar escolhas anteriores do usuário. Sem simulação de falha de energia ou execução da reversão.

## Pendências e reversão

1. Interromper edições, executar `orbit stop` e `orbit backup`. Guardar e validar uma restauração separada do backup mais recente antes de trocar arquivos.
2. Confirmar esquema v4 e compatibilidade da cópia com a versão anterior. Em caso de divergência, manter o banco intacto e suspender a troca. Restaurar before.sqlite sobre o original perderia alterações posteriores.
3. Preservar a configuração atual. Na raiz pessoal, copiar rollback-v0.1.0/tools/cli.mjs e install.json para tools/ e rollback-v0.1.0/orbit.service para `${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/orbit.service`. Manter o lançador e ambas as versões.
4. Executar `systemctl --user daemon-reload`, `orbit --version`, `orbit start` e `orbit status`. Conferir 0.1.0, porta 4317, dados e histórico. Manter a inicialização manual.

## Versionamento

Aplicação v0.2.0 em 37876c3 e ferramentas 0.2.0. Relatório e índice locais, sem novo commit ou push em main.
