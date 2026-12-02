# 05 — Evidências de Reprodutibilidade

> Passo 5 · 2026-12-02. Validação **preliminar**: não substitui a homologação em clone novo do Passo 19. Logs brutos: `/mnt/project-files/passo-5/evidencias/final/` (nomes `EVD-P5-1xx`).

## 1. Ambiente controlado

| Item | Valor |
|---|---|
| Máquina | Container Linux da sessão (Ubuntu 24.04.5, kernel 6.18.44), o mesmo tipo usado na baseline |
| Node / npm | v22.23.5 / 10.9.9 |
| Docker / Compose | 29.9.3 / v5.7.1; imagem `postgres:16` = `sha256:ce81150802644ddfac1db4da9e63be6f2a3818aa6ee98a7a28838aeea65dc37a` |
| Origem | Clone do fork público `igorblopes/mba-ia-desafio-harness-legado` em `978dda6` (idêntico ao `main` local do Igor, cujo working tree estava limpo) |
| Cópia validada | `c3`: `git clone` novo + arquivos candidatos do Passo 5 (22 arquivos fora de `docs/`) commitados num commit local descartável, para que `git status` limpo seja verificável |
| Por que não na pasta do Igor | A VM que acessa a pasta não tem rede nem Docker (Passo 4) e a ponte com o computador caiu durante esta etapa |

## 2. Estado inicial (EVD-P5-100)

- Arquivos ignorados presentes: **0** (`api/node_modules`, `web/node_modules`, `api/.env`, `.balcao`, `web/dist` ausentes).
- Portas 4000, 5173, 5432: livres. Recursos Docker do projeto: 0 containers, 0 volumes.
- Hashes (Git) dos lockfiles: api `284011a1…`, web `57fdc5eb…`, blackbox `f2cc3600…`.
- Nenhum recurso de execução anterior: `.balcao/` inexistente; banco novo.

## 3. Procedimento e resultado

| # | Comando | Código | Resultado | Evidência |
|---|---|---|---|---|
| 1 | `npm run up` | 0 | READY em 24,4 s (1ª subida da sessão, com cache npm frio: 38,6 s, EVD-P5-001); `npm ci` api/web, cliente Prisma, banco saudável, 4 migrations, `balcao_test` criado, seed com 6 registros | 101 |
| 2 | `git status --porcelain` + hashes | — | vazio; lockfiles iguais | 102 |
| 3 | `npm run status` | 0 | 4 componentes READY | 103 |
| 4 | `npm run up` (repetido) | 0 | 8,5 s; instalação pulada; "nenhuma pendente"; seed 0 criados; API/worker/front **mantidos** (mesmos PIDs) | 104 |
| 5 | Verificação funcional | 0 | 10/10: health com banco, login das 3 contas, front 200, CORS, chamado criado e **triado pelo worker em ~1,2 s**, stats, anexo `.txt` | 110 |
| 6 | Contagem da seed | — | 3 contas; após as suítes e uma 3ª subida, continuam 3 contas e 3 chamados de exemplo (sem duplicação) | 111, 112 |
| 7 | Unitários, integração, caixa-preta, `tsc`, build, `prisma validate` | 0 em todos | 33/33, 7/7, 51/51 | 120–126 |
| 8 | `npm run down` | 0 | front, worker, API com SIGTERM; container removido; volume preservado | 131 |
| 9 | Inspeção pós-derrubada | — | 0 processos da cópia; portas livres; 0 containers; 0 redes; volume `c3_pgdata` mantido; `.balcao/run` vazio; porcelain vazio; lockfiles iguais | 132 |
| 10 | Logs de encerramento | — | `API recebeu SIGTERM, encerrando` / `API encerrada`; `worker recebeu SIGTERM, encerrando` / `worker encerrado` | 133 |
| 11 | `npm run down` (repetido) / `status` | 0 / 3 | STOPPED | 134, 135 |
| 12 | `npm run up` após `down` | 0 | READY; seed 0 criados; 43 usuários mantidos (3 da seed + 40 da caixa-preta) | 136 |
| 13 | `npm run down -- --purge` | 0 | volume removido | 137 |
| 14 | `npm run test:env` | 0 | 29/29 | 140, 141 |

Saída real da 2ª subida (EVD-P5-104, sem dados sensíveis além das credenciais públicas de desenvolvimento):

```text
Balcão no ar — cópia "c3"
[OK] Pré-requisitos  [OK] Dependências  [OK] Banco de dados  [OK] Migrations  [OK] Seed
[OK] API (mantido)  [OK] Worker (mantido)  [OK] Front (mantido)
  Front ...... http://localhost:5173
  API ........ http://localhost:4000        (health: http://localhost:4000/api/health)
  Banco ...... postgresql://balcao:balcao@127.0.0.1:5432/balcao
               (container c3-db-1, projeto Compose c3, volume c3_pgdata; testes: balcao_test)
  Anexos ..... /tmp/balcao/uploads
  Worker ..... PID 18064 (triagem a cada 2000 ms)
  IA ......... fake (sem chave)
  PIDs ....... API 18004 · Worker 18064 · Front 18165
  Contas da seed (credenciais públicas de desenvolvimento):
    admin@balcao.dev / Admin@123 · agente@balcao.dev / Agente@123 · cliente@balcao.dev / Cliente@123
  Logs ....... .balcao/logs/ (api.log, worker.log, web.log, up.log)
  Derrubar ... npm run down        Estado ... npm run status
Status: READY (8.3 s)
```

## 4. Intervenções manuais

**Nenhuma** no fluxo `up` → uso → `down` → `up`. As únicas ações fora do comando foram as da própria validação (instalar `blackbox/` com `npm ci` para rodar a caixa-preta, que a subida não instala por desenho — architecture/08 §1).

## 5. Integridade dos lockfiles

| Lockfile | Hash inicial (Git) | Hash final | Alterado |
|---|---|---|---|
| `api/package-lock.json` | `284011a1791c441e80c3a2f5621caf9764d4f526` | `284011a1791c441e80c3a2f5621caf9764d4f526` | Não |
| `web/package-lock.json` | `57fdc5eb0c8c5b5d8a302343108c629b59189da5` | `57fdc5eb0c8c5b5d8a302343108c629b59189da5` | Não |
| `blackbox/package-lock.json` | `f2cc36007f4741ef104bdb180a761404bec01397` | `f2cc36007f4741ef104bdb180a761404bec01397` | Não |

Os mesmos hashes foram conferidos depois de todas as execuções de `npm ci` desta etapa (OP-01 e OP-10 nas duas rodadas do `test:env`, as subidas manuais em clone limpo e o `npm ci` de `blackbox/`). Além disso, `install.mjs` compara o SHA-256 do lockfile antes e depois de cada `npm ci` e falha se mudar. Manifests: só `api/package.json` mudou (dois scripts, `db:generate` e `db:migrate`; nenhuma dependência). O hash `ee50619c…` é o do manifest novo; `web/` e `blackbox/` inalterados.

## 6. Dependências de estado local eliminadas

Das 18 dependências de [baseline/10](../baseline/10-local-state-dependencies.md):

| Elemento | Antes | Agora |
|---|---|---|
| `api/.env` | cópia manual | gerado/mesclado pela subida |
| `api/node_modules` | `npm install` manual | `npm ci` automático com carimbo |
| `web/node_modules` | idem | idem |
| Cliente Prisma | implícito no `postinstall` | gerado explicitamente quando necessário |
| Container Postgres + porta | `docker compose up -d` manual | automático, com espera de saúde |
| Banco migrado | `npx prisma migrate deploy` manual | automático |
| Dados da seed | `npm run seed` manual, não idempotente | automático e idempotente |
| Banco `balcao_test` | `CREATE DATABASE` + migrate manuais | automático |

**8 eliminadas.** Permanecem: `blackbox/node_modules` (por desenho), `/tmp/balcao/uploads` (Passo 6), `web/dist` (não necessário), logs do kit, imagem `postgres:16` sem digest fixo (R-47), Node/npm/Docker/Bash (pré-requisitos verificados), fim de linha (Q-27), remote `upstream` e credenciais de push (fora do escopo de execução).

## 7. O que esta evidência não prova

- Funcionamento no Windows do Igor, em WSL ou em macOS (Q-27, Q-41).
- Coexistência de duas cópias (Passo 6).
- Homologação final em clone novo do fork publicado (Passo 19): os arquivos ainda não estão commitados no fork.
