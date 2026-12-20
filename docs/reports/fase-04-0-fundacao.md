# Orbit • Fundação técnica 04.0

## Resultado

Este relatório registra a implementação local antes do primeiro versionamento. Naquele momento o índice estava vazio. Nenhum commit, push, instalação, alteração global ou implementação de produto havia sido realizado.

A raiz ~/Orbit continha AGENTS.md, docs/ e .codex/. Não havia repositório local, arquivos de fundação conflitantes nem código do site para rastrear. O roteiro D01/D02 foi preservado. O escopo desta fase termina antes da implementação de domínio, persistência, servidor e painel.

| Ferramenta | Versão |
|---|---|
| Node.js | v26.15.1 |
| npm | 12.2.3 |
| Git | 2.56.1 |

## Estrutura final

- Na raiz ficaram AGENTS.md, README.md, package.json, .gitignore e os diretórios abaixo.
- .git/ contém a configuração local de main e origin.
- .codex/ preserva config.toml e os três perfis em agents/.
- src/ contém domain/, application/, infrastructure/, server/ e web/.
- tests/ contém foundation.test.js e as pastas domain/, application/, integration/ e fixtures/.
- docs/ preserva a documentação anterior, com atualização de ACCEPTANCE.md e inclusão deste relatório em reports/.

Os nove diretórios reservados contêm apenas um marcador vazio .gitkeep. O Git só preserva caminhos com arquivos. Deixá-los vazios evitaria marcadores, mas perderia a estrutura no clone. Remover os marcadores pode ser avaliado quando houver arquivos reais.

## Comandos e evidências

Comandos agrupados por finalidade, sem saídas sensíveis nem opções auxiliares de formatação.

| Etapa | Comandos | Resultado |
|---|---|---|
| Inspeção | `pwd`, `ls -a`, `find`, `cat`, `grep`, `rg`, `node --version`, `npm --version`, `git --version`, `git rev-parse --show-toplevel` | Raiz e versões conferidas. Nenhum Git ancestral. |
| Git local | `git init -b main`, `git remote`, `git remote add origin` com o endereço HTTPS autorizado, `git remote get-url` para leitura e envio | Não havia remotes. Origin corresponde ao endereço solicitado. |
| Remoto | `git ls-remote --symref` por HTTPS, `command -v gh`, `curl` para a API pública, `git ls-remote` por SSH e repetição com `--symref` e `wc -l` | DNS restrito inicialmente. Fora do sandbox, autenticação HTTPS falhou, gh indisponível e API pública retornou 404. SSH somente leitura teve sucesso duas vezes, com zero referências anunciadas. Sem histórico ou árvore visível para comparar. O envio HTTPS permanece sem validação. |
| Criação e edição | `mkdir -p`, redirecionamento sem sobrescrita, `cat`, `sed -i` | Criados pacote, guia, regras de exclusão, estrutura, teste e relatório. Atualizado o roteiro. |
| TDD | `node --test`, depois `npm test` duas vezes | Vermelho com ERR_MODULE_NOT_FOUND pela ausência do manifesto. Verde nas duas execuções seguintes, um teste aprovado, zero falhas ou omissões. |
| Auditoria | `git --no-optional-locks status -sb -uall`, `git ls-files --stage`, `git ls-files -o --exclude-standard`, `git check-ignore -v`, `xargs` e `grep` | main sem commits. Índice vazio. Configurações de agentes elegíveis. Conferência por nomes e padrões complementada pela leitura dos arquivos. |

## Decisões e limites

Antes, faltava um comando de teste local. Agora npm test chama node --test, que carrega o teste JavaScript e importa package.json como JSON. A asserção verifica type igual a module explicitamente porque o Node pode detectar sintaxe ES mesmo sem a declaração. O pacote orbit 0.1.0 é privado para o npm. O executor nativo dispensa dependências. Um executor externo só justificaria seu custo diante de uma necessidade futura específica. A sintaxe de importação exige Node compatível. Apenas a versão indicada foi testada.

O roteiro esclarece M1 com outra chave. M4 e M5 distinguem repetição e conflito. M6 e M7 separam falha antes da confirmação de perda da resposta após sucesso. M8 impede segunda invalidação. M9 trata duas intenções distintas sem reabertura. UI1 impede regressão de revisão na mesma geração. UI2 preserva a pendência visível e o Golden Day. São critérios documentais para testes futuros. As regras aprovadas permanecem intactas.

## Revisão independente de Argus

Argus revisou em leitura, sem executar scripts. Considerou estrutura e teste mínimo adequados. Apontou risco médio de atribuir crédito indevido por atraso. M4 e M9 passaram a exigir obrigação elegível de hoje, sem crédito e cumprida no prazo. A decisão D continua válida para atrasos.

O padrão amplo de arquivos tar também escondia exemplo.target. Após a revisão, *.tar e *.tar.* cobrem os arquivos pretendidos. A exclusão de SQL foi restringida a *.dump.sql e diretórios protegidos para permitir futuras migrações. Conferi com git check-ignore que exemplo.target e migrations/001.sql ficam disponíveis, enquanto arquivos tar e dumps de exemplo ficam protegidos. Também conferi dependências, ambientes, bancos e auxiliares, backups, dados locais, activity.json, logs, cobertura e temporários. Arquivos pessoais fora dos padrões exigem inspeção manual. A revisão inicial ocorreu antes da redação deste relatório e dos ajustes. Na revisão final, Argus conferiu os ajustes e o conjunto preparado, com parecer favorável e sem bloqueios.

## Preparação do primeiro versionamento

A revisão inicial identificou referências pessoais em cinco documentos. No encerramento da fase, as referências foram substituídas por papéis do projeto e decisões de produto. Isso permite incluir a documentação completa e preservar os links internos. O orquestrador mantém a autoridade sobre aprovações e delegações.

O endereço de origin passou de HTTPS para SSH. A consulta autenticada não encontrou referências remotas. A mensagem aprovada para o primeiro commit é `chore: initialize Orbit project foundation`. Reconsultar as referências antes do envio e interromper se surgir histórico. Para desfazer alterações após a publicação, propor um commit de reversão e preservar o histórico.

A principal lição é distinguir a evidência do teste de configuração das garantias que ainda dependem de testes de concorrência, recuperação e interface.
