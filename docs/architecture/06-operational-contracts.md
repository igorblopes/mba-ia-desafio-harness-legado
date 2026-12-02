# 06 — Contratos Operacionais

> Arquitetura operacional: [05](05-operational-architecture.md). O brief não fixa nomes de comandos; os nomes seguem a convenção já usada no repositório (scripts npm) e ficam num `package.json` **na raiz** ([ADR-001](adr/ADR-001-arquitetura-geral-do-harness.md)). `npm run <x>` não precisa de instalação prévia porque os scripts do harness não têm dependências de runtime.

## 1. Comandos públicos

| Comando | Equivalente direto | Uso |
|---|---|---|
| `npm run up` | `node harness/env/up.mjs` | Subir/reconciliar a cópia |
| `npm run down` | `node harness/env/down.mjs` | Derrubar a cópia (`-- --purge` apaga banco e anexos da cópia) |
| `npm run status` | `node harness/env/status.mjs` | Estado e endereços da cópia |
| `npm run gates` | `node harness/gates/run.mjs` | Todas as verificações (comando entregue ao kit) |

Total: **4 contratos**. Um "doctor" separado não foi criado: a verificação de pré-requisitos é a primeira etapa de `up` e `status` mostra o diagnóstico ([16](16-architecture-tradeoffs.md), T-10).

### 1.1 `npm run up`

| Campo | Contrato |
|---|---|
| Responsabilidade | Deixar API, worker, front e Postgres **desta cópia** no ar, com banco migrado, seed carregada e hook ativo |
| Pré-condições | [05 §1](05-operational-architecture.md); executar em qualquer subpasta da cópia (a raiz é resolvida pelo Git) |
| Entradas | Nenhuma obrigatória. Opcionais: `BALCAO_INSTANCE` (sobrescreve o ID), `BALCAO_TIMEOUT_*`; chaves não gerenciadas de `api/.env` (ex.: `AI_MODE`, `OPENAI_API_KEY`) são preservadas |
| Comportamento | Sequência de [05 §2](05-operational-architecture.md) |
| Saídas | Uma linha por etapa durante a execução; ao final, o relatório de §2 |
| Exit codes | `0` disponível · `1` falha de execução (etapa indicada) · `2` pré-requisito ausente/uso incorreto · `130` interrompido |
| Efeitos colaterais | Cria/atualiza `.balcao/`, `api/.env`, `node_modules` (raiz, api, web), projeto Compose `balcao-<id>` (container, rede, volume), configura `core.hooksPath` |
| Idempotência | Reexecutar sem derrubar: termina com 0, não duplica processos nem dados da seed, mantém portas |
| Falhas | Mensagem `ERRO [etapa]: causa` + caminho do log + ação sugerida |
| Isolamento | Só cria recursos com o ID da instância; nunca lê/escreve estado de outra cópia |

### 1.2 `npm run down`

| Campo | Contrato |
|---|---|
| Responsabilidade | Encerrar tudo que a subida desta cópia iniciou |
| Pré-condições | Nenhuma (funciona com estado ausente ou parcial) |
| Entradas | `--purge` (opcional): também `down -v` e remoção de `.balcao/uploads` |
| Comportamento | [05 §6](05-operational-architecture.md) |
| Saídas | Lista do que foi encerrado e do que já não existia |
| Exit codes | `0` encerrado ou nada a encerrar · `1` algum recurso da cópia não pôde ser encerrado (indicado) · `2` uso incorreto |
| Efeitos colaterais | Processos e container/rede da cópia removidos; volume e anexos mantidos (exceto `--purge`) |
| Idempotência | Sim |
| Isolamento | Só PIDs validados desta cópia e o projeto Compose `balcao-<id>` |

### 1.3 `npm run status`

| Campo | Contrato |
|---|---|
| Responsabilidade | Informar estado real e endereços da cópia; diagnóstico rápido |
| Entradas | `--json` (opcional, para agentes/scripts) |
| Saídas | Mesmo bloco de identificação de §2 + estado por serviço (vivo/saudável, PID, porta, log) |
| Exit codes | `0` disponível · `1` degradado/falha · `3` parada |
| Efeitos colaterais | Nenhum (somente leitura) |

### 1.4 `npm run gates`

| Campo | Contrato |
|---|---|
| Responsabilidade | Rodar todas as verificações (G1–G10 + regras próprias) e listar violações |
| Pré-condições | Dependências instaladas (feito por `up`); não exige serviços no ar nem `.env` |
| Entradas | `--only <IDs>`, `--profile <nome>` (ex.: `pre-commit`), `--list` |
| Comportamento | [09](09-gates-architecture.md) |
| Saídas | Diagnósticos por unidade, resumo por regra e, **por último**, a lista `ID arquivo [detalhe]` |
| Exit codes | `0` todas passaram · `1` há violações · `2` erro operacional (ferramenta ausente, configuração inválida, escopo vazio, falha de parsing) — prevalece sobre `1` |
| Efeitos colaterais | Nenhum no working tree (relatórios temporários em `os.tmpdir()`; caches em `node_modules/.cache`) |
| Idempotência | Sim; resultado determinístico (RNF-03*) |
| Isolamento | Opera só sobre a cópia onde é executado (raiz resolvida a partir do próprio script) |

## 2. Relatório ao fim da subida

Informações exigidas (RF-02) e úteis a agentes, sem segredos reais:

```text
Balcão no ar — cópia "copia-a" (instância balcao-copia-a-1a2b3c4d)
  API ........ http://localhost:40123        (health: http://localhost:40123/api/health)
  Front ...... http://localhost:51234
  Banco ...... postgresql://balcao:balcao@127.0.0.1:55123/balcao_copia_a_1a2b3c4d
               (container balcao-copia-a-1a2b3c4d-db-1, volume balcao-copia-a-1a2b3c4d_pgdata)
  Anexos ..... /home/aval/copia-a/.balcao/uploads
  Worker ..... PID 41877 (log .balcao/logs/worker.log)
  IA ......... fake (sem chave)
  Hook ....... pre-commit ativo (core.hooksPath=.githooks)
  Contas da seed: admin@balcao.dev / Admin@123 · agente@balcao.dev / Agente@123 · cliente@balcao.dev / Cliente@123
  Logs ....... .balcao/logs/
  Derrubar ... npm run down        Estado ... npm run status        Gates ... npm run gates
```

Valores ilustrativos. A senha do Postgres e as contas da seed são credenciais **públicas de desenvolvimento** (brief e `docker-compose.yml`); nenhuma chave real é impressa.

## 3. Variáveis geradas em `api/.env` (chaves gerenciadas)

| Chave | Valor por cópia | Padrão atual preservado no código |
|---|---|---|
| `DATABASE_URL` | `postgresql://balcao:balcao@127.0.0.1:<P_db>/<db>` | — |
| `DATABASE_URL_TEST` | mesmo servidor, `<db>_test` | — |
| `PORT` | `<P_api>` | 4000 |
| `UPLOAD_DIR` | `<raiz>/.balcao/uploads` | `/tmp/balcao/uploads` |
| `CORS_ORIGIN` *(nova)* | `http://localhost:<P_web>` | `http://localhost:5173` |
| `AI_MODE` | `fake` se ausente; valor existente preservado | fake |
| `JWT_SECRET`, `TRIAGE_INTERVAL_MS`, `OPENAI_API_KEY` | Preservados se existirem; senão os do `.env.example` | idem |

O `api/.env.example` continua sendo o modelo (atualizado com `CORS_ORIGIN`). O caminho manual do README antigo continua funcionando para quem quiser (com os padrões atuais).

## Atualização do Passo 5 (2026-12-02)

A implementação segue este documento com as diferenças listadas em [infrastructure/03 §8](../infrastructure/03-operational-lifecycle.md) (sem `gates` nem hook; portas e projeto Compose ainda padrão; banco de testes criado pela subida; estados STARTING/RUNNING no `status`; `down --purge` remove só o volume). O texto acima é preservado como especificação original; o comportamento efetivo e validado está em [infrastructure/03](../infrastructure/03-operational-lifecycle.md) e [04](../infrastructure/04-operational-validation.md).

## Atualização do Passo 6 (2026-12-02)

§3 implementado: `UPLOAD_DIR` e `CORS_ORIGIN` são chaves gerenciadas; **acréscimo**: `JWT_SECRET` também passa a ser por cópia (`dev-secret-<id>`), com preservação do valor definido pelo usuário (ADR-006, atualização do Passo 6). `UPLOAD_DIR` definido pelo usuário fora de `…/.balcao/uploads` é preservado com aviso. `api/.env.example` ganhou `CORS_ORIGIN`. O código 2 de `up`/`down` cobre também a trava da cópia. Contrato efetivo: [isolation/06](../isolation/06-instance-lifecycle.md).

## Atualização do Passo 7 (2026-12-02)

§1.4 implementado (`npm run gates` = `node harness/gates/run.mjs`). Diferenças: `--profile` adiado para o Passo 8.11; acréscimo de `--help` e dos códigos 130/143 (interrupção); "regra obrigatória ainda não implementada" sai com 2 (`INCOMPLETO`). Contrato efetivo: [gates/04](../gates/04-result-and-exit-code-policy.md). Estado: as dez regras estão pendentes; o comando termina `INCOMPLETO` até o Passo 8.
