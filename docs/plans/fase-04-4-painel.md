# Fase 04.4 • Controle sobre hábitos e preferências

22/12/2026 · Escopo aprovado na ordem 04.4

## Ponto de partida

feat/local-api-backup sobre 2805b52 com 04.2.3 e 04.3 locais. Índice vazio. Cópia privada de fontes rastreados e novos anterior às edições. Referência de 113 testes verdes. A prévia permanece offline.

## Sequência e responsabilidades

1. Iris entrega navegação e tema no painel existente. Manter uma ação de cadastro, expor histórico e ações por identidade. Testar teclado e persistência visual.
2. Atlas define contratos em src/application e reutiliza o motor de recorrência. Vault atualiza src/infrastructure/sqlite para vigência, metadados, leitura consistente, proteção de reenvio e restauração. Provar migração e rollback com dados sintéticos.
3. Nexus conecta src/server.js e src/httpInput.js, preservando origem, limites e geração. Argus escreve testes independentes de ciclo de vida e integração.
4. Lume conecta panel/calendar.js e calendar.css à consulta anual. Comparar datas conhecidas, conferir revisões, usar Firefox isolado, registrar capturas e reexecutar a suíte.

## Riscos e alternativas

Editar o plano antigo distorceria os créditos. Preferir mudanças com vigência futura e arquivo reversível. Excluir permanentemente exige confirmação distinta e revisão esperada. A organização visual pertence ao navegador desta origem, sem modificar o banco. Sincronizar preferências entre perfis exigiria persistência adicional. Consultar o ano em uma leitura evita misturar revisões de centenas de requisições.

## Aceite e reversão

Verificar as seis frequências, homônimos, arquivamento, reativação, exclusão, conflitos, proporções, temas e navegação nas duas larguras da ordem. Encerrar só o processo criado nesta rodada. Comparar o estado atual com a cópia inicial em área separada, conservar mudanças posteriores e usar a versão anterior com uma base compatível. Nunca rebaixar user_version. Sem stage ou publicação.
