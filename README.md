# Orbit

Planejador local de tarefas e hábitos com API local e SQLite. A [identidade oficial do Orbit](docs/decisions/ADR-016.md) inclui mapa anual, ícones e personalização. A versão experimental [v0.2.0](https://github.com/Kayo-HS/Orbit/tree/v0.2.0) foi integrada à branch `main` e está disponível por tag.

## Instalação pessoal no Arch Linux

Em uma instalação nova, confira se `command -v orbit` não encontra outro comando, se `systemctl --user show orbit.service -p LoadState` indica `not-found` e se a porta 4317 está livre. Preserve instalações existentes. Use Node com node:sqlite e import.meta.main, Git, tar e uma sessão systemd de usuário.

Execute o procedimento abaixo somente após obter a tag anotada oficial `v0.2.0` e conferir sua revisão com a publicada. O instalador exige que a versão do pacote coincida com a tag. Para reproduzir o marco anterior em ambiente isolado, use `node scripts/install.mjs 4317 v0.1.0`. Nesse caso o commit `62dc5554ef0996651c95be8ed9366c3432c61a53` precisa existir no histórico local. A tag antiga é opcional e, se presente, deve apontar para esse commit.

```sh
node scripts/install.mjs 4317
systemctl --user daemon-reload
orbit start
orbit status
orbit open
```

O executável é `~/.local/bin/orbit`. Use o caminho completo se necessário. O painel responde em [127.0.0.1:4317](http://127.0.0.1:4317/). A unidade tem início manual. Use `orbit restart` para reiniciar, `orbit stop` para parar e `orbit --version` para distinguir aplicativo e ferramentas. O instalador aceita outra porta livre na primeira instalação e recusa reinstalação sobre destinos existentes.

## Cópias e recuperação

`orbit backup` imprime o caminho da cópia consistente. Guarde cópias também em local privado fora do disco de trabalho. `orbit restore "/caminho/da/copia.sqlite"` imprime um novo destino validado com geração própria. A base ativa continua em uso. Para conferir a recuperação, execute o servidor da versão compatível em primeiro plano, com o novo destino e uma porta livre. Substitua o caminho do exemplo pelo impresso por restore.

```sh
dados="${XDG_DATA_HOME:-$HOME/.local/share}/orbit"
node "$dados/releases/v0.2.0/src/server.js" "/caminho/restaurado.sqlite" 4320
```

Confira o histórico em 127.0.0.1:4320. Encerre essa conferência com Ctrl+C. Para usar a cópia recuperada separadamente, pare o serviço pessoal e execute novamente o servidor com a cópia. Para voltar, encerre esse processo e execute `orbit start`. A CLI continua vinculada ao banco original. A ativação permanente de outra base exige reconfiguração deliberada. Não há fusão de escritas. Antes de voltar a uma versão anterior, preserve a base atual e valide um backup compatível em destino novo. Confira a versão instalada com `orbit --version` antes de escolher o diretório de execução.

Use o diretório da versão efetivamente instalada. Para a instalação original, substitua `v0.2.0` por `v0.1.0` no exemplo.

## Avaliação visual da fase 05

A unidade transitória `orbit-visual-05.service` usa a branch de trabalho e [127.0.0.1:4318](http://127.0.0.1:4318/). Pare com `systemctl --user stop orbit-visual-05.service`. Após encerrar a unidade e confirmar a porta livre, a partir da raiz da branch refinada, use a base fictícia já preparada nesta máquina.

```sh
systemd-run --user --unit=orbit-visual-05 --property=UMask=0077 /usr/bin/node "$PWD/src/server.js" "$HOME/.local/share/orbit-visual-05/demo.sqlite" 4318
```

## Testes

Na raiz do projeto, execute `npm test`. O teste de fundação usa módulos ES, importação de JSON com atributo de tipo e o executor nativo `node:test`. Ambiente verificado com Node.js 26.15.1 e npm 12.2.3. Nenhuma instalação de pacotes é necessária.

## Organização

- `src/` contém domínio, aplicação, infraestrutura e servidor. A interface conectada fica em `panel/` e a prévia offline em `preview/`.
- `tests/` reúne o teste de fundação e pastas para domínio, aplicação, integração e dados fictícios.
- [Documentação](docs/README.md) reúne decisões e propostas. O [roteiro de aceitação](docs/ACCEPTANCE.md) descreve cenários futuros.

Mantenha dados pessoais fora do repositório. A instalação usa `$XDG_DATA_HOME/orbit` ou `~/.local/share/orbit`, com `orbit.sqlite` e `backups/`. Confira os arquivos antes de versionar. O campo `private` bloqueia a publicação pelo npm. A visibilidade no GitHub é configurada separadamente.
