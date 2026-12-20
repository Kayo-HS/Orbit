# Plano de evolução

A Fase 03.1 entrega documentação. As próximas etapas dependem de planos específicos e aprovação do orquestrador.

| Etapa | Entrega | Condição de saída |
|---|---|---|
| 03.2 | Definir especialistas sob demanda e limites de escrita | O orquestrador escolhe papéis, arquivos e ordem de revisão. Sem delegação automática. |
| 04.0 | Preparar início limpo | Usar o legado como referência. Sem dados a importar, converter D01 e D02 em cenários de regressão. |
| 04.1 | Domínio, recorrências e testes | Aprovar políticas pendentes e passar exemplos de folha, pausa, virada de ano, duplicidade e sessão flexível. |
| 04.2 | SQLite e recuperação | Testar falhas, reprocessamento, restauração e restauração isolada sem tocar dados pessoais. |
| 04.3 | API e primeiro fluxo web | Criar, concluir, reabrir e recarregar com dados persistidos, quatro visualizações registradas e nenhum envio de formulário para a URL. |
| 04.4 | Painel e calendário | Reproduzir a tabela de cores, comparar anos, conferir filtros independentes, edição, teclado e foco. |
| 04.5 | Integração opcional | Validar publicação atômica e falha segura no Quickshell sem afetar lembretes. |
| 04.6 | Distribuição | Testar instalação limpa sem ArchRice, revisar privacidade e documentar inicialização, backup e remoção antes de publicar. |

## Até onde aproveitar o código atual

Usar Task e CalendarEngine como referências. O responsável pelo projeto confirmou que o site antigo está inativo e vazio. Dispensa conversor e correções na versão antiga. Preservar os fontes antigos e iniciar o Orbit sem histórico inventado. Testar inicialização e falhas de leitura na nova implementação.

## Instrução curta para a Lume do terminal

> Leia docs/README.md e os documentos vinculados. Faça apenas uma revisão em modo de leitura. Compare o plano com o repositório atual e apresente divergências com arquivo e linha. Proponha a próxima etapa, alternativas, riscos, critérios de sucesso e reversão. Aguarde minha aprovação antes de editar, instalar, migrar ou acionar agentes.
