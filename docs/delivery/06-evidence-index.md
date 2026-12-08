# 06 — Índice de evidências

> Passo 18, 2026-12-03. Onde está a prova de cada afirmação relevante da documentação. As evidências brutas (logs, capturas, JSON) **não são versionadas**: ficam no pacote de cada passo, fora do repositório (`passo-<N>/evidencias/` no armazenamento do projeto), e os documentos versionados citam o identificador. Cada linha diz a revisão em que a evidência foi produzida: resultado de uma revisão anterior não vale automaticamente para uma revisão modificada depois.

## 1. Evidências produzidas no Passo 18

Ambiente: container Linux (Ubuntu 24.04.5), Node 22.23.5, npm 10.9.9, Docker 29.9.3, Compose v5.7.1. Clone limpo do fork público em `11c9c48` (`/work/qs/copia-a`, worktree `copia-b`); nenhum `node_modules`, `.env` ou `.balcao/` preexistente.

| Evidência | Requisito | O que foi executado | Revisão | Esperado | Observado | Código |
|---|---|---|---|---|---|---|
| EVD-P18-001 | Revisão | SHA-256 dos 26 arquivos do pacote do Passo 17 × blobs de `11c9c48`; lista de `git diff c77b700 11c9c48` | `11c9c48` | idênticos | 26/26 iguais; mesma lista | — |
| EVD-P18-000 | Entrada | `git status --short`, `git rev-parse HEAD`, `git log -10` | `11c9c48` | árvore limpa | limpa, `main` = `origin/main` | — |
| EVD-P18-010 | RF-01..04 (Fluxo 1) | `npm run up` em clone limpo | `11c9c48` | READY com endereços, banco e anexos | READY em 37,4 s; `npm ci` nos 3 pacotes com lockfile preservado; seed 6 criados; aviso do hook `100644` | 0 |
| EVD-P18-011 | Fluxo 1 (2ª subida) | `npm run up` de novo | `11c9c48` | READY sem duplicar | READY em 8,6 s; seed 0 criados | 0 |
| EVD-P18-012 | Status | `npm run status` | `11c9c48` | READY, endereços | READY; 4 componentes | 0 |
| EVD-P18-013 | RN-02 (contas) | `POST /api/auth/login` com as 3 contas e uma senha errada; `/api/health`; `GET /` do front | `11c9c48` | 200 ×3, 401, 200, 200 | igual; papéis `admin`, `agent`, `customer` | — |
| EVD-P18-020 | RF-08 | `npm run gates` | `11c9c48` | APROVADO 13/13 | APROVADO, 13/13, 0 violações, 8,4 s | 0 |
| EVD-P18-021 | RE-05 | `npm run gates -- --list` | `11c9c48` | 13 regras, 11 unidades, catálogo válido | igual | 0 |
| EVD-P18-030 | RG-10 (Fluxo 6) | Os 6 exemplos de `harness/violacoes/` aplicados com `cp`, `npm run gates`, `rm`, `npm run gates` | `11c9c48` | código 1 com `B<n> <arquivo>`; depois 0 | 6/6 iguais ao esperado; `git status` limpo antes e depois de cada um | 1 → 0 |
| EVD-P18-040 | RF-14 (Fluxo 7) | Comandos do Fluxo 7 com o modo versionado; depois com `chmod +x` só na cópia descartável | `11c9c48` | commits bloqueados | **modo `100644`: commit passou** (hook ignorado); com `+x`: bloqueados com `G1` e `G2` | 0 / 1 |
| EVD-P18-050 | Fluxos 8, 10, 11 | `git grep` de supressões; `wc -l AGENTS.md`; `check-docs`; `git show --stat` dos hashes do registro; `ls -d` das pastas fixas | `11c9c48` | nada; ≤ 60; 0 problemas; commits existem; todas existem | nada (exit 1); 53; 0 problemas; 9/9 hashes; todas | — |
| EVD-P18-060 | Links (antes) | Verificador de links relativos e âncoras em 257 `.md` | `11c9c48` | — | 1 696 links, 0 inválidos | 0 |
| EVD-P18-061 | Links (depois) | Mesmo verificador, sobre a documentação final | `11c9c48` + P18 | 0 inválidos | ver [05 §5](05-documentation-validation.md#5-links) | — |
| EVD-P18-062 | RG-04 | `node harness/validation/check-docs.mjs` depois das mudanças | `11c9c48` + P18 | 0 problemas | ver [05 §4](05-documentation-validation.md#4-comandos) | — |
| EVD-P18-070 | RO-01..04 (Fluxos 2, 3, 9) | Guia de duas cópias do README §4.2 (`git worktree add`, subidas, negócio pela API, gates, violação só em A, restauração, `down`/`up`) | `11c9c48` | ver tabela do README §4.2 | igual em todas as linhas | — |
| EVD-P18-081 | INC-015 | `npm run test:isolation:adversarial -- --only ISO-ADV-ART-001` | `11c9c48` | — | FAIL de pré-condição do teste (o cenário depende das cópias que os anteriores sobem); não é resultado sobre o produto | 1 |
| EVD-P18-082 | INC-015, isolamento | `npm run test:isolation:adversarial` completo, com `/tmp/balcao` preexistente (controle do INC-015) | `11c9c48` | 35 PASS, 2 NOT RUN | 35 PASS, 0 FAIL, 2 NOT RUN (ENV-001/002); ART-001 PASS; limpeza sem resíduos; 15 min | 0 |
| EVD-P18-090 | RF-12 | `bash kit-gates/verificar.sh . "npm run gates"` num clone de `11c9c48` + P18 commitado só no clone | `11c9c48` + P18 (`ef2e3a0`, local) | 19/19 | 19/19 barradas; gates antes APROVADO 13/13; árvore limpa depois | 0 |
| EVD-P18-091 | Executor | `npm run test:gates` | `11c9c48` + P18 (`ef2e3a0`, local) | 80/80 | 80/80 | 0 |
| EVD-P18-092 | Integridade | SHA-256 dos arquivos entregues; `git diff --stat`; lockfiles e `kit-gates/` | `11c9c48` + P18 | só documentação alterada | 22 arquivos em `README.md` e `docs/`; protegidos idênticos; `git diff --check` limpo | 0 |

## 2. Evidências dos passos anteriores

| Validação | Requisito | Revisão | Resultado | Onde |
|---|---|---|---|---|
| Baseline original (unitários 33, caixa-preta 51, tsc 0, kit 0/19) | Estado de partida | `7868619` (código = `e515681`) | registrada; 13 falhas BASE-FAIL | [baseline/12](../baseline/12-baseline-evidence-index.md), [baseline/13](../baseline/13-baseline-summary.md) |
| Infraestrutura (`test:env` 29) | RF-01..05 | `978dda6` + P5 | 29/29 | [infrastructure/05](../infrastructure/05-reproducibility-evidence.md) |
| Isolamento (`test:isolation` 26) | RO-01..05 | `083e407` + P6 | 25 + 1 N/A | [isolation/09](../isolation/09-isolation-evidence.md) |
| Executor (`test:gates`) | RF-08..09 | `d4a5205` + P7 | 77/77 | [gates/05](../gates/05-executor-validation.md) |
| Gates G1–G10 (`test:mandatory`, kit) | RF-10..12 | `5f375e6` + P8 | 131/131; kit 19/19; 55 violações listadas | [gates/mandatory/04](../gates/mandatory/04-gate-validation-matrix.md), [06](../gates/mandatory/06-kit-gates-results.md) |
| Baseline de conformidade (remediação) | RE-08 | `282a4bf` + P9 | gates 10/10 código 0; 69 requisições idênticas | [remediation/05](../remediation/05-remediation-evidence.md), [10](../remediation/10-compliance-baseline.md) |
| Gates próprios (B1–B3) | RG-09/10 | `5233492` + P11 | 13/13; exemplos 6/6; `test:custom` 68 | [gates/custom/03](../gates/custom/03-validation-matrix.md) |
| Instruções dos agentes | RG-01..05 | `9966cfd` + P12 | `check-docs` 0; `CLAUDE.md` com `@AGENTS.md` carregado em sessão nova | [context-engineering/05](../context-engineering/05-documentation-validation.md) |
| Registro de incidentes | RG-06..08 | `7e65e4c` + P13 | 10 incidentes, 8 com hash | [incident-management/04](../incident-management/04-validacao-do-processo.md) |
| Avaliação prática dos agentes | Governança | `8863be3` + P14 | 14 execuções; 13 conformes | [agent-evaluation/04](../agent-evaluation/04-resultados.md), [06](../agent-evaluation/06-indicadores.md) |
| Robustez do enforcement | RF-12 (generalização) | `086a3fe` + P15 | 72/72; Mutation Score 95,9%; kit 19/19 | [adversarial-validation/07](../adversarial-validation/07-kit-e-baseline.md) |
| Robustez do isolamento | RO-01..05 | `c9387aa` + P16 | 35 PASS, 2 NOT RUN | [isolation-validation/06](../isolation-validation/06-metricas-e-baseline.md) |
| Regressão integrada (baseline integrada) | RN-01, todos | `c77b700` + P17 (commitado como `11c9c48`) | 0 regressões; kit 19/19; 638/639 (1 XFAIL preexistente) | [regression/07](../regression/07-baseline-integrada-e-proxima-etapa.md) |
| Incidentes | RG-06..08 | vários | 15 incidentes; hashes conferidos no Passo 18 | [incidentes.md](../incidentes.md) |
| Correções (por violação) | RE-08 | `282a4bf` → `b4a85c6` | 37 IDs resolvidos | [remediation/02](../remediation/02-violations-backlog.md) |

A revisão `11c9c48` é exatamente `c77b700` + os arquivos do Passo 17 (o Igor commitou a entrega do Passo 17 sem mudanças), então a baseline integrada do Passo 17 se aplica a ela; o Passo 18 reconfirmou as partes executadas acima.

## 3. Evidências da homologação em clone novo (Passo 19)

Identificadores `HOM-*` (logs fora do repositório, no pacote do Passo 19), por requisito e revisão. Detalhe em [homologation/](../homologation/README.md).

| Requisito | Evidência | Revisão | Resultado |
|---|---|---|---|
| Revisão candidata e origem | HOM-REV-000/001, HOM-CLONE-A/B-001 | `dae63f3` (GitHub) | `dae63f3` = `11c9c48` + Passo 18; clones reais sem herança |
| RF-01..04 subida, endereços, repetição | HOM-START-A-001/003, HOM-START-B-001 | `dae63f3` | READY; repetida sem duplicar; recuperação depois de reiniciar o host |
| Instalação e lockfiles | HOM-INSTALL-001, HOM-START-B-001, HOM-STOP-003 | `dae63f3` | `npm ci`; 4 lockfiles intactos; cache vazio funciona |
| RN-02 contas da seed | HOM-START-A-001 (sessão independente), HOM-FUNC-002 | `dae63f3` | 3 contas, 3 papéis, pela API e pela tela |
| Fluxo 3 (triagem, anexo, separação) | HOM-FUNC-002 | `dae63f3` | Triado em 3,3 s; anexo só em A |
| Caixa-preta do base contra as duas | HOM-FUNC-003 | `dae63f3` + base `e515681` | 51/51 ×2 |
| RF-08..12 gates e kit | HOM-ISO-GATES-001, HOM-KIT-001, HOM-GATE-002/004 | `dae63f3`, `9358e67` | 13/13; kit 19/19; 7 inéditas barradas |
| RF-13 exemplos B1–B3 | HOM-GATE-003/004 | `dae63f3`, `9358e67` | 6/6 manual e automático |
| RF-14 hook (Fluxo 7) | HOM-HOOK-001 / HOM-HOOK-002, HOM-REV-005 | `dae63f3` / simuladas | FAIL / PASS |
| RF-14 hook (Fluxo 7), revisão real | HOM-HOOK-003 | `98bd64f` | PASS (G1 e G2 bloqueiam) |
| RO-01..05 duas cópias, encerramento | HOM-STOP-001/002/003, HOM-ISO-WT-001 | `dae63f3`, `81aa9f8` | Independentes nos dois sentidos |
| Regressão integrada | `suites/regression-full`, `suites/test-*`, `clone-e-regression` | `dae63f3`, `81aa9f8` | 13 PASS, 1 FAIL do teste (INC-016), 1 NOT RUN → 10/10 em `81aa9f8` |
| RG-01..08 instruções e incidentes | HOM-DOC-001/002, sessões independentes A e E | `dae63f3`, `81aa9f8` | `check-docs` 0; links 0 inválidos; 1 lacuna → 0 |
