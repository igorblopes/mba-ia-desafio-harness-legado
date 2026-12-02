# 09 — Falhas Conhecidas (Known Failures)

> Passo 4 · 2026-12-01 · commit analisado `7868619` (código = upstream `e515681`). Falhas observadas durante a baseline. Não repete o catálogo VIO-001..049 de [discovery/11](../discovery/11-existing-violations.md): quando a falha confirma uma violação, a coluna "Relação" aponta para ela.

Origem: PREEXISTENTE · AMBIENTE · PRÉ-REQUISITO · NÃO IMPLEMENTADO · INTRODUZIDO · INDETERMINADO.

## 1. Resumo

| ID | Categoria | Descrição | Origem | Severidade | Relação | Entrega responsável | Status |
|---|---|---|---|---|---|---|---|
| BASE-FAIL-001 | Testes / configuração | Integração falha sem o banco `balcao_test`, criado à mão | PRÉ-REQUISITO (documentado no README) | Baixa | Q-M4, I-11 | P5 (subida) | Aberta |
| BASE-FAIL-002 | Persistência / seed | Segunda seed no mesmo banco falha com P2002 | PREEXISTENTE | Alta | VIO-035, RF-03 | P5 | Aberta |
| BASE-FAIL-003 | Harness | Nenhum comando de gates: 19/19 violações do kit não barradas | NÃO IMPLEMENTADO | Alta | GAP-H, RF-07..12 | P7, P8 | Aberta |
| BASE-FAIL-004 | Harness | Mecanismos existentes detectam só 3/19 violações e sem o ID | NÃO IMPLEMENTADO | Média | Q-M1..Q-M3 | P7, P8 | Aberta |
| BASE-FAIL-005 | Reprodutibilidade | `verificar.sh` em CRLF quebra no Bash | AMBIENTE | Alta | VIO-045, Q-27 | P5 (após Q-27) | Aberta |
| BASE-FAIL-006 | Dependências (aviso) | `npm audit` relata 14 vulnerabilidades (9 api, 4 web, 1 blackbox) | PREEXISTENTE | Baixa | RN-01 (não atualizar sem necessidade) | Nenhuma por ora (registro) | Registrada |
| BASE-FAIL-007 | Governança | `CLAUDE.md` manda `npm run migrate` (inexistente) e `npm test` na raiz (sem `package.json`) | PREEXISTENTE | Média | VIO-040 | P12 | Aberta |
| BASE-FAIL-008 | Qualidade | Sem linter, formatador, knip, verificação de dependências e script de tipos | NÃO IMPLEMENTADO | Alta | Q-M ausentes, G2/G4–G10 | P7, P8 | Aberta |
| BASE-FAIL-009 | Operação | CORS só aceita `http://localhost:5173` | PREEXISTENTE | Alta (para 2 cópias) | VIO-037 | P6 | Aberta |
| BASE-FAIL-010 | Ambiente | Baseline não executada no Windows do Igor | AMBIENTE | Média | Q-27, Q-41 | Igor / P5 | Aberta |
| BASE-FAIL-011 | Operação | Anexos e logs do kit ficam fora do repositório e sobrevivem ao encerramento | PREEXISTENTE | Média | VIO-038 | P5, P6 | Aberta |
| BASE-FAIL-012 | Testes / isolamento | Caixa-preta não limpa os dados que cria | PREEXISTENTE | Baixa | discovery/13 §4 | P6 (isolamento) | Aberta |
| BASE-FAIL-013 | Operação | Encerramento sem procedimento documentado; API e worker não registram encerramento | PREEXISTENTE | Média | VIO-044 | P5 | Aberta |

Totais: PREEXISTENTE 7 · AMBIENTE 2 · PRÉ-REQUISITO 1 · NÃO IMPLEMENTADO 3 · INTRODUZIDO 0 · INDETERMINADO 0.

## 2. Detalhe

### BASE-FAIL-001 — Integração exige `balcao_test` criado à mão

- Componente: `api/test/integration`. Comando: `cd api && npm run test:integration` (EVD-BASE-022a).
- Esperado: testes rodam. Observado: código 1, `Database balcao_test does not exist`, 2 arquivos falharam, 7 testes *skipped*.
- Causa: o banco de teste não é criado pela subida; o README manda criá-lo e migrá-lo à mão. Após os três comandos do README, 7/7 passaram (EVD-BASE-022d).
- Requisito: RE-09 (existência da suíte). Fora dos critérios do avaliador.

### BASE-FAIL-002 — Seed não idempotente

- Componente: `api/prisma/seed.ts`. Comando: `npm run seed` pela 2ª vez (EVD-BASE-046).
- Esperado pelo fluxo do avaliador: subir duas vezes sem erro (RF-03, CA-V1.3). Observado: código 1, `P2002 Unique constraint failed on the fields: (email)` em `seed.ts:7`. Nada parcial gravado.
- Confirma por execução a VIO-035 (antes só por leitura).

### BASE-FAIL-003 — Nenhum gate implementado

- Comando: `bash kit-gates/verificar.sh . "true"` (EVD-BASE-070). Observado: 19 × NÃO BARRADA, código 1.
- Não é falha do código: é ausência do mecanismo previsto (RF-07..RF-12). Não confundir com "violação detectada".

### BASE-FAIL-004 — Mecanismos existentes não servem como gates

- Comando: kit com `tsc` + `npm test` (EVD-BASE-071). Observado: G01-a, G01-b e G03 detectados mas "sem o ID"; 16 não barradas.

### BASE-FAIL-005 — CRLF quebra o kit no Bash

- Reproduzido convertendo uma cópia do script para CRLF (EVD-BASE-072): `set: -: invalid option`, `$'\r': command not found`, erro de sintaxe na linha 39, código 2.
- O working tree do Igor tem 124 arquivos em CRLF, inclusive `kit-gates/verificar.sh`. Não foi executado no Windows; a falha no Bash é certa para um script CRLF, mas o comportamento exato depende de como o Igor rodará (Git Bash, WSL com checkout próprio etc.) — decisão Q-27.

### BASE-FAIL-006 — Avisos do `npm audit`

- Registrados em [03 §4](03-dependency-installation.md). Não impedem instalação nem execução. Não foram corrigidos (fora de escopo e risco ao contrato RN-01).

### BASE-FAIL-007 — Comandos falsos no `CLAUDE.md`

- `cd api && npm run migrate` → `Missing script: "migrate"`, código 1 (EVD-BASE-090). `npm test` na raiz → `ENOENT package.json`, código 254 (EVD-BASE-091). Confirma por execução parte da VIO-040.

### BASE-FAIL-008 — Ferramentas de qualidade ausentes

- `node_modules/.bin` sem ESLint, Prettier, knip, dependency-cruiser, madge ou Biome (EVD-BASE-034). G2 e G4–G10 não podem ser verificados por execução hoje.

### BASE-FAIL-009 — CORS fixo

- `Origin: http://127.0.0.1:5173` recebe `Access-Control-Allow-Origin: http://localhost:5173` (FB-22). Uma segunda cópia com outra porta de front seria bloqueada pelo navegador. Confirma VIO-037.

### BASE-FAIL-010 — Ambiente da baseline diferente do ambiente do Igor

- A execução rodou num container Linux (B) com o mesmo commit. Não há evidência de que `npm ci`, Docker, subida e kit funcionem no Windows do Igor. Pendência Q-41.

### BASE-FAIL-011 — Recursos remanescentes fora do repositório

- Após o encerramento: 5 arquivos em `/tmp/balcao/uploads` e 2 pastas `/tmp/kit-gates.*` (EVD-BASE-083). Os anexos são compartilhados entre cópias (VIO-038).

### BASE-FAIL-012 — Caixa-preta acumula dados

- Após uma execução, o banco `balcao` tinha 44 usuários (3 da seed, 1 do FB-05 e, por diferença, 40 criados pela suíte) e 4 anexos novos. Inofensivo para uma cópia; relevante para isolamento e para asserções de delta de `stats` sob concorrência.

### BASE-FAIL-013 — Encerramento informal

- SIGINT (Ctrl+C) encerrou API, worker e front sem processos restantes, mas sem mensagem de encerramento nem fechamento explícito do Prisma; `docker compose down` não está documentado e o README sugere `down -v`, que apaga dados (EVD-BASE-081/082).

## 3. Falhas não encontradas

Nenhuma falha de instalação, build, tipos, testes unitários, caixa-preta, migrations ou subida no ambiente B. Nenhum problema foi introduzido por esta etapa.

## 4. Situação após o Passo 5

> Acréscimo de 2026-12-02. A tabela da §1 é o registro histórico da baseline e não foi alterada. Detalhe: [infrastructure/08 §3](../infrastructure/08-infrastructure-summary.md).

| ID | Situação | Evidência |
|---|---|---|
| BASE-FAIL-001 | Resolvida: a subida cria e migra `balcao_test`; integração 7/7 sem passo manual | EVD-P5-121 |
| BASE-FAIL-002 | Resolvida: seed idempotente | OP-04, EVD-P5-111 |
| BASE-FAIL-005 | Aberta (Q-27) | — |
| BASE-FAIL-010 | Aberta (Q-41) | — |
| BASE-FAIL-011 | Parcial: estado e logs em `.balcao/`; anexos ainda em `/tmp/balcao/uploads` (P6) | EVD-P5-132 |
| BASE-FAIL-013 | Resolvida: `npm run down` + encerramento gracioso de API e worker | EVD-P5-133 |
| Demais | Inalteradas | — |

Nenhuma falha nova foi introduzida (regressão em [infrastructure/04](../infrastructure/04-operational-validation.md) e [05](../infrastructure/05-reproducibility-evidence.md)).

## Atualização do Passo 6 (2026-12-02)

| Falha | Situação após o Passo 6 | Evidência |
|---|---|---|
| BASE-FAIL-009 (CORS fixo em `localhost:5173`) | **Resolvida**: `CORS_ORIGIN` por cópia, lida em `api/src/config/env.ts` (padrão histórico mantido) | ISO-011, ISO-012 |
| BASE-FAIL-011 (anexos fora do repositório) | **Resolvida para anexos**: `<raiz>/.balcao/uploads` por cópia; logs do kit continuam em `mktemp` (do kit, inalterado) | ISO-013 |
| BASE-FAIL-010 (Windows do Igor) | Sem mudança (Q-27, Q-41) | — |

O registro original acima é preservado como histórico.
