# Orbit • Primeira revisão supervisionada

Abra o Codex na raiz de Orbit. Revise os arquivos antes de confiar na pasta. Confira /status, diretório, AGENTS.md e permissões. A confiança de SiteTarefas não se transfere automaticamente. Se algum perfil estiver ausente, confira a versão, o diretório e a confiança antes de repetir o teste.

## Por que essas configurações?

O AGENTS.md ensina o método. A configuração local solicita leitura com aprovação sob demanda. O limite de profundidade 1 permite especialistas diretos e evita uma cadeia de chamadas. Quatro threads comportam Lume e os três papéis. Cada perfil define name para seleção, description para explicar seu propósito, developer_instructions para delimitar responsabilidades e sandbox_mode para restringir escrita. Herdar o modelo evita fixar uma versão que pode faltar em outra conta. Dados pessoais devem ficar fora do contexto da revisão.

## Mensagem para o orquestrador enviar na sessão local

> Lume, autorizo uma única revisão em leitura. Acione os perfis atlas, vault e argus, uma vez cada, sem novos agentes. Usem docs/BUSINESS_RULES.md, docs/ACCEPTANCE.md e os documentos de arquitetura relevantes. Considere um dia com quatro obrigações cumpridas e uma extra. Reabra uma obrigação, conclua novamente e corrija a única extra inválida. Atlas, calcule os estados. Vault, explique como evitar duplicação em uma tentativa repetida. Argus, derive critérios independentes e um caso de falha. Não editem arquivos nem executem o projeto. Lume, aguarde os três, identifique os perfis realmente usados, compare os resultados com referências e indique lacunas. Se algum faltar, informe.

## Como avaliar

Esperar dourado até invalidar o bônus. Depois, quatro obrigações, quatro créditos, zero bônus e cinco conclusões válidas no mesmo dia. Repetir uma operação com a mesma chave e conteúdo preserva esse resultado. Conteúdo diferente com chave reutilizada gera conflito. Uma falha durante a gravação deve preservar o estado anterior. Uma simulação de mesa não comprova implementação.

[Referência de agentes do Codex](https://developers.openai.com/codex/subagents/)
