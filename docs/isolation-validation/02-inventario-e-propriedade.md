# 02 — Inventário de recursos e matriz de propriedade

> Passo 16 · 2026-12-03. Recursos **observados em runtime** nas cópias A (`ws-a/balcao`, clone), B (`ws-b/balcao`, worktree de A) e C (`ws-a/balcao-2`) da suíte `npm run test:isolation:adversarial` (evidências em `resultados.json` e `CFG-001-configuracao-efetiva.json`). Índice: [README](README.md).

Classes: **EXCLUSIVO** da instância · **COMPARTILHADO IMUTÁVEL** · **COMPARTILHADO CONTROLADO** · **EXTERNO** · **INDETERMINADO**.

## 1. Inventário

| Recurso | Identificação | Propriedade (como se prova) | Classe | Ciclo de vida | Estratégia | Evidência |
|---|---|---|---|---|---|---|
| Identidade | `balcao-66acd7cc` (A), `balcao-7dc22fae` (B), `balcao-2-169181a4` (C) | realpath da raiz | EXCLUSIVO | Estável enquanto a pasta não muda | Hash do caminho | IDN-001 |
| Raiz | `<raiz>` real (link resolvido) | `harness/env/lib/context.mjs` pelo caminho do script | EXCLUSIVO | Pasta | realpath | IDN-001 (link, subpastas, fora) |
| Porta da API | 20000–32767, ex.: A 27879, B 26450, C 23090 | Socket em escuta do grupo do processo (P16) | EXCLUSIVO | Gravada em `instance.json`; reaproveitada se livre | Sequência por id; realocação ≤ 3 | CFG-001, PRT-002/003 |
| Porta do front | idem (A 28400, B 31755, C 27923) | idem | EXCLUSIVO | idem | idem; Vite `--strictPort` | PRT-001, CON-004 |
| Porta do Postgres | idem, só em `127.0.0.1` (A 30936, B 30298, C 21435) | Publicação do container do projeto | EXCLUSIVO | idem | idem; erro do Compose → realoca | CON-001 |
| Projeto Compose | `balcao-<id>` | Rótulo `com.docker.compose.project.working_dir` = raiz | EXCLUSIVO | Criado pela subida; container removido pelo `down` | `-p` em todo comando | IDN-002/003 |
| Container | `balcao-<id>-db-1` | Projeto + `working_dir` + `dev.balcao.instance` | EXCLUSIVO | `up`/`down` | Nome derivado do projeto | CON-001, FLT-001 |
| Rede | `balcao-<id>_default` | Rótulo do projeto | EXCLUSIVO | `up`/`down` | Por projeto | LFC-001 |
| Volume | `balcao-<id>_pgdata` | Rótulos do projeto e `dev.balcao.instance` | EXCLUSIVO | Mantido no `down`; removido só no `down --purge` | Por projeto | LFC-001, LFC-005 |
| Banco e banco de testes | `balcao_<slug>_<hash>` e `…_test` | Postgres da cópia | EXCLUSIVO | Volume | Um Postgres por cópia (ADR-004) | DAT-001, ISO-008 |
| Fila de triagem | Tabela `Ticket` (`triageStatus=pending`) | Banco da cópia | EXCLUSIVO | Banco | Sem broker | JOB-001/002, ISO-009 |
| Processos API, worker, front | Grupos com líder registrado em `.balcao/run/<svc>.json` | PID vivo + líder do grupo + linha de comando + binário em `<raiz>/` | EXCLUSIVO | `up`/`down` | Nunca por porta | PRC-001, PRC-003 |
| `api/.env` | Arquivo da cópia (ignorado) | Chaves gerenciadas derivadas de `instance.json` | EXCLUSIVO | Persistente | Regerado a cada subida | CFG-001..003 |
| Variáveis efetivas | `/proc/<pid>/environ` | `.env` da cópia aplicado sobre o shell | EXCLUSIVO | Processo | `apiEnv()`, `VITE_API_URL` da cópia | CFG-001, CFG-002 |
| Segredo JWT | `dev-secret-<id>` | Derivado do id | EXCLUSIVO | `.env` | Por cópia (INC-001) | CFG-001/002 |
| Anexos | `<raiz>/.balcao/uploads` | Caminho dentro da raiz | EXCLUSIVO | Mantido no `down`; apagado no `--purge` | Gerenciado | ISO-013, LFC-005 |
| Estado | `.balcao/instance.json`, `state.json`, `run/`, `install/` | `rootKey` gravado | EXCLUSIVO | Persistente | Escrita atômica; estado de outra raiz descartado | ISO-019, PRC-003 |
| Trava | `.balcao/lock` | PID vivo + comando do harness em `<raiz>/` (P16) | EXCLUSIVO | Uma operação | O_EXCL; abandonada é substituída | CON-003, PRC-002 |
| Logs | `.balcao/logs/*.log` | Dentro da raiz | EXCLUSIVO | Persistentes (append) | Por cópia | ART-001, JOB-001 |
| `node_modules` | `<raiz>/node_modules`, `api/…`, `web/…` (B tem os próprios) | realpath dentro da raiz | EXCLUSIVO | `npm ci` pela subida | Carimbo por lockfile | ART-001 |
| Temporário dos gates | `os.tmpdir()/balcao-gates-<id>-XXXX` | `mkdtemp` por execução | EXCLUSIVO por execução | Removido ao fim | Nome único | GAT-001, GAT-004 |
| Hook | `core.hooksPath=.githooks` | Configuração Git **compartilhada** pelas worktrees | COMPARTILHADO CONTROLADO | Gravado pela subida (idempotente) | Caminho relativo: cada worktree usa o próprio `.githooks/` | ISO-001 (worktree) |
| Objetos e refs do Git | `.git` de A (B é worktree) | — | COMPARTILHADO CONTROLADO | Git | Mecanismo oficial do avaliador | IDN-001 |
| Daemon Docker | Socket do usuário | — | COMPARTILHADO CONTROLADO | Host | Comandos sempre com `-p`; nada global | EXT-001 |
| Imagem `postgres:16` | Cache do Docker | — | COMPARTILHADO IMUTÁVEL | Host | Só leitura | CON-001 |
| Cache do npm / engines Prisma | `~/.npm`, caches de download | Endereçado por conteúdo | COMPARTILHADO IMUTÁVEL | Host | `npm ci` concorrente seguro (CON-001) | CON-001 |
| Credencial do Postgres | `balcao/balcao` | Pública de desenvolvimento | COMPARTILHADO IMUTÁVEL | — | Cada cópia tem o próprio servidor | TB-ISO-03 |
| CPU, memória, faixa de portas | Host | — | COMPARTILHADO (capacidade) | — | Desempenho não é isolamento lógico | GAT-004 |
| Processos, containers e portas de terceiros | Recursos de controle `p16-controle-<tag>` | Não pertencem ao Balcão | EXTERNO | Do dono | Nunca tocados | EXT-001 |
| `/tmp/balcao/uploads` (modelo antigo) | Caminho fixo do `.env.example` | — | EXTERNO (não usado) | — | Substituído pelo gerenciado | ART-001 |

Nenhum recurso ficou INDETERMINADO.

## 2. Recursos compartilhados: análise

| Recurso | Por que existe | Estado mutável | Como a propriedade é estabelecida | Uma cópia altera o da outra? | Compromete a independência? | Evidência |
|---|---|---|---|---|---|---|
| `core.hooksPath` das worktrees | `git worktree` compartilha `.git/config` | Um valor de configuração | Valor relativo (`.githooks`) igual para todas | Sim, mas grava o mesmo valor | Não | Subidas de A e B em todos os cenários |
| Objetos Git | Mecanismo do avaliador (`git worktree add`) | Refs e objetos | Branch própria por worktree | Commits de uma aparecem no log da outra (normal) | Não para o ambiente | — |
| Daemon Docker | Único no host | Containers, redes, volumes | Rótulos `working_dir` e `dev.balcao.instance` | Só se alguém usar comandos fora do harness (TB-ISO-01) | Não pelos comandos do harness | IDN-002/003, LFC-002, EXT-001 |
| Imagem e caches | Evitar download repetido | Não (conteúdo endereçado) | — | Não | Não | CON-001 |
| Faixa de portas 20000–32767 | Portas dinâmicas | Sockets | Dono do socket em escuta (P16) | Pode ocupar uma candidata da outra; tratado no uso | Não (PRT-001..003) | PRT-*, CON-004 |

## 3. Configuração efetiva (lida do processo)

| Configuração | Cópia A | Cópia B | Origem | Resultado esperado |
|---|---|---|---|---|
| `DATABASE_URL` (API e worker) | `…@127.0.0.1:<db A>/balcao_balcao_66acd7cc` | `…@127.0.0.1:<db B>/balcao_balcao_7dc22fae` | `api/.env` gerenciado sobre o shell | Banco da própria cópia (OK) |
| `PORT` | porta da API de A | porta da API de B | idem | Própria (OK) |
| `UPLOAD_DIR` | `<A>/.balcao/uploads` | `<B>/.balcao/uploads` | idem | Própria (OK) |
| `CORS_ORIGIN` | `http://localhost:<front A>` | `http://localhost:<front B>` | idem | Próprio front (OK) |
| `JWT_SECRET` | `dev-secret-<id A>` | `dev-secret-<id B>` | idem | Distintos (OK) |
| `VITE_API_URL` (Vite) | `http://localhost:<API A>` | `http://localhost:<API B>` | `serviceSpec('web')` | Própria API (OK) |
| Ferramentas dos gates | `<A>/node_modules/...` | `<B>/node_modules/...` | campo `bin` do pacote da cópia | Da própria cópia (OK) |

Valores numéricos por execução estão em `CFG-001-configuracao-efetiva.json` (segredos mascarados). Com o shell exportando os valores de A, B continuou usando os próprios (CFG-002).
