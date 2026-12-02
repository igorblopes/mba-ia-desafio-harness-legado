# 08 — Concorrência, Colisões e Recuperação

> Princípio: nenhum coordenador global. Cópias diferentes nunca esperam umas pelas outras; a única trava é local (`.balcao/lock`). Colisões entre cópias são evitadas por construção (nomes derivados do id) ou detectadas no uso (portas).

## 1. Cenários de concorrência

| Cenário | Risco | Comportamento esperado | Proteção implementada | Validação |
|---|---|---|---|---|
| Subida simultânea de duas cópias | Mesma porta, mesmo projeto, instalação concorrente | Ambas sobem | Nomes derivados do id (sem disputa); portas de sequências diferentes; detecção no uso + realocação; caches npm seguros para concorrência | ISO-004 (A e B limpas, ao mesmo tempo) |
| Subida simultânea da mesma cópia | Processos duplicados, `instance.json` disputado | Uma sobe; a outra sai com código 2 "outra operação em andamento" | `.balcao/lock` com `O_EXCL` | ISO-004b |
| Derrubada durante a subida (mesma cópia) | Derrubar o que está sendo criado | Derrubada recusada (código 2) com instrução; subida conclui | Trava | ISO-004c |
| Subida durante a derrubada (mesma cópia) | Idem | Subida recusada (código 2) | Trava | Estrutural (mesma trava; simétrico ao ISO-004c) |
| Alocação concorrente de portas | Duas cópias testam a mesma porta livre | Uma realoca | Teste de bind + detecção de `EADDRINUSE`/"port is already allocated"; ≤ 3 tentativas | ISO-018c (janela de corrida injetada), ISO-004 |
| Criação concorrente de recursos Docker | Nomes iguais | Impossível por construção | Projeto/volume/rede = `balcao-<id>` | ISO-004, ISO-006 |
| Atualização concorrente de estado | Arquivo truncado | Último escritor vence, arquivo sempre íntegro | Escrita atômica (`tmp.<pid>` + `rename`) sob a trava | ISO-004b |
| Comandos de leitura (`status`) durante subida/derrubada | Ler estado intermediário | Mostra o estado **observado** | `status` não usa trava e não escreve | ISO-020 |
| Recuperação após falha | Retentar sobre lixo parcial | Nova subida reconcilia | Rollback do que a execução iniciou; reconciliação idempotente | ISO-020 |

Não existe trava entre cópias. Um recurso compartilhado de coordenação **não** foi introduzido: as colisões possíveis entre cópias (só portas) são resolvidas localmente por cada uma.

## 2. Falhas parciais

| Falha | Associada a | Recursos parciais | Disponível indevidamente? | Recuperação | Outras cópias |
|---|---|---|---|---|---|
| Instalação (`npm ci`) | cópia (log `.balcao/logs/install-*.log`) | `node_modules` incompleto (sem carimbo) | Não (código 1) | Nova subida reinstala | Intactas |
| Colisão de porta | cópia | nenhum processo iniciado na porta | Não | Realoca (≤ 3) ou código 1 | Intactas (processo externo intacto) |
| Container / banco | cópia (`compose.log`) | container do projeto | Não | Nova subida; dados mantidos | Intactas |
| Migration (OP-26) / seed (OP-25) | cópia | banco migrado parcialmente (transacional por migration) | Não; apps não iniciam | Corrigir e subir de novo | Intactas |
| Aplicação / worker não fica pronto (OP-20, ISO-020) | cópia | processos desta execução encerrados (rollback) | Não; `state=failed` | Nova subida | Intactas (ISO-020: A READY durante as falhas de B) |
| Interrupção (Ctrl+C, ISO-020/OP-24) | cópia | rollback; código 130 | Não | Nova subida | Intactas |
| Estado corrompido / desatualizado (ISO-019) | cópia | — | — | Regenerado; registros alheios descartados sem sinal | Intactas (processos de A vivos após `up`/`down` da cópia copiada) |
| Projeto Compose de outra raiz com o mesmo nome | cópia | nenhum | Não; código 2 | Definir `BALCAO_INSTANCE` | Não tocada |

Não há limpeza abrangente em nenhum caminho: nada de `docker system prune`, `docker rm $(docker ps -aq)`, `pkill`/`killall`, ou encerramento por porta/nome.

## 3. Diagnóstico de colisões

| Sintoma | Onde olhar | O que fazer |
|---|---|---|
| `[PORTAS] … -> … (porta gravada ocupada por outro processo)` | saída da subida | Nada: a cópia mudou de porta; use as URLs novas |
| `porta N (definida em BALCAO_X_PORT) ocupada` | código 1 | Escolher outra porta ou remover a variável |
| `outra operação ("npm run up", PID n) está em andamento nesta cópia` | código 2 | Esperar ou Ctrl+C na outra; se o PID não existe, a trava é abandonada automaticamente |
| `o projeto Compose "balcao-…" pertence a outra cópia` | código 2 | `BALCAO_INSTANCE=<outro-id>` nesta cópia |
| `.balcao/ veio de outra cópia (copiada|movida: …)` | aviso | Nada (regenerado); se movida, derrubar o projeto antigo com o comando indicado |
| `instância órfã de pasta inexistente` | aviso de `up`/`status` | `docker compose -p <projeto> down` (+ `-v` para apagar os dados) |
| `processos desta cópia sem registro do harness` | código 1 | Encerrar os PIDs listados (o harness não encerra o que não registrou) |

## 4. Injeção de falha para testes

`BALCAO_TEST_RACE=<api|web>:<ms>` alarga a janela entre "porta livre" e "processo iniciado" (máx. 30 s), imprimindo `[TESTE]`. Só existe para provar a realocação em corrida (ISO-018c); não altera nenhum outro comportamento. Segue o precedente do Passo 5 (`BALCAO_PRECHECK_FAKE_NODE_VERSION`).
