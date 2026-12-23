# Fase 05.2 • Instalação pessoal

22/12/2026 · Lume, integração · Vault, Nexus e Argus · Concluída com limites de verificação

## Objetivo e escopo aprovado

Instalar uma cópia privada e independente da branch conforme o [plano](../plans/fase-05-instalacao-painel.md). Serviço manual sem importação de exemplos.

## Alterações e evidências

Vault implementou scripts/install.mjs e tests/install.test.js. O instalador extrai src, panel e package.json da revisão aprovada via Git, grava manifesto, CLI e unidade. Nexus criou scripts/cli.mjs e tests/cli.test.js. Argus criou tests/orbit05.test.js. Lume conferiu ausência de comando, unidade e destino, instalou após os testes isolados e atualizou o [guia](../../README.md).

Aplicação 0.1.0 experimental em ~/.local/share/orbit/releases/v0.1.0 na revisão 62dc555. Ferramentas locais 0.1.0-dev em tools, fora da tag. Unidade ~/.config/systemd/user/orbit.service e comando ~/.local/bin/orbit. Banco ~/.local/share/orbit/orbit.sqlite. Sem início automático.

## Decisões e aprendizado

A [ADR-015](../decisions/ADR-015.md) registra a escolha da cópia versionada. Usar só a porta para abrir o painel poderia levar a uma demonstração. A CLI verifica a unidade, os argumentos do processo e a propriedade da escuta em /proc. Esse custo prende o controle ao Linux. Reconsiderar em uma portabilidade futura. Argus apontou que um complemento da unidade poderia mudar o serviço controlado. Nexus passou a recusar complementos e verificar o processo antes de parar ou reiniciar. Sem divergência pendente.

## Validação e revisão

| Verificação | Esperado | Observado |
|---|---|---|
| TDD | Red, Green e revisão | Testes falharam sem instalador e CLI. Sete casos passaram após implementação e reforço de identidade |
| Temporários com espaços, apóstrofo e % | Preservar arquivos anteriores | Recusou segunda instalação e base fictícia existente. Permissões privadas |
| HTTP fictício, reinício e recuperação | Mesma leitura e nova geração só no destino | Passou com Node direto, sem usar serviço real nos testes isolados |
| Conflito de porta | Preservar processo existente e indicar alternativa | Testes de servidor e CLI passaram |
| Node v26.15.1 e node:sqlite | DatabaseSync disponível | Confirmado |
| Unidade real | start, status, restart, stop e start | Ativa em 127.0.0.1:4317. Estado intermediário inactive e unidade static |
| Leituras HTTP | Base nova, recursos da tag | Zero itens, revisão zero, geração distinta da avaliação. Cinco arquivos idênticos byte a byte à tag |
| Permissões | Diretórios 700 e banco 600 | Confirmado para raiz, backups e banco. Comando 700 e CLI idêntica ao fonte |
| node --test | Suíte completa | 152 passaram, zero falhas ou ignorados |

Sem abertura gráfica por orbit open, sem restauração ou cadastro no banco pessoal. O teste da propriedade da escuta cobre a condição para abrir o navegador. A criação exclusiva impede sobrescrita, mas uma falha de gravação pode deixar uma instalação incompleta. Revisar os destinos antes de tentar novamente. A tag é local e outros clones podem carecer dela.

## Pendências e reversão

Usar orbit stop. Manter banco e cópias intactos. O guia explica como conferir uma restauração separada e voltar à original. Não existe versão pessoal anterior nesta máquina. Sem simulação de queda de energia.

## Versionamento

feat/user-install-ui · Mensagem proposta “feat: instalar Orbit por usuário e controlar serviço local”. Sem stage, commit ou envio.
