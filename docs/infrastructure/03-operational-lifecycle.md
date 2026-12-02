# 03 — Ciclo de Vida Operacional

> Passo 5 · 2026-12-02. Contratos: [architecture/06](../architecture/06-operational-contracts.md). Este documento descreve o comportamento **efetivamente implementado**; as diferenças em relação ao contrato estão em §8.

## 1. Pré-requisitos

| Pré-requisito | Versão | Verificação (`up`) | Falha |
|---|---|---|---|
| Linux ou macOS (WSL 2 no Windows) | — | `process.platform`; Windows nativo gera **aviso** (Q-27) | — |
| Node.js | ≥ 22.12 | `process.version` | código 2 |
| npm | o do Node 22 (validado com 10.9.9) | `npm --version` | código 2 |
| Git, e a pasta é a raiz de uma cópia de trabalho | — | `git rev-parse --show-toplevel` = raiz do script | código 2 |
| `ps` (procps) | — | `ps -o pid= -p <pid>` | código 2 |
| Docker CLI | validado com 29.9.3 | `docker --version` | código 2 |
| Docker Compose v2 | validado com v5.7.1 | `docker compose version` | código 2 |
| Daemon Docker acessível sem `sudo` | — | `docker info` | código 2 |
| Arquivos versionados (compose, `.env.example`, lockfiles) | — | existência | código 2 |
| Rede (npm registry, Docker Hub, engines do Prisma) | — | implícita: falha da etapa que precisar | código 1 com a etapa |

## 2. `npm run up`

Executar na raiz da cópia (o `npm run` procura o `package.json` mais próximo). De uma subpasta: `npm --prefix <raiz> run up` ou `node <raiz>/harness/env/up.mjs` — a raiz é calculada pelo caminho do script, não pelo diretório corrente (OP-06).

| # | Etapa | O que faz | Idempotência |
|---|---|---|---|
| 1 | Pré-requisitos | §1 | — |
| 2 | Configuração | Valida `BALCAO_*` e o `api/.env` mesclado | Nada é escrito se inválido |
| 3 | Processos sem registro | Recusa subir se há processos desta cópia (tsx/vite com o caminho dela) que o harness não registrou | — |
| 4 | Estado local | Cria `.balcao/`, grava `instance.json` e `state.json=initializing` | — |
| 5 | `api/.env` | Cria a partir do `.env.example` ou corrige só as chaves gerenciadas | Sem mudança → "sem alterações" |
| 6 | Dependências | `npm ci --no-audit --no-fund` em `api/` e `web/` quando o carimbo diverge; antes, para os processos da cópia | Carimbo válido → pula (≈0 s) |
| 7 | Cliente Prisma | `npm run db:generate` se instalou `api/` ou o cliente falta | — |
| 8 | Postgres | Porta livre ou já do projeto; `docker compose -p <proj> up -d --wait` | Container existente é reaproveitado |
| 9 | Migrations | `npm run db:migrate` (`prisma migrate deploy`) no banco da cópia | "nenhuma pendente" |
| 10 | Banco de testes | Cria `<banco>_test` se falta e aplica as migrations | Já existe → só confere |
| 11 | Seed | `npm run seed` | `0 registro(s) criado(s)` |
| 12 | API → worker → front | Para cada um: registro válido + mesma configuração + pronto → **mantido**; senão inicia (porta precisa estar livre) e espera readiness | Sem duplicação (OP-04) |
| 13 | Relatório | Endereços, banco, container, volume, pasta de anexos, PIDs, IA, contas, logs, comandos | — |

Saída real (2ª subida, abreviada): ver [05 §3](05-reproducibility-evidence.md).

### Readiness

| Componente | Critério | Limite | Intervalo |
|---|---|---|---|
| Postgres | `healthcheck` `pg_isready` → `healthy` (Compose `--wait`) | 90 s (`BALCAO_TIMEOUT_DB_MS`) | 2 s |
| API | `GET /api/health` = 200 **e** `{status: ok, db: ok}` (o endpoint já consulta o banco) | 60 s | 0,5 s |
| Worker | linha `worker de triagem rodando` no log + processo vivo por 2 × `TRIAGE_INTERVAL_MS` + 0,5 s sem `erro no worker` | 30 s | 0,25 s |
| Front | `GET http://localhost:<porta>/` = 200 | 60 s | 0,5 s |

Em todos: se o processo morre durante a espera, a falha é imediata, com o fim do log. Nenhum `sleep` fixo é usado como garantia; o único tempo fixo (worker) é derivado do intervalo do próprio worker e combinado com a sondagem do log. Nenhum endpoint foi criado.

## 3. Estados

| Estado | Significado | Onde aparece |
|---|---|---|
| STARTING | container do banco rodando sem `healthy` ainda | `status` |
| RUNNING | processo vivo e da cópia, mas a sondagem HTTP falha | `status`, reconciliação do `up` |
| READY | pronto para operar | `up`, `status` |
| FAILED | registro aponta para PID morto/alheio, container parado ou subida falhou | `status`, `state.json` |
| STOPPED | nada em execução | `down`, `status` (código 3) |

Global (`status`): READY se todos READY; STOPPED se todos STOPPED; senão DEGRADED (código 1). O estado é **sempre recalculado por observação**; `state.json` guarda só a última intenção (`initializing`, `ready`, `failed`, `stopped`) e é mostrado como "Último registro".

## 4. Códigos de saída

| Comando | 0 | 1 | 2 | 3 | 130 |
|---|---|---|---|---|---|
| `up` | READY | falha de execução (instalação, banco, migration, seed, app, timeout, porta ocupada, processos sem registro) | pré-requisito, configuração inválida, uso incorreto | — | interrompido (Ctrl+C/SIGTERM) |
| `down` | encerrado ou nada a encerrar | algum recurso não pôde ser encerrado ou Docker indisponível | uso incorreto | — | — |
| `status` | READY | DEGRADED | uso incorreto | STOPPED | — |

`npm run` propaga o código do script (verificado: `npm run down -- --tudo` → 2). Os scripts não usam pipelines; o código de cada subprocesso é lido diretamente e nunca substituído por um comando posterior.

## 5. Falhas na subida

| Falha | Detecção | Mensagem | Código | Estado resultante | Recuperação |
|---|---|---|---|---|---|
| Pré-requisito ausente | verificador | `ERRO [pré-requisitos]` com esperado/encontrado/como resolver | 2 | nada criado | instalar e repetir |
| Configuração inválida | validação antes de escrever | `ERRO [configuração]` + chave | 2 | nada criado/alterado | corrigir `api/.env` ou `BALCAO_*` |
| Processos da cópia sem registro | `ps` + caminho da cópia | lista de PIDs | 1 | nada iniciado | encerrar os processos indicados |
| `npm ci` falha | código ≠ 0 | fim do log do npm | 1 | carimbo removido; lockfile intacto | rede/lock; repetir |
| `npm ci` altera lockfile | hash antes/depois | lockfile e hashes | 1 | — | `git checkout -- <lock>` |
| Porta do banco ocupada por terceiros | sondagem TCP | `porta N ocupada…` | 1 | nada iniciado | liberar a porta (o harness não mata) |
| Banco não fica saudável | `--wait` ≠ 0 | fim do `docker compose logs` | 1 | container mantido | ver log e repetir |
| Migration falha | código ≠ 0 | fim do log do Prisma | 1 | apps não iniciados; dados mantidos | corrigir; `prisma migrate resolve` se a migration ficou marcada como falha |
| Seed falha | código ≠ 0 | fim do log | 1 | apps não iniciados | corrigir e repetir (seed idempotente) |
| Porta da API/front ocupada | sondagem TCP | `porta N ocupada…` | 1 | rollback dos iniciados | liberar a porta |
| API/front/worker não ficam prontos | sondagem + vida do processo | etapa, motivo e fim do log | 1 | rollback dos iniciados nesta execução; `state=failed`; banco no ar | `npm run up` de novo (OP-21) |
| Interrupção | `SIGINT`/`SIGTERM` | `interrompido` + `ROLLBACK` | 130 | rollback; `state=failed` | `npm run up` |

Rollback = encerrar **só** os serviços que a própria execução iniciou. Serviços que já estavam no ar e foram mantidos, o container e o volume não são tocados. Não há limpeza global.

## 6. `npm run down`

1. Lê `.balcao/instance.json` (na falta, a mesma configuração da subida).
2. Para web, worker e API: valida o registro (PID vivo, líder do próprio grupo, linha de comando igual à registrada e contendo o caminho da cópia); envia `SIGTERM` ao grupo; espera até 10 s; `SIGKILL` no grupo se preciso. Registro de PID morto ou alheio é **descartado sem sinalizar** (OP-23).
3. Processos desta cópia sem registro: **avisa**, não encerra.
4. `docker compose -p <proj> -f <compose> down` (container e rede); com `--purge`, `down --volumes`.
5. Confere containers/redes restantes do projeto; atualiza `state.json`.
6. Idempotente: nada a encerrar → código 0 (OP-12).

API e worker registram `API recebeu SIGTERM, encerrando` / `API encerrada` e `worker recebeu SIGTERM, encerrando` / `worker encerrado` (evidência EVD-P5-133).

## 7. Persistência

| Recurso | Preservado no `down` | Na re-subida | Remoção autorizada |
|---|---|---|---|
| Volume `<proj>_pgdata` (bancos `balcao` e `balcao_test`) | Sim | Reaproveitado; migrations/seed só completam o que falta | `npm run down -- --purge` |
| Anexos (`UPLOAD_DIR`, hoje `/tmp/balcao/uploads`) | Sim | — | Manual (pasta compartilhada até o Passo 6; `--purge` não a apaga) |
| `api/.env` | Sim | Mesclado | Manual |
| `node_modules` | Sim | Reutilizado se o carimbo confere | Manual |
| `.balcao/logs` | Sim (anexado a cada execução) | — | Manual |
| `.balcao/run/*.json` | Removidos ao encerrar | Recriados | — |
| Container e rede | Removidos | Recriados | `down` |

| Situação | Comportamento |
|---|---|
| Encerramento normal | Dados mantidos |
| Reinicialização (`down` → `up`) | Mesmos dados (OP-22) |
| Recuperação de falha | `up` reconcilia; nada é apagado |
| Reinício completo de dados | Só com `--purge`, explícito (OP-27) |

## 8. Diferenças em relação ao contrato do Passo 3

| Contrato | Implementado | Motivo |
|---|---|---|
| `npm run gates` | Não existe | Passo 7 |
| Hook ativado pela subida | Não | Passo 8.11/9 (R-41) |
| ID `slug+hash`, portas dinâmicas, `UPLOAD_DIR`/`CORS_ORIGIN` por cópia | Não; valores padrão parametrizáveis | Passo 6 |
| `npm ci` na raiz | Só quando a raiz tiver lockfile | A raiz não tem dependências até o Passo 7 |
| Executar `npm run up` de qualquer subpasta | Só da raiz (ou `--prefix`); scripts aceitam qualquer `cwd` | Limitação do `npm run` |
| Realocar porta uma vez em corrida | Falha com mensagem | Portas fixas no P5; realocação é do Passo 6 |
| `down --purge` remove `.balcao/uploads` | Remove só o volume | Anexos ainda em `/tmp/balcao/uploads`, compartilhado |
| Estados do `status` | Acrescentados STARTING/RUNNING por componente | Pedido do roteiro do Passo 5 |

## Atualização do Passo 6 (2026-12-02)

Fluxo da subida e da derrubada estendido para várias cópias (identidade, trava local, colisões, alocação/realocação de portas, verificação front→API, propriedade de projetos pelo `working_dir`): [isolation/06](../isolation/06-instance-lifecycle.md). Códigos de saída mantidos; o código 2 cobre também "outra operação em andamento nesta cópia".
