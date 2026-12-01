# 11 — Estratégia de Gerenciamento de Mudanças (Change Management Strategy)

> Passo 4 · 2026-12-01. Convenção **proposta**: o repositório original não tem convenção (um único commit "commit inicial"; os commits dos Passos 1–3 usam frases livres em português). Nenhum hook ou validador de commit é configurado nesta etapa.

## 1. Convenção de mensagens

Conventional Commits, com descrição em português (o `CLAUDE.md` aceita português ou inglês):

```text
<tipo>(<escopo>): <descrição curta no imperativo>

<corpo opcional: o quê e por quê>

Refs: <requisitos, ADR, VIO, BASE-FAIL, incidente>
```

| Tipo | Uso | Exemplos de escopo |
|---|---|---|
| `docs` | documentação de passos, ADRs, evidências, `AGENTS.md`, README | `baseline`, `adr`, `agents`, `evidence` |
| `feat` | capacidade nova do harness | `infra`, `isolation`, `gates`, `hook` |
| `fix` | correção de violação ou bug | `architecture`, `seed`, `cors` |
| `refactor` | mudança de estrutura sem mudar comportamento | `api`, `web` |
| `test` | testes e baterias adversariais | `gates`, `isolation` |
| `chore` | manutenção sem efeito funcional (ex.: `.gitattributes`) | `repo` |

Exemplos: `docs(baseline): registra a baseline inicial do projeto` · `feat(gates): implementa a regra G4` · `fix(architecture): remove o Prisma das rotas HTTP (VIO-001..005)`.

## 2. Granularidade

- Um commit por subentrega verificável (ex.: P8.4 = regra G4 + configuração + bateria da regra), nunca "um commit por passo inteiro" quando o passo tem subentregas.
- Commits de prevenção de incidente devem mexer no harness (script, configuração de gate, hook ou documentação para agentes) e ser **separados**, para o hash citado em `docs/incidentes.md` mostrar exatamente a prevenção (CA-V10.4).
- Nunca misturar correção de violação (Passo 9) com criação de gate (Passo 8) no mesmo commit.

## 3. Branches e integração

| Item | Regra |
|---|---|
| Branch principal | `main` (entregável final, `ENUNCIADO.md:263`) |
| Branches auxiliares | `passo-<n>/<assunto>` só quando a entrega tiver várias subentregas ou risco de deixar `main` quebrada (ex.: Passos 8 e 9) |
| Integração | merge com `--no-ff` ou fast-forward; **proibido squash e rebase de commits já publicados**, porque os hashes dos incidentes precisam existir no histórico (Q-25) |
| Histórico | Proibido `push --force`, `reset --hard` em `main`, reescrita de commits publicados |
| Upstream | Somente leitura; nunca push para `upstream` |

## 4. Rastreabilidade

| Relação | Como |
|---|---|
| Commit → entrega | Escopo + linha `Refs: P<n>` |
| Commit → requisito | `Refs: RF-xx, RA-xx…` |
| Commit → ADR | `Refs: ADR-0xx`; ADR muda de "Proposto" para "Aceito" no mesmo commit que o implementa |
| Commit → falha/violação | `Refs: VIO-0xx, BASE-FAIL-0xx` |
| Entrega → evidência | `docs/evidence/P<n>-<assunto>.md` ([planning/04](../planning/04-evidence-strategy.md)) com o SHA do commit verificado |

## 5. Revisão e regressão

1. Antes de cada commit: `git status --short` e `git diff --cached --stat`; staging seletivo (nunca `git add .`).
2. Comparar com a baseline: unitários 33/33, integração 7/7, caixa-preta 51/51, `tsc` 0 erros em `api` e `web`, cenários FB-01..FB-24 ([05](05-functional-baseline.md)). Qualquer piora em relação a estes números é regressão.
3. Lockfiles: comparar `git hash-object` com [03 §2](03-dependency-installation.md); mudança só em commit próprio e justificado.
4. Kit: o resultado de referência é "0/19 barradas" (K-1); cada entrega do Passo 8 deve aumentar o número de `barrada` sem regredir os anteriores.

## 6. Checkpoint da baseline

| Item | Valor |
|---|---|
| Commit original do upstream | `e515681c6173ac8e22b46f5ca3cadf052adc2c71` |
| Commit analisado | `7868619392827d5510f3f04a2de501a0f4d61452` |
| Commit de documentação da baseline | a criar sobre `7868619`, contendo só `docs/baseline/` e as atualizações em `docs/requirements/` e `docs/discovery/11` — **depende da autorização do Igor** |
| Tag proposta | `baseline-v0` (anotada) apontando para o commit de documentação da baseline; não existe nenhuma tag hoje |
| Relação | `e515681` ← `349a859` ← `781b1a6` ← `7868619` ← commit da baseline |

Comando previsto (após autorização):

```bash
git add docs/baseline docs/requirements/05-traceability-matrix.md docs/requirements/06-open-questions.md docs/requirements/07-risk-register.md docs/discovery/11-existing-violations.md
git commit -m "docs(baseline): estabelece a baseline inicial do projeto"
git tag -a baseline-v0 -m "Baseline inicial (Passo 4)" <SHA_DO_COMMIT>
```

O push para `origin` também depende da autorização do Igor. A publicação final da entrega não acontece nesta etapa.
