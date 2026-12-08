# 07 — Deficiências, tentativas, indicadores e baseline de reprodutibilidade

## 1. Deficiências

| ID | Categoria | Deficiência | Severidade | Causa | Status |
|---|---|---|---|---|---|
| DEF-HOM-01 | DOCUMENTATION_DEFECT | README, `AGENTS.md` e `docs/context/` não diziam a rota nem o corpo do login; a sessão independente achou só em documento histórico | Baixa | O README listava as contas, mas não como testá-las pela API | Corrigida (README §2.6) e revalidada no clone E (sessão 2 sem lacunas) |
| DEF-HOM-02 | DOCUMENTATION_DEFECT (dependência oculta HD-02) | "Playwright … os já instalados na máquina": com o pacote instalado globalmente e `HOME` limpo, a camada de navegador fica `NOT RUN` | Baixa (camada opcional) | O script procura o pacote a partir da raiz, da pasta atual e do `HOME`; isso não estava escrito | Corrigida (README §2.1) e revalidada (5/5 em A e no clone E) |
| DEF-HOM-03 | FUNCTIONAL_REGRESSION do **teste** → registrada como INC-016 (TESTING) | REG-FUNC-008 reprovava quando havia chamado pendente de triagem ao ler a linha de base | Baixa (SEV-4) | Oráculo dependente de população global que o worker muda em paralelo | Corrigida (`harness/regression/functional.mjs`), reproduzida 3/3 antes e 3/3 PASS depois; revalidada no clone E |
| DEF-HOM-04 | UNTRACKED_DEPENDENCY (HD-01; já registrada como INC-010) | Hook versionado `100644`; o Git o ignora e o Fluxo 7 reprova | **Alta, impeditiva** | Arquivo criado no Windows; o bit nunca foi versionado (ACT-017) | Correção validada em clones novos das revisões simuladas `9358e67` e `81aa9f8`; **commitada em `98bd64f`** e revalidada num clone novo (HOM-HOOK-003, §10) |
| DEF-HOM-05 | DOCUMENTATION_DEFECT | O README (topo, §1, §5.4, §12, §13) afirma que o hook está `100644`; fica falso no commit que corrigir o bit (apontado pela sessão 2) | Baixa | Texto correto para `dae63f3`, dependente do estado do ACT-017 | Corrigida no commit `98bd64f` (README) e nos arquivos deste passo (§10) |

Investigação de causa raiz do INC-016 em [INC-016](../incidentes/INC-016.md). DEF-HOM-01/02/05 não são incidentes (nenhuma ação errada nem resultado falso entregue: processo §1–§2); DEF-HOM-04 já é o INC-010.

## 2. Correções realizadas

| Deficiência | Correção | Arquivos afetados | Evidência anterior | Evidência posterior |
|---|---|---|---|---|
| DEF-HOM-01 | Exemplo de `POST /api/auth/login` com corpo e campos da resposta | `README.md` §2.6 | `sessao-independente-A` (lacuna B.1) | `sessao-independente-E` ("Nenhuma") |
| DEF-HOM-02 | Onde o pacote precisa estar e como instalá-lo; global não serve | `README.md` §2.1 | `regression-full/09-frontend.log` (NOT RUN) | HOM-FUNC-004, `clone-e-regression` (5/5) |
| DEF-HOM-03 | Linha de base lida só depois de estabilizar | `harness/regression/functional.mjs` | HOM-REG-002 (3/3 FAIL) | HOM-REG-003 (3/3 PASS; 21+1 XFAIL) |
| DEF-HOM-04 | `git update-index --chmod=+x .githooks/pre-commit` | modo de `.githooks/pre-commit` | HOM-HOOK-001 | HOM-HOOK-002, HOM-REV-005 |

Testes de regressão:

| Teste | Propriedade protegida | Deficiência | Resultado |
|---|---|---|---|
| REG-FUNC-008 corrigido | Estatísticas refletem a operação, independente de outros chamados pendentes | DEF-HOM-03 | 3/3 PASS com 3 chamados pendentes plantados |
| Verificação existente: aviso da subida + ISO/README | Hook executável | DEF-HOM-04 | O `up` já avisa; a verificação automática é a ACT-018 (planejada), não implementada aqui para não mexer no harness antes do commit do bit |

## 3. Histórico das tentativas

| Tentativa | Revisão | Origem | Clone | Resultado | Motivo |
|---|---|---|---|---|---|
| T1 | `dae63f3` | GitHub (remota) | A, B (+ base `e515681`) | PARCIAL: 27/31 | Fluxo 7; lacuna do login; REG-FUNC-008 instável; Playwright não encontrado |
| T1 | `dae63f3` | GitHub | C | FAIL (Fluxo 7) | Hook ignorado (`100644`) |
| T2 | `9358e67` (simulada: só `+x`) | local descartável, `--no-local` | D | PASS (Fluxo 7, gates, kit, exemplos manuais e automáticos, generalização) | Prova que o bit resolve o Fluxo 7 sem outro efeito |
| T3 | `81aa9f8` (simulada: `+x` + correções do Passo 19) | local descartável, `--no-local` | E (+ worktree `copia-b`) | PASS 14/14 executados | Sessão independente sem lacunas; regressão 10/10; kit; exemplos; Fluxo 7; worktree |

Validação proporcional em T3: as correções mudam só o modo do hook, o README e um teste da regressão; `harness/env/`, `harness/gates/`, configurações de gate, `kit-gates/` e código do produto são idênticos a `dae63f3` (`git diff --stat dae63f3 81aa9f8`: 3 arquivos). Por isso as suítes longas (`test:env`, `test:isolation`, adversariais, `test:mandatory/custom/gates`) e a matriz A/B não foram repetidas em T3; valem as de T1 sobre o mesmo código.

## 4. Antes × depois

| Indicador | Primeira tentativa (T1, `dae63f3`) | Última tentativa (T3, `81aa9f8`) | Variação |
|---|---|---|---|
| Fluxo 7 | FAIL | PASS | corrigido (bit) |
| Lacunas da sessão independente | 1 | 0 | −1 |
| Camadas da regressão (sem `--full`) | 8 PASS, 1 FAIL, 1 NOT RUN de 10 | 10 PASS de 10 | +2 |
| Kit | 19/19 | 19/19 | = |
| Gates | 13/13 | 13/13 | = |
| Lockfiles alterados | 0 | 0 | = |

## 5. Indicadores (só observados)

| Indicador | Valor |
|---|---|
| Clones criados | 6 (A, B, C do GitHub; base oficial; D, E de origem local) + 1 worktree |
| Tentativas / revisões avaliadas | 3 / 3 (`dae63f3`, `9358e67`, `81aa9f8`) |
| Cenários planejados / executados (T1) | 31 / 31 |
| Aprovados / reprovados / bloqueados (T1) | 27 / 4 / 0 |
| Cenários executados em T3 | 14, todos aprovados |
| Dependências ocultas | 2 (HD-01 impeditiva, HD-02 opcional) |
| Deficiências documentais | 3 (DEF-HOM-01, 02, 05) |
| Ajustes manuais não documentados (T1) | 2 do produto (rota de login lida em documento histórico; Playwright colocado no `HOME`) + 1 do ambiente (`PLAYWRIGHT_BROWSERS_PATH`); 0 em T3 além do ambiente |
| Regressões do produto | 0 (a falha funcional era do teste) |
| Correções / revalidadas em clone novo | 4 / 4 (em revisão simulada); 0 no fork |
| Gates executados por rodada | 13 (10 + 3) |
| Demonstrações de violação | 6 exemplos ×3 execuções, 19 do kit ×4, 7 inéditas, 2 cruzadas A/B, 2 do Fluxo 7 ×3 |
| Incidentes reais | 1 (INC-016) |
| Riscos residuais novos | 4 (R-116..R-119) |

**Operational Reproducibility Rate (T1)** = procedimentos do README concluídos como documentados, sem ajuste / procedimentos avaliados = **11 / 14 = 78,6 %** (falharam: login pela API, regressão completa, Fluxo 7; doc 06 §4). Em T3: **10 / 10 = 100 %** dos procedimentos reexecutados. Bloqueados: 0; não executados: 0.

**First-pass Homologation Rate** = **27 / 31 = 87,1 %** (T1). Depois das correções (T3): 14/14 nos cenários reexecutados; os 4 reprovados em T1 passaram em T2/T3.

**Homologation Remediation Rate** = deficiências corrigidas e revalidadas em clone novo / confirmadas = **4 / 5 = 80 %** em revisão simulada (DEF-HOM-05 pendente por depender do commit do bit). Na fonte versionada (fork): **0 / 5**, até o mantenedor commitar.

## 6. Baseline de reprodutibilidade

| Propriedade | Resultado observado |
|---|---|
| Revisão candidata | `dae63f3` (fork, `main`); conteúdo corrigido validado em `81aa9f8` (simulada) |
| Clonagem limpa | PASS: clones reais, sem herança, sem `alternates` |
| Instalação determinística | PASS: `npm ci` pela subida; cache vazio funciona |
| Preservação dos lockfiles | PASS: 4/4 iguais em todos os clones |
| Configuração | PASS: tudo gerado pela subida; nenhuma variável |
| Inicialização | PASS: READY 26–31 s (primeira), 7,7 s (repetida), 20,4 s (recuperação) |
| Readiness | PASS: health, logins, triagem, telas |
| Seed | PASS: 3 contas, 3 papéis; repetida cria 0 |
| Funcionalidades essenciais | PASS: telas, caixa-preta 51/51 ×2, funcional 21+1 XFAIL, navegador 5/5 |
| G1 a G10 | PASS (13/13 com B1–B3) |
| Gates próprios | PASS |
| Executor central | PASS: catálogo completo; `test:gates` 80/80 |
| Demonstrações de violações | PASS: 6/6 + 7 inéditas |
| Kit oficial | PASS: 19/19, íntegro |
| Regressões | PASS em T3; T1 com 1 falha de teste corrigida (INC-016) |
| Isolamento entre cópias | PASS: dois clones e uma worktree |
| Encerramento | PASS: seletivo nos dois sentidos; recursos externos preservados |
| Suficiência documental | Parcial em `dae63f3` (2 lacunas); suficiente em `81aa9f8` |
| Dependências ocultas impeditivas | 1 em `dae63f3` (bit do hook); 0 em `81aa9f8` |
| Requisitos obrigatórios pendentes | 1 em `dae63f3` (critério do hook / Fluxo 7); 0 no conteúdo de `81aa9f8` |

## 7. Pendências e bloqueios

**Impeditivo:** DEF-HOM-04 / INC-010 / ACT-017. No commit que corrigir o bit, atualizar também (DEF-HOM-05): `README.md` linha "Estado desta documentação", §1 (linha do hook), §5.4 (bloco "Pendência"), §12 (linha do aviso) e §13 (primeira linha); `docs/incidentes.md` e `docs/incidentes/INC-010.md` (hash, estado); `docs/incidentes/acoes.md` (ACT-017). Depois, reconferir o Fluxo 7 num clone novo do SHA real.

**Não impeditivos:** Windows/WSL, macOS e Docker Desktop não executados (R-108); download de navegador do Playwright depende de rede (R-119); decisões Q-P12-03, Q-P14-02, Q-P15-01..04, Q-P16-01/02, Q-P17-01/03 e Q-P19-01 em [requirements/06](../requirements/06-open-questions.md).

## 8. Elegibilidade e entrada do Passo 20

- `dae63f3`: **NÃO ELEGÍVEL** (Fluxo 7 eliminatório reprova).
- Conteúdo de `81aa9f8` (bit + arquivos deste passo): elegível com pendências não impeditivas. Só vale para a auditoria depois de commitado no fork; o SHA real será outro e precisa de uma reconferência proporcional num clone novo (subida, gates, kit, Fluxo 7), porque `81aa9f8` nunca foi publicado.

Matriz preliminar:

| Critério oficial | Implementação | Evidência no clone novo | Status para auditoria |
|---|---|---|---|
| Subida em clone limpo informa endereços, banco, anexos | `harness/env/up.mjs` | HOM-START-A-001, B-001 | Pronto |
| Subida repetida; contas entram | idem; seed | HOM-START-A-003; HOM-FUNC-002 | Pronto |
| Duas worktrees, login, chamado não vaza, triagem própria | `harness/env/` | HOM-FUNC-002, HOM-ISO-WT-001 | Pronto |
| Derrubar uma não afeta a outra | `down.mjs` | HOM-STOP-001/002 | Pronto |
| Caixa-preta do base contra as duas | — | HOM-FUNC-003 | Pronto |
| Gates passam na `main` | `harness/gates/` | HOM-ISO-GATES-001 | Pronto (reconferir no SHA final) |
| Cada violação G1–G10 com ID e arquivo | idem | HOM-KIT-001, HOM-GATE-004 | Pronto |
| Roda tudo antes de sair | executor | linhas de várias regras por rodada | Pronto |
| Sem supressões nem exclusões | configurações | HOM-DOC-001 | Pronto |
| Regras próprias com motivação e exemplo | B1–B3, `harness/violacoes/` | HOM-GATE-003/004 | Pronto |
| Hook bloqueia tipo e lint num clone novo | `.githooks/pre-commit` | HOM-HOOK-001 (FAIL), 002 (PASS simulado) | Pronto em `98bd64f` (HOM-HOOK-003) |
| `AGENTS.md` ≤ 60 e conteúdo; `CLAUDE.md` aponta | — | HOM-DOC-001, sessões | Pronto |
| Comandos e caminhos do `AGENTS.md` funcionam | `check-docs` | HOM-DOC-001 | Pronto |
| ≥ 3 incidentes com hash que mexe no harness | `docs/incidentes.md` | HOM-DOC-001 (10 hashes) | Pronto (INC-016 ganha hash no commit) |
| README com as seções do Entregável | README | delivery/02; HOM-DOC-002 | Pronto (com DEF-HOM-05 no commit do bit) |
| Pastas fixas | — | HOM-DOC-001 | Pronto |
| Fork público, tudo na `main` | GitHub | `git ls-remote` | Pronto após o commit e o push |

## 9. Integridade

- Pasta do mantenedor: só lida (comandos não destrutivos), nada alterado nem copiado para os clones.
- Clones: `git status` vazio e lockfiles intactos em A, B, C, D, E no fim; mutações experimentais desfeitas; worktree removida.
- Ambientes: todos encerrados com `npm run down -- --purge`; Docker sem containers, volumes ou redes do Balcão; nenhum processo restante.
- Sensível: nenhum token nas evidências (as sessões imprimiram só status e papel), só credenciais públicas de desenvolvimento.
- Verificações não enfraquecidas (doc 04 §9).
- Checkpoint: nenhum commit no fork; revisões simuladas só na origem local descartável; arquivos da entrega copiados sem commit.

## 10. Depois da homologação: commit `98bd64f`

Q-P19-01 respondida pelo mantenedor (dois commits). O primeiro, `98bd64f` (2026-12-08), versiona `.githooks/pre-commit` como `100755` e ajusta os seis trechos do README que descreviam o hook como `100644` (DEF-HOM-05). Os arquivos deste passo entram no commit seguinte, já com o hash registrado no INC-010 e na ACT-017.

| Verificação | Revisão | Clone | Resultado | Evidência |
|---|---|---|---|---|
| Modo do hook | `98bd64f` (GitHub) | novo, `workspace-g/copia-a` | `100755` | HOM-HOOK-003 |
| `npm run up` | idem | idem | READY em 27,3 s; `[HOOK] pre-commit ativo` | idem |
| Fluxo 7: erro de tipo | idem | idem | commit bloqueado, `G1` | idem |
| Fluxo 7: variável sem uso | idem | idem | commit bloqueado, `G2` | idem |
| Encerramento | idem | idem | `down --purge`, `git status` vazio | idem |

Com isso DEF-HOM-04 e DEF-HOM-05 ficam corrigidas na fonte versionada: **Homologation Remediation Rate = 5 / 5** quando o commit dos arquivos deste passo existir (DEF-HOM-01..03 entram nele). INC-010 → RESOLVED; CLOSED depende da ACT-018. A revisão `98bd64f` sozinha ainda não tem as correções DEF-HOM-01..03; o SHA elegível é o do commit seguinte, que precisa de reconferência num clone novo (subida, gates, kit, Fluxo 7, regressão).
