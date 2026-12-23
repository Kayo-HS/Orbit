# Fase 05 • Plano de instalação e avaliação visual

22/12/2026 · Lume · Plano aprovado integralmente pelo orquestrador na conversa da fase 05.

## Problema, objetivo e limites

O servidor em src/server.js lê o painel da própria árvore. Trocar a branch durante um experimento muda os arquivos entregues até em um processo já aberto. O objetivo é manter uma instalação experimental estável por usuário e comparar o refinamento em separado.

## Escolha técnica

A [ADR-015](../decisions/ADR-015.md) compara execução direta, cópia versionada e pacote. A mesma API recebe bancos diferentes em cada processo. A apresentação continua usando os totais do domínio. Manter o CSS atual evita regressões, mas conserva os problemas de espaço. Reescrever a tela ampliaria a superfície de teste sem requisito funcional novo. Preferir ajustes locais e rever a estrutura se as medições mostrarem conteúdo inacessível.

## Execução

| Etapa | Arquivos e operações | Responsável autorizado | Risco e mitigação |
|---|---|---|---|
| 05.1 | Git, testes do marco e tag local | Lume e Atlas | Conferir pais, árvore e disponibilidade da tag antes de marcar |
| 05.2 | scripts/install.mjs, scripts/cli.mjs, tests/ | Vault, Nexus e Argus | Isolar XDG em testes antes de criar unidade e banco novos |
| 05.3 | panel/, capturas externas | Iris e Lume | Comparar as mesmas telas com dados fictícios |
| Integração | README, docs e validação final | Lume | Conferir endereços e diferenças sem stage |

## Validação, documentação e reversão

Exigir 145 testes no marco, execução completa ao final, persistência após reinício, segunda instalação protegida e restauração em nova geração. Comparar 360, 1280 e 1920 px em dois temas, inclusive formulário, estatísticas e estado vazio. Parar as unidades separadamente. Manter os bancos intactos e validar compatibilidade antes de apontar outra versão a uma cópia. Registrar no [índice](../reports/README.md) os relatórios das etapas 05.1 a 05.3.

## Aprovação

Autorizados tag local, branch, instalação pessoal sem início automático e avaliação visual separada. Sem instalação de dependências, exclusões, commit, push, publicação, mudança de visibilidade ou QML.
