# Orbit

Planejador local de tarefas e hábitos. A fase 04.0 prepara a estrutura e os testes. A aplicação ainda não tem interface, servidor ou banco.

## Testes

Na raiz do projeto, execute `npm test`. O teste de fundação usa módulos ES, importação de JSON com atributo de tipo e o executor nativo `node:test`. Ambiente verificado com Node.js 26.15.1 e npm 12.2.3. Nenhuma instalação de pacotes é necessária.

## Organização

- `src/` reserva espaço para domínio, aplicação, infraestrutura, servidor e interface web.
- `tests/` reúne o teste de fundação e pastas para domínio, aplicação, integração e dados fictícios.
- [Documentação](docs/README.md) reúne decisões e propostas. O [roteiro de aceitação](docs/ACCEPTANCE.md) descreve cenários futuros.

Mantenha dados de execução em `data/` e cópias pessoais em `backups/`. Confira os arquivos antes de versionar. O campo `private` bloqueia a publicação pelo npm. A visibilidade no GitHub é configurada separadamente.
