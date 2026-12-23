# Fase 06.2 • Validação funcional e comparativa

22/12/2026 · Lume, execução e revisão · Argus, automação independente · Concluída com limites de cobertura

## Objetivo e escopo aprovado

Conferir a [integração](fase-06-1-integracao.md) em Firefox com perfis privados temporários, SQLite fictício isolado e instância de avaliação em http://127.0.0.1:4318/. Ver [plano](../plans/fase-06-painel.md).

## Alterações e evidências

A galeria ~/Downloads/Orbit06-aT5pJ4/comparacao.html reúne 29 capturas locais. Dentro dessa pasta, capturas-5vbxzfuq contém 23 imagens de referência, base vazia, seis hábitos com cinco concluídos e telas adicionais. capturas-7roat0so contém seis imagens da instância 4318. As demais séries são preliminares. Os scripts externos compare.py, integracao.py e avaliacao.py registram o procedimento.

## Decisões e aprendizado

A referência só oferece tema escuro. Comparar a implementação clara com uma referência recolorida daria a impressão de que o usuário aprovou esse segundo modelo. Registrar o claro como adaptação. Uma lacuna no HTML também difere de uma base vazia. O histórico sintético da referência tem mais dias preenchidos que os ambientes de teste. O painel preserva navegação, ações por linha, organização, data, Hoje e rótulos de estado adicionais. Os números e datas vêm da API.

A primeira rodada mostrou contraste fraco nos dias com intensidade alta e perda da coluna selecionada ao reduzir a janela. O texto agora acompanha a luminância da mistura sRGB e o mapa recentraliza o dia ao mudar de largura. Uma cor fixa seria mais simples, porém falhava com fundos claros e escuros. O mapa usa rolagem interna quando necessário.

## Validação e revisão

| Verificação | Esperado | Observado |
|---|---|---|
| node --test | Regressão completa | 163 aprovados, zero falhas ou ignorados. Inclui regras de bônus, histórico parcial e ordenação |
| Firefox, 360, 1280 e 1920 × 980 | Sem transbordamento da página | Largura do documento igual à janela nos dois temas, com zero e cinco concluídos e em 4318 |
| Calendário | Setas e Enter | 11/04 avançou para 18/04/2026. Enter manteve foco e selecionou a mesma data |
| Anos | 365 e 366 células | Ano comum com 365 dias. 29/02/2028 selecionado em grade de 54 colunas e 366 dias |
| Cadastro e seletor | Foco e edição | Tab do título à frequência. Escape voltou ao botão de criação. Busca agua localizou água. Edição carregou droplet.svg |
| Preferências | Recarregar sem perder escolhas | Tema escuro, paleta violeta, mapa oculto, reexibido e recolhido, agrupamento e grupo fechado verificados |
| Reabertura | Separar conclusão de crédito | Grupo caiu de cinco para quatro, crédito 5/6 mantido e foco no checkbox |
| Porta 4318 | Base fictícia anterior preservada | Quatro hábitos, 51 dias com cobertura no ano, geração coerente entre dia e ano. Nenhuma mutação de hábito nessa instância pelos testes visuais |
| Rede | Somente origem local | Zero recursos externos registrados no navegador. Sem desconexão física da rede |

Os testes usam Firefox desktop em modo sem interface. Não houve teste em aparelho físico ou leitor de tela, auditoria completa de contraste nem comparação automática pixel a pixel. A revisão de Argus foi do roteiro e dos critérios. Lume executou e inspecionou as capturas.

## Pendências e reversão

A avaliação é transitória. Parar com systemctl --user stop orbit-visual-05.service. A base de avaliação fica em ~/.local/share/orbit-visual-05/demo.sqlite. A [reversão dos fontes](fase-06-1-integracao.md) preserva a versão pessoal. Nenhuma ação na porta 4317.

## Versionamento

feat/user-install-ui · Mensagem proposta “test: validar preferências e calendário do painel”. Sem autorização para commit ou envio.
