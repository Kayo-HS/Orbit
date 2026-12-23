# Fase 06.1 • Versionamento

Plano aprovado em 23/12/2026. Preservar os commits de instalação e painel, revisar a diferença com main e os documentos pendentes, conferir privacidade e executar a suíte antes do envio.

1. Revisar domínio, persistência, servidor, painel e segurança com os cinco especialistas.
2. Preparar package.json, instalador, CLI e testes. Exigir coerência entre tag e pacote para evitar atribuir a versão nova à cópia antiga.
3. Registrar a aprovação visual na ADR-016, atualizar guias, relatório e índices. Conferir arquivos selecionados, links, bancos e credenciais.
4. Separar commits por responsabilidade, enviar apenas feat/user-install-ui e abrir PR para main se disponível.

Aceite exige preservar a suíte existente, a privacidade, a instalação pessoal e v0.1.0. Manter a revisão fixa como padrão impediria distribuir o painel novo. Usar HEAD permitiria instalar código sem marco aprovado. Preferir a tag anotada, com custo de aguardar sua publicação.

Se necessário, propor commits de reversão sem reescrever o histórico. Aguardar confirmação do merge pelo orquestrador antes de atualizar main ou publicar v0.2.0. A troca da instalação depende da validação posterior do backup e do esquema.
