# Fase 05.3 • Refinamento visual

22/12/2026 · Iris, interface · Atlas, domínio · Lume, integração · Concluída com limites de verificação

## Objetivo e escopo aprovado

Comparar painel, cadastro e estatísticas em três larguras e dois temas com SQLite fictício. Ver [plano](../plans/fase-05-instalacao-painel.md).

## Alterações e evidências

Em panel/style.css, a largura passa a considerar a barra lateral. Em panel/index.html, datas e personalização usam a grade field-grid. Em panel/calendar.css, a legenda cresce de 0,8 para 0,9 rem e as amostras de 0,8 para 1 rem. A hachura usa faixas mais espaçadas. Sem alteração de JavaScript, domínio ou prévia offline.

Comparação local em ~/Downloads/Orbit05-eLyrGo/comparacao.html. As pastas original e refinado reúnem 30 imagens cada. Exemplo de par em ambas as pastas, 1920-dark-estatisticas.png. Usar apenas essas duas séries. A tentativa preliminar tinha largura mínima de 500 px, corrigida em perfil temporário antes da série final.

## Decisões e aprendizado

A grade CSS distribui o espaço conforme a largura disponível. Manter a linha flexível conservava datas desiguais. Medir via JavaScript permitiria controle por campo, mas exigiria recalcular no redimensionamento. Rever se surgir uma interação dependente dessas medidas. Atlas confirmou que calculateDailyProgress mantém futuro, cobertura desconhecida e descanso sem percentual. Uma célula de 1/4 continua diferente de 1/5. A apresentação não recalcula crédito.

## Validação e revisão

| Verificação | Esperado | Observado |
|---|---|---|
| Firefox com área de 360, 1280 e 1920 por 980 px | Claro e escuro, vazio e cinco hábitos fictícios | 60 capturas com larguras conferidas. Altura total varia com o conteúdo |
| Espaço e datas | Alinhar e aproveitar a tela | Área útil em 1920 de 1088 para 1440 px. Datas de 157 e 168 para 215 px cada no desktop, 288 px cada em 360 |
| Teclado e barra | Foco visível e retorno ao fechar | Enter, Tab e Escape nas três larguras. Foco de 3 px e barra recolhida de 80 px no desktop |
| Legenda | Texto sobre superfície | Razões calculadas pelas cores CSS de 16,46 no claro e 15,08 no escuro |
| Testes de painel e calendário | Preservar contratos | Passaram, assim como a suíte completa de 152 testes |
| Avaliação independente | Dados fictícios e arquivos da branch | 127.0.0.1:4318 com quatro hábitos, duas conclusões no dia e seis semanas simuladas. Cinco recursos HTTP conferidos |

A avaliação usa outra base que a das capturas. Sem leitor de tela, dispositivo móvel físico ou auditoria completa de contraste. Sem divergências relatadas.

## Pendências e reversão

Fechar a avaliação com systemctl --user stop orbit-visual-05.service. Conservar ~/.local/share/orbit-visual-05/demo.sqlite. A instalação em 4317 já serve o visual original. A unidade de avaliação é transitória. Ver [guia](../../README.md) para recriá-la.

## Versionamento

feat/user-install-ui · Mensagem proposta “style: alinhar cadastro e melhorar leitura do calendário”. Sem stage, commit ou envio.
