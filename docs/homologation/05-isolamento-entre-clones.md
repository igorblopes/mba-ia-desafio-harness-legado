# 05 — Isolamento entre clones independentes

Dois clones reais do fork (`git clone` do GitHub, não worktree nem cópia), com o **mesmo nome de pasta** (`balcao`) em caminhos diferentes, instalados separadamente (B com cache npm vazio) e no ar ao mesmo tempo. O guia do README §4.2 usa `git worktree`; a suíte `test:isolation`, que passou dentro da regressão, cobre worktrees, clones, prefixos e links.

## 1. Recursos

| Recurso | Clone A | Clone B | Estratégia de isolamento |
|---|---|---|---|
| Identidade | `balcao-ebc894a5` | `balcao-cf22ae79` | nome da pasta + hash do caminho |
| Portas front/API/banco | 28926 / 28763 / 31097 | 31394 / 24270 / 26878 | alocadas na faixa 20000–32767 e gravadas por cópia |
| Banco | `balcao_balcao_ebc894a5` | `balcao_balcao_cf22ae79` | um Postgres por cópia |
| Container/rede/volume | `balcao-balcao-ebc894a5-*` | `balcao-balcao-cf22ae79-*` | projeto Compose por cópia |
| Anexos | `workspace-a/balcao/.balcao/uploads` | `workspace-b/balcao/.balcao/uploads` | pasta dentro da cópia |
| Worker | só no banco de A | só no banco de B | `DATABASE_URL` da cópia |
| `node_modules`, `api/.env`, cache npm | próprios | próprios | instalação por clone |
| Compartilhado autorizado | imagem `postgres:16`, daemon Docker, Node | idem | — |

## 2. Cenários

| Cenário | Clone A | Clone B | Resultado | Evidência |
|---|---|---|---|---|
| Inicialização simultânea | READY | READY (A no ar) | PASS | HOM-START-B-001 |
| Login pela tela | 3 contas | 3 contas | PASS | HOM-FUNC-002 |
| Registro exclusivo de A | existe | ausente (lista carregada; id de A não abre) | PASS | idem |
| Registro exclusivo de B | ausente (lista carregada) | existe | PASS | idem |
| Anexo de A | na pasta de A | pasta de B inalterada | PASS | idem |
| Triagem (job) | chamado de A triado pelo worker de A | chamado de B triado pelo worker de B | PASS | idem |
| Caixa-preta | 51/51 | 51/51 | PASS | HOM-FUNC-003 |
| Gates iniciais (concorrentes) | 0 | 0 | PASS | HOM-ISO-GATES-001 |
| Violação só em A (B2-a) | 1: `B2`, `G10` | 0 | PASS | idem |
| Restauração de A | 0 | 0 | PASS | idem |
| Violação só em B (erro de tipo) | 0 | 1: `G1`, `G10` | PASS | idem |
| Restauração de B | 0 | 0 | PASS | idem |
| `down` de B | `/api/health` 200; chamado novo triado (~3 s) | STOPPED, 0 processos, volume preservado | PASS | HOM-STOP-001 |
| `up` de B | READY | READY 14,1 s, seed 0, dados de B preservados, nada de A | PASS | idem |
| `down` de A | STOPPED, 0 processos, volume preservado | 200; chamado novo triado `billing/urgent`; gates código 0 | PASS | HOM-STOP-002 |
| `up` de A | READY 14,6 s, 128 chamados e 30 anexos preservados, nada de B | READY | PASS | idem |
| Encerramento final (`down -- --purge`) | só os recursos de A | só os de B | PASS | HOM-STOP-003 |

Os gates das duas cópias rodaram **ao mesmo tempo** em todas as cinco linhas da matriz, cada um com relatório, temporários (`/tmp/balcao-gates-<id>-*`) e código de saída próprios, e cada diagnóstico citou só o arquivo da própria cópia.

Durante o `down` de B, A executava a regressão integrada completa (que sobe outras cópias descartáveis); nenhuma delas foi afetada. A suíte `test:isolation:adversarial` (35 PASS, 2 NOT RUN de plataforma) também passou dentro da regressão.

## 3. Recursos externos

Antes: Docker vazio, nenhuma porta. Depois do encerramento: nenhum container, volume ou rede além dos padrões do Docker; 0 processos dos clones. Ficaram só as pastas de evidência que as suítes gravam de propósito em `/tmp` (`balcao-envtest-*`, `balcao-isotest-*-evidencias`, `balcao-isoadv-*-evidencias`). Nenhuma operação global de limpeza foi usada (`docker system prune`, `pkill` etc.).

## 4. Limites

- Isolamento comprovado em Linux; Windows/WSL, Docker Desktop e macOS seguem não executados (R-108).
- O Fluxo 2 oficial usa `git worktree`. Além dos dois clones, o comando literal foi executado a partir do Clone E (`81aa9f8`): `git worktree add ../copia-b` e `npm run up` deram instância `copia-b-f14cf52b`, portas 22069/23724/26444, banco e anexos próprios, com A (`copia-a-cf0004f7`, 28300/21553/30018) respondendo; `down` de B manteve A em 200 (HOM-ISO-WT-001). O roteiro completo de negócio foi feito com os clones; com worktrees, pela suíte `test:isolation`.
