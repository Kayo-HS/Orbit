# Quickshell • Contrato de leitura proposto v2

O painel funciona sozinho. Se a integração for ativada, o serviço local publica um resumo em `$XDG_DATA_HOME/orbit/activity.json`, usando `~/.local/share/orbit/activity.json` quando a variável estiver vazia. Manter o arquivo privado ao usuário. O resumo revela padrões de atividade mesmo sem títulos.

```json
{
  "version": 2,
  "generation": "exemplo-base-b",
  "revision": 42,
  "updatedAt": "2026-12-19T22:00:00Z",
  "days": {
    "20261214": {"activity":1,"planned":4,"completed":1,"bonus":0,"progress":0.25,"status":"partial"},
    "20261215": {"activity":1,"planned":5,"completed":1,"bonus":0,"progress":0.2,"status":"partial"},
    "20261216": {"activity":5,"planned":4,"completed":4,"bonus":1,"progress":1,"status":"golden"},
    "20261217": {"activity":0,"planned":0,"completed":0,"bonus":0,"progress":null,"status":"rest"}
  }
}
```

- As chaves AAAAMMDD seguem a data civil de AgendaService.dayKey(). Contadores inteiros não negativos seguem a [tabela de estados](statistics-engine.md). progress é uma fração entre 0 e 1 ou null sem plano. A revisão identifica o estado de origem dentro de uma geração. Não exportar nomes, IDs ou descrições.
- Gerar arquivo temporário no mesmo diretório, validar e renomear atomicamente. Serializar publicações para evitar regressões. Exportar novamente após alterações retroativas e reconstruir se ausente.
- Propor TaskActivityService.qml com FileView em leitura, observando mudanças e recarregando ao abrir o popup. Validar versão, data, campos e coerência. Se inválido, manter último resumo válido com aviso. Sem leitura válida, usar estado indisponível. Verificar se a observação continua após substituição atômica na versão instalada.
- Em CalendarPopup.qml, aproveitar as 42 células (linha 245) e separar preenchimento de hoje, seleção e hover (linhas 260–299). Interpolar intensidade conforme progress. Reservar dourado para golden. Preservar ponto de lembrete, contraste do número, borda de hoje e identificação textual de estado. Não escrever em agenda.json. Clima e notificações seguem independentes.
- Testar arquivo ausente, JSON interrompido, versão desconhecida, atualização com popup aberto, navegação entre meses e servidor desligado. Comparar datas idênticas com o painel. Uma chave ausente aparece como desconhecida no passado e neutra no futuro.

## Restauração e disponibilidade

A versão 2 proposta acrescenta generation e activity (A) para distinguir descanso ativo sem bônus. As entradas representam somente dias conhecidos até o corte. Ausência equivale a unknown para o passado e hoje, future para datas futuras. Indicar desatualização do resumo separadamente da cor.

1. Antes de substituir a base, interromper e aguardar exportações antigas. Validar a cópia isolada. Ao ativá-la criar uma geração inédita e deixar a publicação pendente.
2. Gerar resumo completo e conferir novamente geração e revisão sob exclusão mútua antes da troca atômica. Descartar trabalhos obsoletos. Só marcar publicado após sucesso.
3. Dentro de uma geração, ignorar revisões inferiores. Ao mudar geração, aceitar o arquivo atual validado mesmo ao passar de 42 para 30. O consumidor relê o caminho vigente para evitar notificações atrasadas.
4. Em falha, painel exibe pendência e tenta novamente ao reiniciar. Um leitor isolado só conhece a última publicação, portanto mostrar updatedAt e evitar afirmar que o resumo está sincronizado. Uma restauração não depende do sucesso do QML.
