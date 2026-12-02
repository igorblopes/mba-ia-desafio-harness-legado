# 05 — Isolamento de Dados, Mensageria e Workers

> Decisão: [ADR-004](../architecture/adr/ADR-004-persistencia-e-recursos-por-copia.md). Cenários: ISO-007, ISO-008, ISO-009, ISO-010, ISO-012, ISO-013.

## 1. Persistência

Nível escolhido: **um Postgres por cópia** (o brief aceita "outra base no mesmo Postgres ou outro Postgres"). É isolamento **físico**: container, volume, rede e porta próprios. Não existe servidor compartilhado e, portanto, nenhuma operação de ciclo de vida de uma cópia pode derrubar o banco da outra.

| Garantia | Como |
|---|---|
| Destino correto | `DATABASE_URL` gerada de `instance.json` (`127.0.0.1:<Pd>/balcao_<slug>_<hash>`); aplicada explicitamente aos processos (variável do shell não vence) |
| Migrations no destino | `npm run db:migrate` com o `.env` da cópia; `assertTarget` confere host:porta antes |
| Banco de testes | `<banco>_test` criado no Postgres da própria cópia |
| Seed | Idempotente; roda no banco da cópia (ISO-008: 2ª subida cria 0 registros) |
| Configuração inválida | `.env` de outra cópia é regravado (ISO-019b); URL apontando para fora da cópia é corrigida ou recusada |
| Encerramento | `down` remove container e rede **do projeto da cópia**; volume mantido; `--purge` apaga só volume com o rótulo desta instância |

**Prova por operação real (ISO-007)**: com o cliente da seed logado nas duas cópias, criou-se `ISO-007 A <tag>` em A e `ISO-007 B <tag>` em B. Cada chamado aparece só na lista da própria cópia; o id de A consultado na API de B dá 404 (e vice-versa); a consulta direta a cada Postgres encontra só o registro da cópia; uma resposta de atendente criada em A existe no banco de A e não no de B. As contas iguais da seed **não** foram usadas como evidência de nada.

## 2. Mensageria

**Não aplicável, com evidência (ISO-009)**: nenhuma biblioteca de broker em `api/package.json` ou `web/package.json` (busca por amqp, kafka, bull, redis, rabbit, nats, sqs, pubsub, mqtt, zeromq); o worker (`api/src/jobs/triage-worker.ts`) faz *polling* na tabela `Ticket` (`triageStatus: 'pending'`) do banco de `DATABASE_URL`. Não há filas, exchanges, tópicos, consumer groups, DLQ nem retry de broker. A "fila" é isolada pelo banco (item anterior).

## 3. Workers

| Exigência | Como é atendida |
|---|---|
| Configuração da cópia | Iniciado pelo harness com `cwd=<raiz>/api`, `--env-file=.env` e as chaves de `api/.env` aplicadas ao ambiente do processo |
| Serviços correspondentes | Só fala com o Postgres de `DATABASE_URL` (não abre porta) |
| Só tarefas autorizadas | Só enxerga os chamados do banco da cópia |
| Logs da instância | `<raiz>/.balcao/logs/worker.log` |
| Encerramento independente | SIGTERM ao grupo do processo registrado e validado (propriedade = PID + grupo + linha de comando dentro de `<raiz>/`) |
| Sem duplicação | A subida mantém o worker vivo com a mesma configuração; registro de PID morto ou alheio é descartado sem sinalizar; processos desta cópia sem registro bloqueiam a subida |
| Regras de negócio | **Inalteradas** (o código do worker não foi tocado no Passo 6) |

**Prova (ISO-010)**: chamado "Fatura em dobro, urgente" criado em A → triado em A (`billing/urgent`, exibido no front como "Financeiro / prioridade Urgente"). O worker de B foi morto (SIGKILL no grupo registrado da cópia de teste) e um chamado criado em B ficou `pending` por 4 intervalos de triagem — o worker de A, no ar, **não** o processou. `npm run status` em B mostrou DEGRADED (worker FAILED); `npm run up` em B reiniciou só o worker (API e front mantidos) e o chamado foi triado. O log do worker de A contém o id do chamado de A e não o de B; o de B, o contrário.

## 4. Anexos

`UPLOAD_DIR=<raiz>/.balcao/uploads` (caminho absoluto visível no host, informado pela subida). ISO-013: anexo `.txt` enviado em A aparece só em `copia-a/.balcao/uploads`; a pasta global `/tmp/balcao/uploads` da baseline não recebe arquivos.

## 5. Sessões e autenticação

| Mecanismo | Situação | Interferência entre cópias |
|---|---|---|
| Token JWT no `localStorage` (`token`, `user`) | `localStorage` é por **origem** (esquema+host+porta) | Fronts em portas diferentes têm armazenamentos diferentes |
| Cookies | Não usados (verificado no navegador: 0 cookies) | — (cookies seriam compartilhados por host, mesmo com portas diferentes) |
| Segredo JWT | Era `dev-secret` para todas as cópias e `requireAuth` não confere se o usuário existe: **um token de admin emitido por A era aceito pela API de B** com papel admin | Agora `dev-secret-<id>` por cópia → token de A dá 401 em B (ISO-012) |
| CORS | Por cópia; origem cruzada recusada | ISO-011 |

Nada foi enfraquecido: CORS continua com uma única origem; autenticação e autorização intocadas (só o valor do segredo de desenvolvimento passou a ser por cópia; segredo definido pelo usuário é preservado). **ISO-012** (Chromium, um único perfil): cliente logado no front de A e admin no front de B ao mesmo tempo; recarregar A mantém o cliente e só os chamados de A; limpar a sessão de B não afeta A.

## 6. Limitação

Mudar o `JWT_SECRET` na primeira subida do Passo 6 invalida tokens já emitidos (expiração de 8 h; basta entrar de novo).
