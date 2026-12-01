# 01 — Forças Arquiteturais (Architecture Drivers)

> Passo 3 — Definição da arquitetura do harness e planejamento técnico.
> Entradas verificadas: [`ENUNCIADO.md`](../../ENUNCIADO.md), [`docs/requirements/`](../requirements/02-requirements-catalog.md) (Passo 1) e [`docs/discovery/`](../discovery/01-repository-assessment.md) (Passo 2), lidos no commit `781b1a6`.
> Documentos irmãos: [02](02-quality-attributes.md) · [03](03-architecture-to-be.md) · [04](04-architectural-boundaries.md) · [05](05-operational-architecture.md) · [06](06-operational-contracts.md) · [07](07-isolation-design.md) · [08](08-reproducibility-strategy.md) · [09](09-gates-architecture.md) · [10](10-tool-selection.md) · [11](11-violation-remediation-strategy.md) · [12](12-agent-governance-design.md) · [13](13-incident-management-design.md) · [14](14-test-and-validation-strategy.md) · [15](15-repository-structure.md) · [16](16-architecture-tradeoffs.md) · [ADRs](adr/README.md) · [Especificações G1–G10](../specifications/gates/README.md) · [Planejamento](../planning/01-implementation-plan.md)

## 1. Verificação das entradas (antes de decidir)

| Verificação | Resultado | Evidência |
|---|---|---|
| Artefatos do Passo 1 presentes | Sim: `docs/requirements/01..07` (commit `349a859`) | `git ls-files docs/requirements` |
| Artefatos do Passo 2 presentes | Sim: `docs/discovery/01..15` (commit `781b1a6`) | `git show --stat HEAD` |
| Código mudou desde a análise do Passo 2? | **Não.** `git diff --name-only e515681 HEAD -- ':!docs'` retorna 0 arquivos; o diagnóstico (feito sobre `349a859`) continua válido para o código | comando executado nesta etapa |
| Cópias em `/mnt/project-files` × repositório | 22 documentos com o mesmo MD5 nos dois lugares | `md5sum` dos dois lados |
| Consistência entre documentos | IDs do Passo 1 (RF/RN/RA/RT/RO/RG/RE/RNF, CA, Q, DP, R-01..R-23) usados sem conflito no Passo 2; o Passo 2 continuou os riscos (R-24..R-32) e criou VIO-001..049, I-01..I-26, GAP-H-01..22, F-01..F-16, C-01..C-25 | leitura cruzada |
| Correspondência diagnóstico × repositório | Conferida por amostragem nesta etapa: `api/src/http/app.ts:12` (CORS fixo), `api/src/main.ts:3` (`PORT`), `api/src/jobs/triage-worker.ts:4-8`, `api/prisma/seed.ts:7-32` (`create`), `docker-compose.yml` (5432 fixa, sem `name:`), `.gitignore` (3 linhas), `kit-gates/verificar.sh` (exige `git status` limpo, lê `$AQUI/violacoes`) | leitura nesta etapa |
| Estado do working tree | Limpo; `main` = `origin/main` = `781b1a6`; 124 arquivos `i/lf w/crlf`, 22 `i/lf w/lf`; sem hooks ativos; sem `node_modules`/`.env` | `git status`, `git ls-files --eol` |
| Lacunas impeditivas | **Nenhuma para planejar.** G1 e G3 continuam NÃO VERIFICADOS (dependências não instaladas); isso limita a certeza sobre a carga do Passo 9, não a arquitetura | [discovery/10](../discovery/10-mandatory-gates-assessment.md) |
| Pendências do Igor (não decididas aqui) | **Q-01** "nove passos" × 11 do fluxo; **aprovação dos 6 derivados** (RO-08..RO-12, RNF-03); **Q-27** WSL ou Windows | [requirements/06](../requirements/06-open-questions.md) |

Tratamento das pendências nesta etapa: os 11 passos do fluxo continuam preservados (1–9 eliminatórios); os derivados aparecem como "M* — pendente de aprovação" em toda a rastreabilidade; as decisões que dependem de Q-27 ficam com status **Proposto — aguarda Q-27** ([ADR-008](adr/ADR-008-politica-de-fim-de-linha.md)).

## 2. Classificação dos fatores

Categorias: **C** Constraint · **D** Driver · **QA** Quality Attribute · **T** Trade-off · **R** Risk.

| ID | Fator | Cat. | Origem / evidência | Requisitos |
|---|---|---|---|---|
| F-AR-01 | Máquina do avaliador: só Linux/macOS, Docker, Git e Node.js LTS; o resto roda em container | C | `§TEC` | RT-08 |
| F-AR-02 | Stack fixa (Express, Prisma, Postgres, React, Vite); ferramentas de desenvolvimento livres | C | `§NM` | RT-09 |
| F-AR-03 | Pastas e entradas fixas não podem ser movidas nem renomeadas | C | `§NM`, `§FLX-11` | RA-07 |
| F-AR-04 | API HTTP idêntica; a caixa-preta do repositório base é o contrato | C | `§NM`, `§FLX-4` | RN-01, RN-04 |
| F-AR-05 | IA fake por padrão, sem chave; modo `openai` continua compilando | C | `§NM`, `§FE` | RN-03, RN-06 |
| F-AR-06 | Worker continua processo separado da API | C | `§NM` | RA-08 |
| F-AR-07 | Sem supressões e sem exclusões de arquivos de `api/src` e `web/src` (salvo a exceção que define a regra) | C | `§R2`, `§FLX-8` | RT-05, RT-06 |
| F-AR-08 | Saída dos gates: uma linha `ID arquivo` por violação; roda tudo; código ≠ 0 | C | `§R2`, `KIT` | RF-08..RF-11 |
| F-AR-09 | O kit exige `git status` limpo e dependências instaladas; não pode ser modificado | C | `kit-gates/README.md`, `verificar.sh:24-29` | RO-11*, RO-12* |
| F-AR-10 | Tudo na `main` de um fork público; hashes de incidentes válidos no histórico | C | `§ENT`, `§FLX-10` | RE-01, RE-02, RG-08 |
| F-AR-11 | Duas cópias simultâneas sem dividir porta, banco, anexos nem worker | D | `§R1`, `§FLX-2/3` | RO-01..RO-05 |
| F-AR-12 | Um comando sobe tudo a partir de clone limpo; reexecutável; outro derruba só a cópia | D | `§R1`, `§FLX-1/9` | RF-01..RF-06 |
| F-AR-13 | Gates generalizam além do kit (outros nomes, sintaxes, arquivos novos) | D | `§R2`, `§FLX-5` | RT-07 |
| F-AR-14 | Agentes como consumidores diretos: `AGENTS.md` ≤ 60 linhas, comandos verdadeiros | D | `§R3` | RG-01..RG-05 |
| F-AR-15 | Imports só de tipo contam em G6/G8 (e, por precaução, G4/G7/G9) | D | `§R2`, REC-10 | RA-01..RA-06 |
| F-AR-16 | 30 violações confirmadas exigem refatoração real (G4/G6 mexem em boa parte da API) | D | [discovery/11](../discovery/11-existing-violations.md) | RE-08 |
| F-AR-17 | 26 recursos de isolamento, 12 de risco alto, dos dois lados (API e front) | D | [discovery/08](../discovery/08-isolation-assessment.md) | RO-01..RO-05 |
| F-AR-18 | Lockfiles v3 íntegros e coerentes → `npm ci` viável | D | [discovery/07 §5](../discovery/07-operational-assessment.md) | RO-08* |
| F-AR-19 | Reprodutibilidade (clone limpo, sem estado oculto) | QA | `§R1`, `§DICAS` | RNF-01 |
| F-AR-20 | Isolamento entre cópias | QA | `§R1` | RO-01..RO-05 |
| F-AR-21 | Determinismo dos gates | QA | `§R2` | RNF-03* |
| F-AR-22 | Feedback acionável para agentes | QA | `§DICAS` ("acertar de primeira") | RG-03, RF-09 |
| F-AR-23 | Tempo de feedback do hook × profundidade das verificações | T | `§R2` ("no mínimo tipo e lint") | RF-14, DP-06 |
| F-AR-24 | Postgres compartilhado (menos recursos) × Postgres por cópia (derrubada isolada simples) | T | `§R1`, Q-02 | RO-02, RF-04, RF-05 |
| F-AR-25 | Ferramentas especializadas (mais deps) × script próprio (mais manutenção) | T | `§R2` | RT-01..RT-04 |
| F-AR-26 | Rigor de G10 (exports usados só no arquivo, devDependencies) × falsos positivos | T | Q-05, Q-06, R-05 | RT-04 |
| F-AR-27 | Regra desligada silenciosamente por configuração | R | `§DICAS`, R-04 | RT-06 |
| F-AR-28 | Regressão funcional na refatoração | R | R-08 | RN-01 |
| F-AR-29 | CRLF/Windows quebrando scripts e `git status` | R | R-15, Q-27 | RT-08 |
| F-AR-30 | Processos órfãos e derrubada que afeta outra cópia | R | R-16, R-21 | RF-04, RF-05 |
| F-AR-31 | Esforço de referência 5–8 h; custo de manutenção deve ser baixo | D | `§OBJ` | — |
| F-AR-32 | Front sem testes automatizados; verificação manual pelo avaliador | R | R-32, Q-36 | RN-04, RN-05 |

\* derivados pendentes de aprovação do Igor.

## 3. Restrições que **não** foram introduzidas

Para não inventar requisitos: não há meta de tempo para subida ou gates (Q-23); não se exige CI; não se exige suporte nativo a Windows (o brief manda usar WSL); não se exige que o hook rode todos os gates; não se exige formato específico para "o banco" (Q-15). Onde esta etapa propõe metas (ex.: tempo do hook), elas são marcadas como **decisões propostas**, não como requisitos.

## 4. Drivers dominantes (síntese)

1. **Isolamento por cópia completo** (não só portas) — determina ADR-002..ADR-006.
2. **Gates generalizáveis e auditáveis** com saída no formato do kit — determina ADR-009, ADR-010.
3. **Reprodutibilidade em clone limpo** sem tocar nos lockfiles — determina ADR-007, ADR-008.
4. **Agentes acertando de primeira** com documentação curta e verdadeira — determina ADR-011, ADR-013, ADR-014.
5. **Comportamento da API intocado** durante a refatoração — determina a estratégia de correção ([11](11-violation-remediation-strategy.md)) e a regressão ([14](14-test-and-validation-strategy.md)).
