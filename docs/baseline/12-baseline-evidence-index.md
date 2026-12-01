# 12 — Índice de Evidências da Baseline (Baseline Evidence Index)

> Passo 4 · 2026-12-01. Todas as evidências se referem ao commit `7868619392827d5510f3f04a2de501a0f4d61452` (código idêntico ao upstream `e515681`).

## 1. Protocolo

Formato de cada evidência (referência; campos indisponíveis ficam vazios, nunca inventados):

```yaml
id: EVD-BASE-010
step: 4
category: dependency-installation
repository_commit: 7868619392827d5510f3f04a2de501a0f4d61452
environment_id: B            # A = Windows do Igor, A' = VM de acesso à pasta, B = container descartável
working_directory: api
command: npm ci
environment: { node: 22.23.5, npm: 10.9.9 }
exit_code: 0
status: PASS
result: 185 pacotes; lockfile inalterado
related_requirements: [RO-08]
related_failures: []
```

| Decisão | Regra |
|---|---|
| Versionado | Este índice e os documentos `docs/baseline/01..13` (comando, código de saída, trecho relevante, conclusão). Segue [planning/04](../planning/04-evidence-strategy.md): logs brutos não são versionados |
| Local (não versionado) | Logs brutos de cada comando, logs do kit, JSON dos cenários e captura de tela — guardados nos arquivos do projeto Claude (`passo-4/evidencias/`) |
| Sanitização | Nenhum log contém token JWT, senha além das contas públicas da seed, ou valor de `JWT_SECRET`/`OPENAI_API_KEY`; o `.env.example` só foi exibido com segredos omitidos |
| Reprodução | Cada linha abaixo traz o comando; os logs brutos têm cabeçalho com diretório, comando, início, fim e código de saída |

## 2. Índice

| ID | Amb. | Categoria | Diretório | Comando | Código | Status | Resumo | Documento |
|---|---|---|---|---|---|---|---|---|
| EVD-BASE-001 | navegador | identificação | — | páginas `devfullcycle/…` (`commits/main`, `commit/e515681…`) | — | PASS | upstream `main` tem 1 commit, `e515681`, 0 pais, 124 arquivos | 01 |
| EVD-BASE-002 | navegador | fork | — | páginas `igorblopes/…` (raiz, `commits/main`, `commit/7868619…`) | — | PASS | "Public", "forked from devfullcycle/…", `main` = `7868619` | 01 |
| EVD-BASE-003 | A' | git | raiz | `git status --short`, `branch -vv`, `remote -v`, `rev-parse HEAD`, `log`, `diff --stat`, `ls-files --others`, `tag`, `stash list` | 0 | PASS | árvore limpa, `main`=`origin/main`=`7868619`, sem `upstream` | 01 |
| EVD-BASE-004 | A' | git | raiz | `git merge-base --is-ancestor e515681 HEAD` | 0 | PASS | ancestral | 01 |
| EVD-BASE-005 | A' | git | raiz | `git remote add upstream https://github.com/devfullcycle/mba-ia-desafio-harness-legado` | 0 | PASS | remote criado | 01 |
| EVD-BASE-006 | B | ambiente | — | `uname`, `git/node/npm/docker/compose --version` | 0 | PASS | versões em 02 | 02 |
| EVD-BASE-007 | B | lockfiles | — | `git hash-object` + `sha256sum` dos 6 manifests/locks | 0 | PASS | hashes iniciais | 03 |
| EVD-BASE-008 | A' | transporte | raiz | `git bundle create .git/p4-baseline.bundle --all` + `git clone` no B | 0 | PASS | clone com HEAD `7868619`, 194 arquivos LF, `status` limpo | 02 |
| EVD-BASE-010 | B | instalação | `api` | `npm ci` | 0 | PASS | 185 pacotes, 9 avisos de audit | 03 |
| EVD-BASE-011 | B | instalação | `web` | `npm ci` | 0 | PASS | 56 pacotes, 4 avisos | 03 |
| EVD-BASE-012 | B | instalação | `blackbox` | `npm ci` | 0 | PASS | 37 pacotes, 1 aviso | 03 |
| EVD-BASE-013 | B | integridade | raiz | hashes após `npm ci` e no fim; `git status --porcelain`; `git diff --stat HEAD` | 0 | PASS | idênticos; árvore limpa | 03 |
| EVD-BASE-020 | B | teste | `api` | `npm test` | 0 | PASS | 33/33 | 06 |
| EVD-BASE-021 | B | teste | `blackbox` | `npm test` | 0 | PASS | 51/51, 25,7 s | 06 |
| EVD-BASE-022a | B | teste | `api` | `npm run test:integration` (sem `balcao_test`) | 1 | FAIL | banco inexistente → BASE-FAIL-001 | 06, 09 |
| EVD-BASE-022b | B | teste | raiz | `docker compose exec -T db psql -U balcao -c "CREATE DATABASE balcao_test"` | 0 | PASS | — | 06 |
| EVD-BASE-022c | B | teste | `api` | `DATABASE_URL=…/balcao_test npx prisma migrate deploy` | 0 | PASS | — | 06 |
| EVD-BASE-022d | B | teste | `api` | `npm run test:integration` | 0 | PASS | 7/7 | 06 |
| EVD-BASE-030 | B | qualidade | `api` | `npx tsc --noEmit -p .` | 0 | PASS | 0 erros | 07 |
| EVD-BASE-031 | B | qualidade | `web` | `npx tsc --noEmit -p .` | 0 | PASS | 0 erros | 07 |
| EVD-BASE-032 | B | build | `web` | `npm run build` | 0 | PASS | `dist/` gerado | 06 |
| EVD-BASE-033 | B | qualidade | `api` | `npx prisma validate` | 0 | PASS | schema válido | 07 |
| EVD-BASE-034 | B | qualidade | `api` | `ls node_modules/.bin \| grep -E 'eslint\|prettier\|knip\|depcruise\|madge\|biome'` | 1 | n/a | nenhum linter/formatador | 07, 09 |
| EVD-BASE-040 | B | operação | — | leitura de `/proc/net/tcp`; `docker ps -a`; `docker volume ls` | 0 | PASS | 4000/5173/5432 livres; nada no Docker | 04 |
| EVD-BASE-041 | B | operação | raiz | `docker compose up -d` + `pg_isready` | 0 | PASS | volume, rede e container criados; pronto ~1 s | 04 |
| EVD-BASE-042 | B | configuração | `api` | `cp .env.example .env` | 0 | PASS | `.env` ignorado | 04 |
| EVD-BASE-043 | B | migrations | `api` | `npx prisma migrate deploy` | 0 | PASS | 4 aplicadas | 04 |
| EVD-BASE-044 | B | seed | `api` | `npm run seed` | 0 | PASS | 3 contas | 04 |
| EVD-BASE-045 | B | migrations | `api` | `npx prisma migrate deploy` (2ª vez) | 0 | PASS | nada pendente | 04 |
| EVD-BASE-046 | B | seed | `api` | `npm run seed` (2ª vez) | 1 | FAIL | P2002 → BASE-FAIL-002 | 04, 09 |
| EVD-BASE-047 | B | banco | — | `psql … select email, role from "User"`; `\dt` | 0 | PASS | 3 usuários; 5 tabelas | 04 |
| EVD-BASE-050 | B | operação | `api` | `npm run dev` | — (processo) | PASS | API na 4000; health 200 em 1,1 s | 04 |
| EVD-BASE-051 | B | operação | `api` | `npm run worker` | — | PASS | triagens `done`/`failed` | 04 |
| EVD-BASE-052 | B | operação | `web` | `npm run dev` | — | PASS | Vite na 5173 | 04 |
| EVD-BASE-060 | B | funcional | — | 25 chamadas HTTP (FB-01..FB-23) | — | PASS | 25/25 | 05 |
| EVD-BASE-061 | B | funcional | — | Chromium: login `cliente@` | — | PASS | `/tickets`, 5 chamados, console limpo | 05 |
| EVD-BASE-062 | B | funcional | — | 2ª subida (README 1, 4, 5, 6) + Chromium: chamado de referência do `§FLX-3`, depois SIGINT e `compose down` | — | PASS | "Financeiro / prioridade Urgente" em 1,1 s; encerramento sem restos | 05 |
| EVD-BASE-070 | B | kit | raiz | `bash kit-gates/verificar.sh . "true"` | 1 | NOT IMPLEMENTED | 19 NÃO BARRADA | 08 |
| EVD-BASE-071 | B | kit | raiz | `bash kit-gates/verificar.sh . "<tsc api && npm test && tsc web>"` | 1 | NOT IMPLEMENTED | 3 sem o ID, 16 NÃO BARRADA | 08 |
| EVD-BASE-072 | B | ambiente | cópia temporária | `bash verificar.sh` convertido para CRLF | 2 | FAIL | erro de sintaxe → BASE-FAIL-005 | 08, 09 |
| EVD-BASE-080 | B | encerramento | — | `ps`, portas, `docker ps` antes | 0 | PASS | estado antes | 04 |
| EVD-BASE-081 | B | encerramento | — | SIGINT nos 3 grupos de processos | 0 | PASS | nenhum processo restante | 04 |
| EVD-BASE-082 | B | encerramento | raiz | `docker compose down` (sem `-v`) | 0 | PASS | container e rede removidos; volume mantido | 04 |
| EVD-BASE-083 | B | encerramento | — | portas; `ls /tmp/balcao/uploads`; `ls -d /tmp/kit-gates.*` | 0 | PASS | portas livres; 5 anexos e 2 pastas de log remanescentes | 04, 09 |
| EVD-BASE-084 | B | persistência | raiz | `up -d` → contagem de usuários → `down` | 0 | PASS | 44 usuários; bancos `balcao` e `balcao_test` | 04 |
| EVD-BASE-090 | B | governança | `api` | `npm run migrate` | 1 | FAIL | script inexistente → BASE-FAIL-007 | 09 |
| EVD-BASE-091 | B | governança | raiz | `npm test` | 254 | FAIL | sem `package.json` → BASE-FAIL-007 | 09 |
| EVD-BASE-099 | A' | integridade | raiz | `git status`, `diff --stat`, `ls-files --others`, `branch -vv`, `remote -v`, `log -5` no fim | 0 | ver [13 §7](13-baseline-summary.md#7-integridade-do-repositório) | — | 13 |

Total: **48 evidências**.
