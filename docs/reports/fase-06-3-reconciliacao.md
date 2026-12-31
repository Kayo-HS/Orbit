# Fase 06.3 • Reconciliação de instalação pessoal

30/12/2026 · Lume, coordenação · Vault e Nexus · Parcial na primeira revisão

## Objetivo e escopo aprovado

Conferir a [atualização](fase-06-3-atualizacao.md) e as cópias anteriores sem iniciar serviços, reinstalar ou abrir o banco ativo.

## Alterações e evidências

Somente relatório e índice. O manifesto aponta para 37876c3, aplicação e ferramentas 0.2.0. A unidade associa o servidor dessa versão ao banco pessoal e à porta 4317. A entrada do servidor anterior continua presente.

## Decisões e aprendizado

Nexus observou que --version lê o manifesto. Comparar bytes e consultar o socket separa versão instalada de execução observada. Iniciar o serviço permitiria verificar a resposta, mas alteraria o estado que se pretende preservar.

## Validação e revisão

| Verificação | Esperado | Resultado observado |
|---|---|---|
| git archive de 37876c3 e comparação binária | src, panel e package.json íntegros | 68 arquivos iguais, zero extras e zero links simbólicos verificados |
| scripts/install.mjs e scripts/cli.mjs | Configuração coerente | Manifesto, unidade, lançador executável e CLI conferidos |
| systemctl --user show e ss | Identificar processo na porta 4317 | Unidade static, inactive, MainPID=0 e nenhum socket em escuta. Versão em execução não verificável |
| Metadados e PRAGMAs SQLite | Cópias anteriores válidas | before.sqlite e restored.sqlite no diretório de reversão, esquema 4, integrity_check ok e foreign_key_check sem violações |

Vault confirmou datas anteriores à instalação, modo 0600, 94.208 bytes por arquivo e compatibilidade do esquema. Lume verificou ambas as cópias em modo somente leitura imutável. Sem nova restauração, comparação com o banco ativo, acesso à porta 4318 ou teste visual. O estado inativo atual é compatível com início manual e não invalida a observação anterior.

## Pendências e reversão

Conferir PID, socket e versão quando houver execução autorizada. Preservar ambas as versões e o procedimento de reversão anterior. Para desfazer a reconciliação documental, retirar apenas os novos relatórios e suas três entradas mediante autorização, preservando as alterações anteriores.

## Versionamento

Na primeira revisão, o envio ficou suspenso em main. Em 30/12/2026, o responsável confirmou a visibilidade pública intencional e autorizou a publicação documental. As duas correções do README e os limites da verificação estão registrados no [encerramento](fase-06-4-encerramento.md).
