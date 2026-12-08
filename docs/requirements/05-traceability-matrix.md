# 05 — Matriz de Rastreabilidade

> Requisitos: [02](02-requirements-catalog.md) · Gates: [03](03-mandatory-gates.md) · Critérios: [04](04-acceptance-criteria.md) · Questões: [06](06-open-questions.md) · Riscos: [07](07-risk-register.md)
>
> **Entrega relacionada** usa os entregáveis E1–E11 de [01 §10](01-brief-analysis.md#10-entregáveis-obrigatórios).
> **Status**: nenhum requisito está implementado ou validado. Valores: `Especificado` (entendido, com CA e validação) · `Especificado/Q` (entendido, com questão aberta) · `Pendente` (depende de etapa posterior para ser detalhado).

## 1. Matriz

| Requisito | Origem | Regra associada | Critério de aceite | Estratégia de validação | Entrega relacionada | Status |
|---|---|---|---|---|---|---|
| RF-01 | `§OBJ`, `§R1`, `§FLX-1` | — | CA-AMB-01, CA-V1.1 | Clone novo + subida + health/login/triagem | E2 | Especificado |
| RF-02 | `§R1`, `§FLX-1/2` | — | CA-AMB-01, CA-V1.2, CA-V2.2 | Inspeção da saída | E2, E3 | Especificado/Q (Q-15) |
| RF-03 | `§R1`, `§FLX-1` | — | CA-AMB-02, CA-V1.3, CA-V1.4 | Subida 2× + logins | E2 | Especificado/Q (Q-19) |
| RF-04 | `§R1`, `§FLX-9` | — | CA-AMB-04, CA-V9.1, CA-V9.3, CA-V9.4 | Derrubar + inspeção de processos | E2 | Especificado/Q (Q-02) |
| RF-05 | `§R1`, `§FLX-9` | — | CA-AMB-04, CA-V9.1 | Derrubar B, health de A | E2, E3 | Especificado/Q (Q-02) |
| RF-06 | `§FLX-9` | — | CA-V9.2 | Re-subir B | E2 | Especificado |
| RF-07 | `§R2` | G1–G10 + próprias | CA-GAT-01, CA-GAT-03 | Execução do comando | E4 | Especificado |
| RF-08 | `§R2`, `§FLX-5` | G1–G10 | CA-GAT-03, CA-V5.3 | Violações simultâneas | E4 | Especificado |
| RF-09 | `§R2`, `KIT` | G1–G10 | CA-GAT-02, CA-V5.2 | Kit `verificar.sh` | E4 | Especificado/Q (Q-12) |
| RF-10 | `§R2`, `KIT` | G10 | CA-GAT-02, CA-V5.2 | Kit `G10-b` | E4 | Especificado/Q (Q-12) |
| RF-11 | `§R2` | G1–G10 | CA-GAT-01, CA-GAT-02 | `$?` com/sem violação | E4 | Especificado |
| RF-12 | `§OBJ`, `§R2` | G1–G10 | CA-GAT-02 | Kit + bateria adversarial | E4 | Especificado |
| RF-13 | `§R2` | Próprias | CA-GAT-05, CA-V6.1 | Aplicar exemplos versionados | E4, E9 | Pendente (DP-05, após Passo 2) |
| RF-14 | `§R2`, `§FLX-7` | G1, G2 | CA-GAT-06, CA-V7.1, CA-V7.2 | Roteiro `§FLX-7` | E6 | Especificado/Q (Q-16) |
| RF-15 | `§R2` | G1, G2 | CA-GAT-06, CA-V7.1, CA-V7.4 | Clone novo + subida + commit | E6 | Especificado/Q (Q-17) |
| RF-16 | `§CA-GAT`, `§FLX-7` | G1, G2 | CA-V7.3 | Leitura da configuração | E6 | Especificado |
| RF-17 | `§R1`, `§FLX-3` | — | CA-AMB-03, CA-V2.3, CA-V3.3 | Login e listagem nos dois fronts | E3 | Especificado |
| RF-18 | `§R1`, `§FLX-3` | — | CA-AMB-03, CA-V3.1, CA-V3.4 | Triagem nas duas cópias | E3 | Especificado |
| RN-01 | `§NM`, `§FLX-4` | — | CA-AMB-05, CA-V4.1, CA-V4.2 | Suíte caixa-preta base × 2 | E11 | Especificado |
| RN-02 | `§HOJE`, `§NM` | — | CA-AMB-02, CA-V1.4 | Login das 3 contas | E2, E11 | Especificado |
| RN-03 | `§HOJE`, `§NM` | — | CA-AMB-05, CA-V3.1, CA-V4.1 | Subir sem chave | E2, E11 | Especificado |
| RN-04 | `§FOCO`, `§FE` | — | CA-AMB-05, CA-V3.1..CA-V3.4 | Suíte + roteiro manual do front | E11 | Especificado/Q (Q-36) |
| RN-05 | `§FLX-3` | — | CA-V3.1 | Roteiro manual cronometrado | E11 | Especificado |
| RN-06 | `§FE` | G1 | CA-GAT-01, CA-X-03 | Type check | E5, E11 | Especificado |
| RA-01 | `§R2` | **G4** | CA-GAT-02, CA-V5.2, CA-V5.4 | Kit `G04` + variações | E4, E5 | Especificado/Q (Q-08) |
| RA-02 | `§R2` | **G5** | CA-GAT-02, CA-V5.2, CA-V5.4 | Kit `G05` + variações | E4, E5 | Especificado/Q (Q-09) |
| RA-03 | `§R2` | **G6** | CA-GAT-02, CA-V5.2, CA-V5.4 | Kit `G06` + imports de tipo | E4, E5 | Especificado |
| RA-04 | `§R2` | **G7** | CA-GAT-02, CA-V5.2, CA-V5.4 | Kit `G07` + variações | E4, E5 | Especificado/Q (Q-10) |
| RA-05 | `§R2` | **G8** | CA-GAT-02, CA-V5.2, CA-V5.4 | Kit `G08` + variações | E4, E5 | Especificado/Q (Q-11) |
| RA-06 | `§R2` | **G9** | CA-GAT-02, CA-V5.2, CA-V5.4 | Kit `G09` + ciclos indiretos | E4, E5 | Especificado/Q (Q-07) |
| RA-07 | `§NM`, `§FLX-11` | — | CA-DOC-06, CA-V11.1 | `ls -d` | E5 | Especificado |
| RA-08 | `§NM` | — | CA-X-02, CA-V1.5 | Lista de processos | E2 | Especificado |
| RT-01 | `§R2` | **G1** | CA-GAT-02, CA-V5.2, CA-V7.1 | Kit `G01` + hook | E4, E5, E6 | Especificado/Q (Q-03) |
| RT-02 | `§R2` | **G2** | CA-GAT-02, CA-V5.2, CA-V7.2 | Kit `G02` + hook | E4, E5, E6 | Especificado/Q (Q-04) |
| RT-03 | `§R2` | **G3** | CA-GAT-02, CA-V5.2 | Kit `G03` | E4, E5 | Especificado |
| RT-04 | `§R2` | **G10** | CA-GAT-02, CA-V5.2, CA-V5.4 | Kit `G10` + variações | E4, E5 | Especificado/Q (Q-05, Q-06) |
| RT-05 | `§R2`, `§FLX-8` | G1, G2 (T3) | CA-GAT-04, CA-V8.1 | `git grep` | E5 | Especificado/Q (Q-14) |
| RT-06 | `§R2`, `§FLX-8` | G1–G10 (T3) | CA-GAT-04, CA-V8.2 | Revisão de configurações | E4, E5 | Especificado |
| RT-07 | `§R2`, `§FLX-5` | G1–G10 | CA-GAT-02, CA-V5.4 | Bateria adversarial | E4 | Especificado |
| RT-08 | `§TEC` | — | CA-AMB-01, CA-V1.1 | Execução em Linux/macOS limpo | E2 | Especificado/Q (Q-18, Q-27) |
| RT-09 | `§NM` | — | CA-X-01 | Revisão de dependências | E11 | Especificado |
| RT-10 | `KIT` | G1–G10 | CA-X-08 | Gates com `kit-gates/` presente | E4 | Especificado |
| RO-01 | `§R1`, `§FLX-2` | — | CA-AMB-03, CA-V2.2 | Comparar saídas | E3 | Especificado/Q (DP-02) |
| RO-02 | `§R1`, `§FLX-2/3` | — | CA-AMB-03, CA-V2.2, CA-V3.3 | Isolamento de dados | E3 | Especificado/Q (DP-01) |
| RO-03 | `§R1`, `§FLX-3` | — | CA-AMB-03, CA-V3.2 | `ls` das pastas | E3 | Especificado/Q (Q-21) |
| RO-04 | `§R1` | — | CA-AMB-03, CA-V3.4, CA-V9.4 | Triagem em B | E3 | Especificado |
| RO-05 | `§R1`, `§FLX-2` | — | CA-AMB-03, CA-V2.1 | `git worktree add` + subida | E3 | Especificado/Q (Q-26) |
| RO-06 | `§R1`, `§FOCO` | — | CA-AMB-02, CA-V1.3 | Subida 2× | E2 | Especificado |
| RO-07 | `§R1`, `§DICAS` | — | CA-AMB-01, CA-V1.1 | Clone novo | E2 | Especificado |
| RO-08 *(DER)* | `§DICAS`, `KIT` | — | CA-X-05 | `git diff` dos lockfiles | E2 | Especificado (aguarda aprovação) |
| RO-09 *(DER)* | `§FLX-1/2` | — | CA-V1.3, CA-V2.1 | Término do comando | E2 | Especificado/Q (Q-20) |
| RO-10 *(DER)* | `§R1`, `§HOJE` | — | CA-AMB-01, CA-V1.1 | Clone sem `.env` | E2 | Especificado (aguarda aprovação) |
| RO-11 *(DER)* | `KIT` | — | CA-X-04 | `git status --porcelain` | E2, E4 | Especificado (aguarda aprovação) |
| RO-12 *(DER)* | `KIT`, `§FLX-5` | — | CA-X-07 | Kit após subida | E2, E4 | Especificado (aguarda aprovação) |
| RG-01 | `§R3`, `§FLX-10` | — | CA-DOC-01, CA-V10.1 | `wc -l` | E7 | Especificado |
| RG-02 | `§R3` | G4, G5, G6, G8 (regras de camada) | CA-DOC-01, CA-V10.1 | Checklist de conteúdo | E7 | Especificado |
| RG-03 | `§R3` | — | CA-DOC-01 | Revisão qualitativa | E7 | Especificado |
| RG-04 | `§R3`, `§FLX-10` | — | CA-DOC-03, CA-V10.3 | Execução de comandos e `test -e` | E7 | Especificado |
| RG-05 | `§R3`, `§FLX-10` | — | CA-DOC-02, CA-V10.2 | Leitura | E7 | Especificado |
| RG-06 | `§R4` | — | CA-DOC-04, CA-V10.4 | Contagem de entradas | E10 | Especificado/Q (Q-24) |
| RG-07 | `§R4` | — | CA-DOC-04, CA-V10.4 | Revisão das entradas | E10 | Especificado |
| RG-08 | `§CA-DOC`, `§FLX-10` | — | CA-DOC-04, CA-V10.4 | `git show --stat` | E10 | Especificado/Q (Q-25) |
| RG-09 | `§R2` | Próprias | CA-GAT-05, CA-V6.1 | Revisão de documentação | E9 | Pendente (DP-05) |
| RG-10 | `§R2`, `§FLX-6` | Próprias | CA-GAT-05, CA-V6.1, CA-V6.2 | Aplicar/desfazer exemplo | E9 | Pendente (DP-05) |
| RE-01 | `§OBJ`, `§ENT` | — | CA-X-09 | Clone anônimo | E1 | Especificado |
| RE-02 | `§ENT` | — | CA-X-09 | Verificar `main` | E1 | Especificado |
| RE-03 | `§ENT` | — | CA-DOC-05, CA-V10.5 | Checklist README | E8 | Especificado |
| RE-04 | `§ENT` | — | CA-DOC-05, CA-V10.5 | Checklist README | E8 | Especificado |
| RE-05 | `§ENT` | G1–G10 + próprias | CA-DOC-05, CA-V10.5, CA-V6.1 | Checklist + execução | E8 | Especificado |
| RE-06 | `§ENT` | — | CA-DOC-05, CA-V10.5 | Checklist README | E8 | Especificado |
| RE-07 | `§ENT` | — | CA-DOC-05, CA-V10.5 | Link resolve | E8, E10 | Especificado |
| RE-08 | `§R2`, `§FOCO` | G1–G10 | CA-GAT-01, CA-GAT-04, CA-AMB-05 | Gates + grep + suíte | E5 | Especificado |
| RE-09 | `§FE` | — | CA-X-06 | `ls api/test/integration` | E5 | Especificado/Q (Q-03) |
| RNF-01 | `§R1`, `§DICAS` | — | CA-AMB-01, CA-V1.1 | Clone novo | E2 | Especificado |
| RNF-02 | `§FLX-3` | — | CA-V3.1 | Cronômetro | E3, E11 | Especificado |
| RNF-03 *(DER)* | `§R2` | G1–G10 | CA-X-07 | Execuções repetidas | E4 | Especificado (aguarda aprovação) |

## 2. Verificações de cobertura

| Verificação | Resultado |
|---|---|
| Requisitos sem critério de aceite | **Nenhum** (76/76 têm pelo menos um CA). |
| Requisitos sem estratégia de validação | **Nenhum**. |
| Critérios oficiais sem requisito associado | **Nenhum** (17/17 mapeados — ver [04 §2](04-acceptance-criteria.md#2-critérios-oficiais-checkboxes-do-brief)). |
| `CA-V*` sem requisito | **Nenhum** (36/36 têm coluna "Requisitos" preenchida). |
| `CA-X-*` sem requisito | **Nenhum** (9/9). |
| Regras G1–G10 sem requisito de catálogo | **Nenhuma**: G1→RT-01, G2→RT-02, G3→RT-03, G4→RA-01, G5→RA-02, G6→RA-03, G7→RA-04, G8→RA-05, G9→RA-06, G10→RT-04. |
| Requisitos ainda não totalmente compreendidos (`Especificado/Q`) | 27 (ver coluna Status). Nenhum impeditivo para o Passo 2. |
| Requisitos tratados em etapas posteriores (`Pendente`) | 3: RF-13, RG-09, RG-10 (dependem da escolha das regras próprias após o diagnóstico). |
| Requisitos derivados aguardando aprovação | 6: RO-08..RO-12, RNF-03. |
| Requisitos marcados como implementados/validados | **0** (correto para esta etapa). |

## 3. Principais dependências entre requisitos

```text
RO-06 (seed idempotente) ─┐
RO-07 (clone limpo) ──────┤
RO-10 (env automático) ───┼─► RF-01 (subida) ─► RF-02, RF-03, RF-15 (hook ativo), RO-12 (deps p/ gates)
RT-08 (portabilidade) ────┘                    │
                                               └─► RF-04 (derrubada) ─► RF-05, RF-06
RO-01..RO-04 (portas/banco/anexos/worker) ─► RO-05 (cópias simultâneas) ─► RF-17, RF-18, RF-05
DP-01 (estratégia de banco) ─► RO-02, RF-04, RF-05            (Q-02)
G1..G10 (RT-01..04, RA-01..06) ─► RF-12 ─► RF-07 ─► RF-08, RF-09, RF-10, RF-11
RT-05, RT-06 + RN-01, RN-04 ─► RE-08 (código corrigido, sem esconder)
RT-01 + RT-02 ─► RF-14 (hook) ─► RF-16
DP-05 (regras próprias, após Passo 2) ─► RF-13 ─► RG-09, RG-10 ─► RE-05
RG-01 ─► RG-02 ─► RG-04 ; RG-05 ; RG-06 ─► RG-07 ─► RG-08 ─► RE-07
```

## 4. Atualizações do Passo 3 (arquitetura)

> Adicionado em 2026-12-01. Colunas pedidas pelo roteiro do Passo 3. **Status "Planejado"**: há solução arquitetural e entrega responsável; **nada está implementado nem validado**. Componentes (CMP-*) em [architecture/03](../architecture/03-architecture-to-be.md); ADRs em [architecture/adr](../architecture/adr/README.md); entregas (P4–P20) em [planning/01](../planning/01-implementation-plan.md); cenários em [architecture/14](../architecture/14-test-and-validation-strategy.md), [07](../architecture/07-isolation-design.md) e [08](../architecture/08-reproducibility-strategy.md).

| Requisito | Regra | Componente | ADR | Enforcement | Entrega | Validação | Status |
|---|---|---|---|---|---|---|---|
| RF-01 | — | CMP-20, CMP-21 | ADR-001, ADR-005, ADR-007 | Script `npm run up` | P5 | REP-01, OP-01, CA-V1.1 | Planejado |
| RF-02 | — | CMP-21 (relatório) | ADR-001 | Relatório da subida ([06 §2]) | P5, P6 | CA-V1.2, CA-V2.2 | Planejado |
| RF-03 | — | CMP-21, CMP-10 | ADR-005, ADR-007 | Reconciliação + seed idempotente | P5 | REP-02, OP-02, CA-V1.3 | Planejado |
| RF-04 | — | CMP-21 | ADR-004, ADR-005 | `npm run down` (PIDs + projeto Compose) | P5, P6 | OP-04, CA-V9.3, CA-V9.4 | Planejado |
| RF-05 | — | CMP-21, CMP-22, CMP-25 | ADR-002, ADR-004, ADR-005 | Recursos por ID | P6 | ISO-06, CA-V9.1 | Planejado |
| RF-06 | — | CMP-21 | ADR-003 | Portas persistidas | P6 | ISO-07, CA-V9.2 | Planejado |
| RF-07 | G1–G10 + B* | CMP-20, CMP-30 | ADR-009 | `npm run gates` | P7 | CA-V5.1 | Planejado |
| RF-08 | G1–G10 | CMP-30 | ADR-009 | Executor roda todas as unidades | P7 | OP-08, ADV-MULTI, CA-V5.3 | Planejado |
| RF-09 | G1–G10 | CMP-30, CMP-32 | ADR-009 | Lista final `G<n> arquivo` | P7, P8 | Kit, CA-V5.2 | Planejado |
| RF-10 | G10 | CMP-32 (knip) | ADR-009, ADR-010 | Detalhe com a dependência | P8.10 | Kit G10-b | Planejado |
| RF-11 | — | CMP-30 | ADR-009 | Códigos 0/1/2 | P7 | OP-06, OP-08 | Planejado |
| RF-12 | G1–G10 | CMP-31, CMP-33 | ADR-010 | Uma unidade por ferramenta | P8 | Kit + bateria | Planejado |
| RF-13 | B* | CMP-31, CMP-33, CMP-36 | ADR-012 (+ ADR do P10) | Regras próprias | P10, P11 | CA-V6.1 | Planejado (aguarda P10) |
| RF-14 | G1, G2 (+G4–G9) | CMP-35 | ADR-011 | `.githooks/pre-commit` | P8.11, P9 | OP-09, CA-V7.1/7.2 | Planejado |
| RF-15 | — | CMP-21, CMP-35 | ADR-011 | `core.hooksPath` pela subida | P9 | CA-V7.1, CA-V7.4 | Planejado |
| RF-16 | — | CMP-35 | ADR-011 | Hook lista G1/G2 explicitamente | P8.11 | OP-10, CA-V7.3 | Planejado |
| RF-17 | — | CMP-12, config da API | ADR-006 | `CORS_ORIGIN` + `VITE_API_URL` por cópia | P6 | ISO-05, CA-V2.3 | Planejado |
| RF-18 | — | CMP-09 | ADR-004, ADR-005 | Worker por cópia no banco da cópia | P6 | ISO-03, CA-V3.4 | Planejado |
| RN-01 | — | CMP-01..CMP-14 | — | Caixa-preta do repositório base | P9, P17 | REG-01/02, CA-V4.* | Planejado |
| RN-02 | — | CMP-10 | — | Seed com as mesmas contas | P5 | CA-V1.4 | Planejado |
| RN-03 | — | CMP-08 | ADR-006 | `AI_MODE=fake` padrão preservado | P5 | REG-02 | Planejado |
| RN-04 | — | CMP-01..CMP-14 | — | Regressão | P9, P17 | REG-01..06 | Planejado |
| RN-05 | — | CMP-08, CMP-09 | — | Triagem fake inalterada | P17 | REG-06, CA-V3.1 | Planejado |
| RN-06 | G1, G7 | CMP-08 | ADR-010 | tsc + depcruise | P9 | G1/G7 verdes | Planejado |
| RA-01 | G4 | CMP-02, CMP-06 | ADR-010 | dependency-cruiser | P8.4, P9 | Kit + ADV-G4 | Planejado |
| RA-02 | G5 | CMP-03, CMP-12, CMP-34 | ADR-010 | Regra ESLint local | P8.5, P9 | Kit + ADV-G5 | Planejado |
| RA-03 | G6 | CMP-04, CMP-07 | ADR-010 | dependency-cruiser | P8.6, P9 | Kit + ADV-G6 | Planejado |
| RA-04 | G7 | CMP-08 | ADR-010 | dependency-cruiser | P8.7, P9 | Kit + ADV-G7 | Planejado |
| RA-05 | G8 | CMP-11 | ADR-010 | dependency-cruiser | P8.8, P9 | Kit + ADV-G8 | Planejado |
| RA-06 | G9 | CMP-04, CMP-06 | ADR-010 | dependency-cruiser `circular` | P8.9, P9 | Kit + ADV-G9 | Planejado |
| RA-07 | — | estrutura | — | Pastas preservadas ([15]) | P9, P19 | CA-V11.1 | Planejado |
| RA-08 | — | CMP-09, CMP-21 | ADR-005 | Processo separado | P5 | CA-V1.5 | Planejado |
| RT-01 | G1 | CMP-33 (tsc) | ADR-010 | `tsc --noEmit` | P8.1 | Kit + ADV-G1 | Planejado |
| RT-02 | G2 | CMP-33 (ESLint) | ADR-010 | ESLint `--max-warnings 0` | P8.2 | Kit + ADV-G2 | Planejado |
| RT-03 | G3 | CMP-33 (Vitest) | ADR-010 | Vitest JSON | P8.3 | Kit + ADV-G3 | Planejado |
| RT-04 | G10 | CMP-33 (knip) | ADR-010 | knip | P8.10 | Kit + ADV-G10 | Planejado |
| RT-05 | G2 | CMP-33 | ADR-010 | `noInlineConfig`, `ban-ts-comment` | P8.2, P9 | CFG-01, CA-V8.1 | Planejado |
| RT-06 | todas | CMP-33 | ADR-010 | Configs sem exclusões; CFG-02 | P8, P15 | CFG-02, CA-V8.2 | Planejado |
| RT-07 | todas | CMP-36 | ADR-012 | Bateria adversarial | P8, P15 | ADV-G*, CA-V5.4 | Planejado |
| RT-08 | — | CMP-20, CMP-21, CMP-52 | ADR-001, ADR-008 | Node puro; pré-requisitos; fim de linha (Q-27) | P4, P5, P19 | REP-01, REP-11/12 | Planejado |
| RT-09 | — | — | — | Stack mantida | todos | Revisão | Planejado |
| RT-10 | todas | CMP-30 | ADR-009 | Escopo explícito `api`/`web` | P8 | BND-11, kit presente | Planejado |
| RO-01 | — | CMP-23 | ADR-003 | Portas dinâmicas | P6 | ISO-01, ISO-09 | Planejado |
| RO-02 | — | CMP-25 | ADR-004 | Postgres por cópia | P6 | ISO-01, ISO-03 | Planejado |
| RO-03 | — | CMP-21 | ADR-004 | `.balcao/uploads` | P6 | ISO-04 | Planejado |
| RO-04 | — | CMP-09, CMP-21 | ADR-005 | Worker por cópia | P6 | ISO-03 | Planejado |
| RO-05 | — | CMP-21..CMP-25 | ADR-002..ADR-006 | Isolamento completo | P6, P16 | ISO-01..14 | Planejado |
| RO-06 | — | CMP-10 | — | `upsert` | P5 | REP-02, REP-06 | Planejado |
| RO-07 | — | CMP-21 | ADR-007 | Clone limpo | P5, P19 | REP-01 | Planejado |
| RO-08 | — | CMP-21 | ADR-007 | `npm ci` | P5 | REP-14 | Planejado (derivado — aguarda aprovação) |
| RO-09 | — | CMP-21 | ADR-005 | Processos destacados | P5 | OP-01 | Planejado (derivado — aguarda aprovação) |
| RO-10 | — | CMP-21 | ADR-006 | `.env` gerado | P5 | REP-01, REP-08 | Planejado (derivado — aguarda aprovação) |
| RO-11 | — | CMP-24 | ADR-001, ADR-007 | `.balcao/` ignorado; nada no working tree | P5 | REP-13, OP-07 | Planejado (derivado — aguarda aprovação) |
| RO-12 | — | CMP-21 | ADR-007 | `npm ci` na raiz, api, web | P5 | Kit após a subida | Planejado (derivado — aguarda aprovação) |
| RG-01 | — | CMP-40 | ADR-013 | `AGENTS.md` ≤ 60 linhas | P12 | GOV-08, CA-V10.1 | Planejado |
| RG-02 | — | CMP-40 | ADR-013 | Seções obrigatórias | P12 | CA-V10.1 | Planejado |
| RG-03 | — | CMP-40, CMP-42 | ADR-013 | Índice + `docs/harness/` | P12 | Revisão | Planejado |
| RG-04 | — | CMP-40 | ADR-013 | Teste de comandos/caminhos | P12 | GOV-01/02, CA-V10.3 | Planejado |
| RG-05 | — | CMP-41 | ADR-013 | `CLAUDE.md` aponta | P12 | CA-V10.2 | Planejado |
| RG-06 | — | CMP-50 | ADR-014 | `docs/incidentes.md` | P13 | CA-V10.4 | Planejado |
| RG-07 | — | CMP-50 | ADR-014 | Estrutura do registro | P13 | CA-V10.4 | Planejado |
| RG-08 | — | CMP-50 | ADR-014 | Hash do commit de prevenção; sem reescrever histórico | P13, P20 | CA-V10.4 | Planejado |
| RG-09 | B* | especificações B* | ADR do P10 | Motivação documentada | P10 | CA-V6.1 | Planejado (aguarda P10) |
| RG-10 | B* | CMP-36 | ADR-012 | Exemplo `.modelo` fora de `src` | P11 | CA-V6.1/6.2 | Planejado (aguarda P10) |
| RE-01 | — | — | — | Fork público | P4, P20 | CA-X-09 | Planejado |
| RE-02 | — | — | — | `main` | P20 | CA-X-09 | Planejado |
| RE-03 | — | CMP-43 | — | README | P18 | CA-V10.5 | Planejado |
| RE-04 | — | CMP-43 | — | README | P18 | CA-V10.5 | Planejado |
| RE-05 | — | CMP-43 | — | README | P18 | CA-V10.5 | Planejado |
| RE-06 | — | CMP-43 | — | README | P18 | CA-V10.5 | Planejado |
| RE-07 | — | CMP-43, CMP-50 | ADR-014 | README | P18 | CA-V10.5 | Planejado |
| RE-08 | G1–G10 | CMP-01..CMP-14 | — | Correção real + CFG-01/02 | P9 | CA-V5.1, CA-V8.* | Planejado |
| RE-09 | — | CMP-14 | ADR-004 | Integração preservada (banco `_test`) | P9, P17 | REG-04 | Planejado |
| RNF-01 | — | CMP-21 | ADR-007 | Reprodutibilidade | P5, P19 | REP-* | Planejado |
| RNF-02 | — | CMP-09 | — | Intervalo atual | P17 | REG-06 | Planejado |
| RNF-03 | G1–G10 | CMP-30 | ADR-009 | Saída ordenada e determinística | P7, P15 | Execuções repetidas | Planejado (derivado — aguarda aprovação) |

### 4.1 Verificações do Passo 3

| Verificação | Resultado |
|---|---|
| Requisitos obrigatórios com solução planejada | 76/76 (3 dependem da escolha das regras próprias no P10; 6 derivados aguardam aprovação) |
| Regras G1–G10 com enforcement definido | 10/10 ([specifications/gates](../specifications/gates/README.md)) |
| Critérios oficiais (17) com estratégia de validação | 17/17 ([planning/05](../planning/05-final-acceptance-plan.md)) |
| Decisões relevantes com justificativa | 14 ADRs, todos "Proposto" |
| Componentes sem finalidade | Nenhum (cada CMP cita requisito ou risco) |
| Requisitos marcados como implementados/validados | **0** |

## 5. Atualizações do Passo 4 (baseline)

> Adicionado em 2026-12-01. Estado **observado** no commit `7868619` (código = upstream `e515681`), ambiente B de [baseline/02](../baseline/02-environment-inventory.md). Nenhum requisito passou a "Implementado": a baseline só registra o ponto de partida. Falhas em [baseline/09](../baseline/09-known-failures.md); evidências em [baseline/12](../baseline/12-baseline-evidence-index.md).

| Requisito | Estado inicial | Evidência | Falha associada | Entrega futura | Status |
|---|---|---|---|---|---|
| RF-01 | Subida manual de 6 passos funciona; não há comando único | EVD-BASE-041..052 | — | P5 | Não atendido (comportamento original confirmado) |
| RF-03, RO-06 | Segunda seed falha (P2002) | EVD-BASE-046 | BASE-FAIL-002 | P5 | Não atendido (confirmado) |
| RF-04 | Encerramento só por Ctrl+C e `compose down` não documentado | EVD-BASE-081/082 | BASE-FAIL-013 | P5, P6 | Não atendido (confirmado) |
| RF-07..RF-12 | Nenhum comando de gates; kit 0/19 barradas | EVD-BASE-070/071 | BASE-FAIL-003, 004 | P7, P8 | Não atendido (confirmado) |
| RF-14..RF-16 | Sem hook | discovery/09 | BASE-FAIL-008 | P8.11, P9 | Não atendido |
| RF-17 | CORS fixo em `localhost:5173` | FB-21, FB-22 | BASE-FAIL-009 | P6 | Não atendido (confirmado) |
| RN-01 | Caixa-preta 51/51 | EVD-BASE-021 | — | preservar (P9, P17) | **Comportamento inicial confirmado** |
| RN-02 | 3 contas logam com as senhas do README | FB-02a..c, EVD-BASE-047 | — | preservar | **Confirmado** |
| RN-03 | `AI_MODE=fake` sem chave; triagem e sugestão funcionam | FB-07, FB-08, FB-15 | — | preservar | **Confirmado** |
| RN-04 | Fluxos F-01..F-15 exercitados (27 cenários) | [baseline/05](../baseline/05-functional-baseline.md) | — | preservar | **Confirmado** (referência de regressão) |
| RN-05 | Chamado de referência vira "Financeiro / prioridade Urgente" | FB-25, EVD-BASE-062 | — | preservar | **Confirmado** |
| RN-06 | `tsc` da API sem erros (inclui o caminho `openai`) | EVD-BASE-030 | — | preservar | **Confirmado** (compila) |
| RT-01 (G1) | Código conforme: 0 erros em `api` e `web` | EVD-BASE-030/031 | BASE-FAIL-004 (sem gate) | P8.1 | Código conforme; gate não implementado |
| RT-02 (G2) | Sem linter; violações por leitura (VIO-031..034) | EVD-BASE-034 | BASE-FAIL-008 | P8.2, P9 | Não atendido; execução inconclusiva |
| RT-03 (G3) | 33/33 unitários | EVD-BASE-020 | BASE-FAIL-004 (sem gate) | P8.3 | Código conforme; gate não implementado |
| RA-01..RA-06, RT-04 (G4–G10) | Não conformes por leitura (VIO-001..030); nenhuma verificação executável | EVD-BASE-070 | BASE-FAIL-003, 008 | P8, P9 | Não atendido |
| RA-07 | Pastas fixas existem | `ls -d` do `ENUNCIADO.md:256` no clone (todas presentes) | — | preservar | **Confirmado** |
| RT-08 | Node 22.23.5 OK no Linux; CRLF quebra o kit no Bash; Windows não testado | EVD-BASE-006, 072 | BASE-FAIL-005, 010 | P5 (após Q-27, Q-41) | Bloqueado parcialmente |
| RO-01..RO-05 | Portas, banco, anexos, CORS e projeto Compose fixos (comportamento original confirmado) | [baseline/04](../baseline/04-operational-baseline.md) | BASE-FAIL-009, 011, 012 | P6 | Não atendido |
| RO-07, RNF-01 | 18 dependências de estado local | [baseline/10](../baseline/10-local-state-dependencies.md) | BASE-FAIL-001 | P5 | Não atendido |
| RO-08 *(DER)* | `npm ci` preservou os 3 lockfiles (hashes iguais) | EVD-BASE-013 | — | P5 (manter `npm ci`) | Comportamento confirmado com `npm ci`; o README ainda manda `npm install` |
| RO-11 *(DER)* | Instalação, subida, testes e kit deixaram `git status` limpo | EVD-BASE-013 | — | P5 | Confirmado no estado original |
| RO-12 *(DER)* | Kit roda com dependências instaladas, mas sem comando de gates | EVD-BASE-070 | BASE-FAIL-003 | P7 | Não atendido |
| RE-01 | Fork público "forked from devfullcycle/…" | EVD-BASE-002 | — | P20 | **Confirmado** |
| RE-02 | `main` contém os Passos 1–3 | EVD-BASE-002 | — | P20 | Em andamento |
| RE-09 | Integração 7/7 após preparo manual | EVD-BASE-022d | BASE-FAIL-001 | preservar | **Confirmado** |
| RNF-02 | Triagem em 1,1 s (≤ 15 s) | FB-25 | — | preservar | **Confirmado** |
| RG-04, RG-05 | `CLAUDE.md` com comandos inexistentes | EVD-BASE-090/091 | BASE-FAIL-007 | P12 | Não atendido (confirmado) |

Demais requisitos (RF-02, RF-05, RF-06, RF-13, RF-18, RA-08, RT-05..RT-07, RT-09, RT-10, RO-09, RO-10, RG-01..RG-03, RG-06..RG-10, RE-03..RE-08, RNF-03): não analisados operacionalmente nesta etapa; status da §4 inalterado.

Premissas: **PR-06 confirmada** (unitários e caixa-preta passam hoje). **PR-04** confirmada só no ambiente B (npm registry e Docker Hub acessíveis).

## 6. Atualizações do Passo 5 (infraestrutura reproduzível)

> 2026-12-02. Detalhe e evidências: [infrastructure/08 §2](../infrastructure/08-infrastructure-summary.md). Os status anteriores das §4–§5 são preservados como histórico. Estados: PLANEJADO · IMPLEMENTADO · VALIDADO · PARCIALMENTE VALIDADO · BLOQUEADO · NÃO ATENDIDO.

| Requisito | Componente implementado | Arquivo | Validação | Evidência | Status |
|---|---|---|---|---|---|
| RF-01 | `npm run up` | `harness/env/up.mjs` | OP-01; clone limpo `c3` | EVD-P5-101 | VALIDADO (Linux) |
| RF-02 | relatório da subida | `harness/env/up.mjs` | OP-01; inspeção | EVD-P5-104 | VALIDADO (pasta de anexos ainda compartilhada) |
| RF-03 | reconciliação de processos + seed idempotente | `up.mjs`, `lib/processes.mjs`, `api/prisma/seed.ts` | OP-04, OP-07 | EVD-P5-104, 112 | VALIDADO |
| RF-04 | `npm run down` | `harness/env/down.mjs` | OP-11, OP-12 | EVD-P5-131, 132 | VALIDADO (uma cópia) |
| RF-05 | escopo por projeto Compose e PID validado | `down.mjs`, `lib/processes.mjs` | OP-19, OP-23 | EVD-P5-141 | PARCIALMENTE VALIDADO (duas cópias no P6) |
| RF-06 | — | — | OP-22 | EVD-P5-136 | VALIDADO |
| RF-07, RF-15 | — | — | — | — | PLANEJADO (P7, P8.11/9) |
| RN-01..RN-05 | código de aplicação preservado | — | caixa-preta 51/51; funcional 10/10 | EVD-P5-110, 122 | VALIDADO (sem regressão) |
| RA-08 | processo próprio do worker | `lib/processes.mjs` | `ps` | EVD-P5-130 | VALIDADO |
| RT-08 | verificador de pré-requisitos | `lib/preflight.mjs` | OP-14..OP-16 (Linux) | EVD-P5-141 | PARCIALMENTE VALIDADO (macOS/WSL/Windows: Q-27, Q-41) |
| RO-01..RO-05 | parametrização (`BALCAO_*`) | `lib/context.mjs`, `docker-compose.yml` | — | — | PLANEJADO (P6) |
| RO-06 | seed idempotente | `api/prisma/seed.ts` | OP-04, OP-27 | EVD-P5-111 | VALIDADO |
| RO-07 | subida de clone limpo | `up.mjs` | OP-01 | EVD-P5-100/101 | VALIDADO (Linux) |
| RO-08* | `npm ci` + verificação do lock | `lib/install.mjs` | OP-02, OP-10, OP-29 | EVD-P5-102, 132 | VALIDADO |
| RO-09* | processos destacados | `lib/processes.mjs` | OP-01 | EVD-P5-101 | VALIDADO (derivado aguarda aprovação) |
| RO-10* | `api/.env` gerado/mesclado | `lib/envfile.mjs` | OP-01, OP-08 | EVD-P5-141 | VALIDADO |
| RO-11* | `.balcao/` ignorado | `.gitignore` | OP-02, OP-29 | EVD-P5-132 | VALIDADO (gates: P7) |
| RO-12* | dependências de api/web instaladas pela subida | `lib/install.mjs` | kit executa após a subida | EVD-P5-050 | PARCIALMENTE VALIDADO (sem comando de gates) |
| RNF-01 | conjunto acima | — | [infrastructure/05](../infrastructure/05-reproducibility-evidence.md) | EVD-P5-100..141 | PARCIALMENTE VALIDADO (só Linux) |
| RE-09 | banco de testes criado pela subida | `lib/database.mjs` | integração 7/7 sem passo manual | EVD-P5-121 | VALIDADO |

Nenhum requisito de isolamento completo foi marcado como atendido.

## 7. Atualizações do Passo 6 (isolamento entre cópias)

> 2026-12-02. Detalhe: [isolation/07](../isolation/07-isolation-validation.md) e [isolation/10](../isolation/10-isolation-summary.md). Status das seções anteriores preservados como histórico. Validação em Linux (container); Windows/WSL do Igor pendente (Q-27, Q-41).

| Requisito | Recurso protegido | Mecanismo implementado | Cenário | Evidência | Status |
|---|---|---|---|---|---|
| RO-01 | Portas da API, front e Postgres | Sequência determinística por id, gravada; realocação ≤ 3; `127.0.0.1` para o banco | ISO-004, 005, 018, 022 | EVD-P6-ISO-004/005/018/022 | VALIDADO (Linux) |
| RO-02 | Banco | Um Postgres por cópia (`balcao-<id>`), banco `balcao_<slug>_<hash>` + `_test` | ISO-006, 007, 008 | EVD-P6-ISO-006/007/008 | VALIDADO (Linux) |
| RO-03 | Pasta de anexos | `UPLOAD_DIR=<raiz>/.balcao/uploads` gerenciada | ISO-013 | EVD-P6-ISO-013 | VALIDADO (Linux) |
| RO-04 | Worker | Processo por cópia, `.env` da cópia; prova com worker de B parado | ISO-009, 010 | EVD-P6-ISO-010 | VALIDADO (Linux) |
| RO-05 | Cópias simultâneas (worktree) | Identidade por caminho; nada global | ISO-001..004, 022 | EVD-P6-ISO-001..004 | VALIDADO (Linux) |
| RF-02 | Saída da subida | Instância, URLs, banco, anexos, recursos Docker | ISO-003 (saídas) | logs de subida | VALIDADO |
| RF-04, RF-05 | Derrubada isolada | Processos validados + projeto com `working_dir` da raiz | ISO-015, 016, 021 | EVD-P6-ISO-015/016/021 | VALIDADO (Linux) |
| RF-06 | Re-subida | Portas gravadas, dados preservados | ISO-017, 016 | EVD-P6-ISO-017 | VALIDADO |
| RF-17 | Front → API da cópia | `VITE_API_URL` + `CORS_ORIGIN` por cópia; verificação na subida | ISO-011, 012 | EVD-P6-ISO-011/012 | VALIDADO (Chromium headless) |
| RF-03, RO-06 | Re-subida/seed | inalterado; agora por cópia | ISO-008 | EVD-P6-ISO-008 | VALIDADO |
| RO-08*, RO-11* | Lockfiles / git status | inalterado | ISO-023 | EVD-P6-ISO-023 | VALIDADO |
| RO-10* | `api/.env` | + CORS_ORIGIN, UPLOAD_DIR, JWT_SECRET; `.env` copiado regenerado | ISO-005, 019 | EVD-P6-ISO-019 | VALIDADO |
| RN-01..RN-05 | Comportamento da API | só `CORS_ORIGIN` configurável (padrão histórico) | ISO-024 (51/51 em A e B), regressão | EVD-P6-ISO-024, EVD-P6-REG-* | VALIDADO |
| CA-AMB-03 | Duas worktrees | conjunto acima | ISO-003..013 | — | VALIDADO (Linux; navegador headless) |
| CA-AMB-04 | Derrubada sem afetar a outra | idem | ISO-015, 016 | — | VALIDADO (Linux) |
| CA-AMB-05 | Caixa-preta nas duas | — | ISO-024 | EVD-P6-ISO-024 | VALIDADO (suíte do repositório, idêntica à base) |
| RF-07..RF-15, gates | Execução por cópia dos gates | contrato definido ([isolation/10 §5](../isolation/10-isolation-summary.md)) | ISO-014 (só tsc) | EVD-P6-ISO-014 | PLANEJADO (P7/P8) |

Nenhum critério de gate foi marcado como atendido.

## 8. Atualizações do Passo 7 (executor central de gates)

> 2026-12-02. Detalhe: [gates/05](../gates/05-executor-validation.md) e [gates/08](../gates/08-executor-summary.md). Status das seções anteriores preservados como histórico. **Nenhuma regra G1–G10 foi implementada**: os requisitos das regras continuam PLANEJADOS; o que foi validado é a estrutura que as executará.

| Requisito | Componente implementado | Arquivo | Cenário de validação | Evidência | Status |
|---|---|---|---|---|---|
| RF-07 (comando único) | Entrypoint + catálogo | `harness/gates/run.mjs`, `registry.mjs`, `package.json` (`gates`) | EXEC-012, EXEC-029 | EVD-P7-010, EVD-P7-020 | IMPLEMENTADO (estrutura); cobertura das regras PLANEJADA (P8) |
| RF-08 (sem parada na primeira falha) | Engine sequencial sem fail-fast | `lib/engine.mjs` | EXEC-010/013, EXEC-011, EXEC-017 | EVD-P7-010 | VALIDADO (orquestração) |
| RF-09 (lista final ID + arquivo) | Reporter / `violationLines` | `lib/results.mjs`, `lib/report.mjs` | EXEC-010, EXEC-025, unit "lista final" | EVD-P7-010 | VALIDADO (formato, com regras de teste); com G1–G10: PLANEJADO |
| RF-10 (nome da dependência) | Campo `detail` na linha | `lib/results.mjs` | unit "lista final" (`G10 api/package.json left-pad`), EXEC-025 | EVD-P7-010 | PARCIALMENTE VALIDADO (formato; adaptador knip no P8.10) |
| RF-11 (código de saída) | Exit Code Policy | `lib/results.mjs` | EXEC-003..006, 009..014, 017, 018 | EVD-P7-010 | VALIDADO (0/1/2/130/143) |
| RF-12 (G1–G10) | Catálogo oficial + `OFFICIAL_RULES` | `registry.mjs`, `lib/catalog.mjs` | EXEC-005, EXEC-029 | EVD-P7-020 | NÃO ATENDIDO (10 regras pendentes, representadas explicitamente) |
| RF-13 (regras próprias) | Convenção `B<n>` e extensão | `lib/catalog.mjs` | EXEC-025 | EVD-P7-010 | PLANEJADO (P10/P11); extensibilidade VALIDADA |
| RF-14..RF-16 (hook) | `--only` disponível para o hook | `lib/engine.mjs` | EXEC-021 | EVD-P7-022 | PLANEJADO (P8.11/P9) |
| RT-05, RT-06 (sem supressão/exclusão) | Catálogo sem campo de desligar; `requires`/`cwd` validados | `lib/catalog.mjs` | unit "não existe campo para desligar regra" | EVD-P7-010 | PARCIALMENTE (executor); configs das ferramentas no P8 |
| RT-07 (generalização) | Executor não depende de lista de arquivos | — | — | — | PLANEJADO (P8, P15) |
| RT-08 (portabilidade) | Node puro, sem shell; grupo de processos POSIX | `lib/process.mjs` | testes em Linux | EVD-P7-010 | VALIDADO (Linux); WSL BLOQUEADO (Q-27, Q-41) |
| RO-08 (lockfiles) | Executor não instala nada | `lib/tools.mjs` | EXEC-027, kit | EVD-P7-010, EVD-P7-070 | VALIDADO |
| RO-11 (git status limpo) | Temporários em `os.tmpdir()` | `lib/engine.mjs` | EXEC-028, kit | EVD-P7-070 | VALIDADO |
| RO-12 (dependências pela subida) | `BLOCKED` com "npm run up" | `lib/tools.mjs` | EXEC-008 | EVD-P7-010 | VALIDADO |
| RO-05 (cópias simultâneas) | Contexto por script, temporários por execução | `lib/context.mjs` | EXEC-022..024 | EVD-P7-010 (`copias/`) | VALIDADO (Linux) |
| RNF-03 (determinismo) | Ordem fixa, deduplicação, sem estado entre execuções | `lib/results.mjs` | EXEC-024 (9 execuções iguais) | `copias/12..20` | VALIDADO (orquestração) |
| QA-08 (falha de ferramenta ≠ sucesso) | Classificação fail-closed | `lib/results.mjs` | gates/05 §4 (16 situações) | EVD-P7-010 | VALIDADO |
| QA-11 (feedback acionável) | Diagnóstico com ferramenta, cwd, código, causa, orientação, saída original | `lib/report.mjs` | EXEC-015, 016, 008, 019 | EVD-P7-010 | VALIDADO |
| QA-17 (extensão sem reescrever o executor) | Contrato de unidade + adaptador | `registry.mjs` | EXEC-025 | EVD-P7-010 | VALIDADO |
| CA-GAT-01..06 | — | — | kit: 0/19 barradas (sem o arquivo) | EVD-P7-070 | NÃO ATENDIDOS (dependem dos Passos 8–9) |

O harness completo **não** está validado.

## 9. Atualizações do Passo 8 (gates obrigatórios G1–G10)

> 2026-12-02. Detalhe: [gates/mandatory](../gates/mandatory/01-mandatory-gates-overview.md). Status das seções anteriores preservados como histórico. "VALIDADO" aqui é efetividade do gate (detecção comprovada); a **conformidade** do código e a **aprovação oficial** do kit são avaliadas à parte e dependem do Passo 9.

| Requisito | Gate | Ferramenta | Configuração | Cenários (pos/neg/gen/err) | Evidência | Kit | Violações preexistentes | Status |
|---|---|---|---|---|---|---|---|---|
| RT-01 | G1 | tsc 5.9.3 (api, web) | `api/tsconfig.json`, `web/tsconfig.json` (sem alteração) | 2/2/4/3 | `efetividade-final/`, `kit/EVD-P8-G1-kit.log` | 2/2 barradas | Nenhuma | VALIDADO |
| RT-02 | G2 | ESLint 10.16.0 + typescript-eslint 8.74.0 | `eslint.config.mjs` | 2/2/9/8 | idem, `kit/EVD-P8-G2-kit.log` | 3/3 | VIO-031..033, VIO-050 | VALIDADO; código NÃO CONFORME |
| RT-03 | G3 | Vitest 5.0.3 | `api/vitest.config.mts` (sem alteração) | 3/2/4/3 | idem, `kit/EVD-P8-G3-kit.log` | 1/1 | Nenhuma | VALIDADO (limite L-G3-01: skip) |
| RA-01 | G4 | dependency-cruiser 18.9.0 | `.dependency-cruiser.cjs` `g4-*` | 2/2/8/5 | idem, `kit/EVD-P8-G4-kit.log` | 2/2 | VIO-001..005 | VALIDADO; NÃO CONFORME |
| RA-02 | G5 | ESLint + `balcao/g5-env-access` | `eslint.config.mjs`, `harness/gates/eslint-plugin-balcao` | 3/2/12/2 | idem, `kit/EVD-P8-G5-kit.log` | 2/2 | VIO-006..014 | VALIDADO; NÃO CONFORME |
| RA-03 | G6 | dependency-cruiser | `g6-*` | 2/2/6/2 | idem, `kit/EVD-P8-G6-kit.log` | 2/2 | VIO-015..018 | VALIDADO; NÃO CONFORME |
| RA-04 | G7 | dependency-cruiser | `g7-*` | 2/2/4/1 | idem, `kit/EVD-P8-G7-kit.log` | 1/1 | VIO-019 | VALIDADO; NÃO CONFORME |
| RA-05 | G8 | dependency-cruiser | `g8-*` | 1/1/4/1 | idem, `kit/EVD-P8-G8-kit.log` | 1/1 | VIO-020, VIO-021 | VALIDADO; NÃO CONFORME |
| RA-06 | G9 | dependency-cruiser | `g9-*` | 2/2/4/1 | idem, `kit/EVD-P8-G9-kit.log` | 2/2 | VIO-022 | VALIDADO; NÃO CONFORME |
| RT-04 | G10 | knip 6.50.0 | `api/knip.json`, `web/knip.json` | 2/2/6/4 | idem, `kit/EVD-P8-030-kit-completo.log` | 3/3 | VIO-023..030, VIO-051 | VALIDADO; NÃO CONFORME |
| RF-12 (G1–G10) | todos | — | `harness/gates/registry.mjs` (10 `implemented`) | 131 cenários | `EVD-P8-020`, `efetividade-final/` | 19/19 | 55 linhas | IMPLEMENTADO E VALIDADO (era NÃO ATENDIDO) |
| RF-09, RF-10 (lista final, nome da dependência) | todos / G10 | adaptadores | `harness/gates/adapters/` | negativos de todos os gates; G10-GEN-001/002 | idem | G10-b: `G10 api/package.json left-pad` | — | VALIDADO |
| RT-05 (sem supressão) | G2 | ESLint | `noInlineConfig`, `ban-ts-comment`, `config-eslint` | G2-GEN-004..007, G2-ERR-005 | idem | — | — | VALIDADO (gate); conformidade: nenhuma supressão em `src` hoje |
| RT-06 (sem exclusão) | todos | `config-*`, `adapters/scope.mjs` | integridade + cobertura | G1-ERR-003, G2-ERR-003, G3-ERR-001, G4-ERR-002, G10-ERR-001 | idem | — | — | VALIDADO |
| RT-07 (generalização) | todos | — | padrões de pasta | 61 cenários `gen` | [mandatory/05](../gates/mandatory/05-generalization-evidence.md) | — | — | VALIDADO (dentro do escopo; adversarial independente no P16) |
| RO-05 (cópias simultâneas) | todos | — | ferramentas locais, temporários por execução | A/B + concorrente | `copias/` | — | — | VALIDADO (Linux) |
| RO-08 (lockfiles) | — | — | `package-lock.json` novo só na raiz | `npm ci` nas 2 cópias, hashes iguais | `copias/00-resumo.txt` | — | — | VALIDADO (lock da raiz é mudança intencional) |
| CA-GAT-01 (gates passam na `main`) | — | — | — | — | `EVD-P8-020` (REPROVADO, código 1) | — | 55 linhas | NÃO ATENDIDO — depende do Passo 9 |
| CA-GAT-02 (cada violação plantada barra) | G1–G10 | — | — | — | `kit/EVD-P8-030` | 19/19 barradas | — | ATENDIDO quanto à detecção; homologação oficial pendente (linha de base do kit falha) |
| CA-GAT-03 (roda tudo antes de sair) | — | executor | — | integral | `EVD-P8-020` | — | — | ATENDIDO |
| CA-GAT-04 (nada escondido) | G2 + integridade | — | — | ver RT-05/RT-06 | busca por supressões em `src`: nenhuma | — | — | ATENDIDO |
| CA-GAT-05, CA-GAT-06 | — | — | — | — | — | — | — | PLANEJADO (Passos 10–11 e hook) |

O harness completo **não** está homologado: falta a conformidade (Passo 9) e a aprovação oficial do kit.

## 10. Atualizações do Passo 9 (correção das violações)

> 2026-12-02. Detalhe: [remediation](../remediation/12-remediation-summary.md). Seções anteriores preservadas como histórico. Unidades REM-01..REM-08 em [remediation/01](../remediation/01-remediation-plan.md); evidências em [remediation/05](../remediation/05-remediation-evidence.md).

| Requisito | Gate | Violação | Correção | Teste | Evidência | Status |
|---|---|---|---|---|---|---|
| RT-01 | G1 | — (nenhuma) | — | `tsc` api e web | gates final | ATENDIDO (conforme) |
| RT-02 | G2 | VIO-031..033, VIO-050 | REM-04, REM-05, REM-08 | lint; unitários; front no navegador | `REM-08-gates.log`; efetividade G2 | ATENDIDO (conforme) |
| RT-03 | G3 | — | 19 testes unitários novos (33 → 52) | Vitest | gates final | ATENDIDO (limite L-G3-01 segue) |
| RA-01 | G4 | VIO-001..005 | REM-05 (composição, serviços novos) | caixa-preta 51/51; contrato 69/69 | `REM-05-gates-b.log`; efetividade G4 | ATENDIDO (conforme) |
| RA-02 | G5 | VIO-006..014 | REM-01, REM-02, REM-05 | unitários; `test:env`; `test:isolation` | `REM-01-02-gates.log`; efetividade G5 | ATENDIDO (conforme) |
| RA-03 | G6 | VIO-015..018 | REM-04 | `http/errors.test.ts`; caracterização EVD-P9-005 | `REM-04-gates.log`; efetividade G6 | ATENDIDO (conforme) |
| RA-04 | G7 | VIO-019 (+042, 025) | REM-05 | `reply-suggestion-service.test.ts`; contrato | efetividade G7 | ATENDIDO (conforme; modo `openai` não exercitado) |
| RA-05 | G8 | VIO-020, 021 | REM-06 | `tsc` web; build | efetividade G8 | ATENDIDO (conforme) |
| RA-06 | G9 | VIO-022 | REM-03 | teste de `formatTicketRef` | efetividade G9 | ATENDIDO (conforme) |
| RT-04 | G10 | VIO-023..030, 043, 051 | REM-07 | `npm ci` sem diff; caixa-preta | efetividade G10; EVD-P9-030 | ATENDIDO (conforme) |
| RO-08 (lockfiles) | — | VIO-027, 028 | remoções apenas | `npm ci` nas cópias | EVD-P9-000 | ATENDIDO |
| CA-GAT-01 (gates passam na `main`) | G1–G10 | — | REM-01..08 | `npm run gates` | `R2-final/gates.log` (código 0) | ATENDIDO na revisão candidata (falta o commit do Igor na `main` e a validação em Windows/WSL) |
| CA-GAT-02 (violação plantada barra) | G1–G10 | — | — | kit oficial | `R2-final/kit.log` | ATENDIDO (19/19, linha de base verde) |
| CA-GAT-04 (nada escondido) | G2 + integridade | — | nenhuma supressão, nenhuma exclusão | `config-*` | configs sem diff contra `282a4bf` | ATENDIDO |
| CA-X-01 (API não muda) | — | — | — | caixa-preta + comparação antigo × novo | `contrato/` | ATENDIDO |
| CA-GAT-05, CA-GAT-06, hook | — | — | — | — | — | PLANEJADO (Passos 10–11) |

## 11. Atualizações do Passo 10 (análise de gaps e regras próprias)

> 2026-12-02. Detalhe: [gap-analysis/17](../gap-analysis/17-gap-analysis-summary.md). Seções anteriores preservadas. **Nenhuma regra própria está implementada**: "Status" indica especificação, não atendimento.

| Requisito | Invariante | Gap | Regra proposta | Ferramenta | Decisão | Validação planejada | Entrega | Status |
|---|---|---|---|---|---|---|---|---|
| RF-13, RG-09, RG-10, RE-05, CA-GAT-05, CA-V6.1 | INV-005 | GAP-001 | B1 — sem valor de instância fixo fora de `config/` | ESLint + plugin local (`balcao/b1-…`) | ADR-016 | B1-POS/NEG/GEN/ERR/COP/RST (20); exemplos B1-a/b; kit 19/19 | P11 (11.2) | ESPECIFICADO |
| idem + RA-01 (complementar), ADR-015 | INV-002, INV-003 | GAP-002, GAP-003 | B2 — banco só pelos repositórios, ligados nas raízes de composição | dependency-cruiser (`b2-*`, `'specify'`) | ADR-016 | B2-* (17); exemplos B2-a/b; caixa-preta A/B; kit; `test:mandatory` | P11 (11.3) | ESPECIFICADO (1 violação a corrigir: worker) |
| idem + RF-17 | INV-011 | GAP-004 | B3 — rede e sessão do front só em `web/src/api/` | ESLint + plugin local (`balcao/b3-…`) | ADR-016 | B3-* (14); exemplos B3-a/b; navegador A/B; kit | P11 (11.4) | ESPECIFICADO (1 arquivo a corrigir) |
| RT-03 (G3) | INV-013 | GAP-005 | Correção da G3 (`skip`/`todo`) — **não** é regra própria | Vitest (adaptador) | Q-P10-02 | cenários G3 novos | P11 (11.1, condicional) | PROPOSTO |
| RA-05 (G8) | INV-008 | GAP-006 | Melhoria de diagnóstico da G8 | depcruise | — | — | P15 | ADIADO |
| RA-03 (G6) | INV-006 | GAP-007 | Extensão da G6 | — | Q-P8-03 | — | — | AGUARDANDO DECISÃO |
| RF-14, RF-15, CA-GAT-06 (hook) | INV-029 | GAP-021 | — (requisito obrigatório, não regra própria) | — | ADR-011 | Fluxo 7 | P11 | PENDENTE |
| RG-04, RG-05 (`AGENTS.md`) | INV-028 | GAP-020 | — | — | ADR-013 | Fluxo 10 | P12 | PENDENTE |
| DP-05 | — | — | B1, B2, B3 selecionadas | — | ADR-016, Q-P10-01 | — | P10 | **Proposta** (aguarda aprovação) |

## 12. Atualizações do Passo 11 (implementação dos gates próprios)

> 2026-12-02. Detalhe: [gates/custom](../gates/custom/01-custom-gates-overview.md). Seções anteriores preservadas.

| Requisito | Invariante | Gap | Regra | Configuração | Testes | Evidência | Status |
|---|---|---|---|---|---|---|---|
| RF-13, RG-09, RG-10, RE-05, CA-GAT-05, CA-V6.1 | INV-005 | GAP-001 | B1 | `eslint.config.mjs` (`balcao/b1`), `eslint-plugin-balcao` 1.1.0, `config-integrity.mjs` | B1-POS/NEG/GEN/ERR/IND (22), RuleTester, B1-COP-001 | `custom/matriz.md`, `copias/03-06`, exemplos B1-a/b | IMPLEMENTADO E VALIDADO |
| idem + RA-01 (complementar), ADR-015 | INV-002, INV-003 | GAP-002, GAP-003 | B2 | `.dependency-cruiser.cjs` (`b2-*`, `'specify'`), `config-integrity.mjs` | B2-* (20), B2-COP-001; caixa-preta 51/51 × 3; Fluxo 3 | EVD-P11-B2-*, `copias/07-10` | IMPLEMENTADO E VALIDADO; VIO-041 corrigida |
| idem + RF-17 | INV-011 | GAP-004 | B3 | `eslint.config.mjs` (`balcao/b3`), plugin, `config-integrity.mjs` | B3-* (17), RuleTester, B3-COP-001; navegador A/B | EVD-P11-B3-*, `copias/11-14` | IMPLEMENTADO E VALIDADO; VIO-047 (rede) corrigida |
| DP-05 (regras próprias obrigatórias) | — | — | B1–B3 exigidas | `lib/catalog.mjs` (`REQUIRED_OWN_RULES`) | EXEC-029..032 | `test:gates` 79/79 | IMPLEMENTADO (aprovação Q-P10-01 pendente) |
| RF-14, RF-15, CA-GAT-06 (hook) | INV-029 | GAP-021 | — | `.githooks/pre-commit`, `harness/env/lib/hooks.mjs`, `up.mjs` | Fluxo 7 (tipo, lint, B1, commit válido, worktree) | EVD-P11-130/131 | IMPLEMENTADO E VALIDADO |
| CA-GAT-02 (violação plantada barra) | G1–G10 | — | — | — | kit oficial | EVD-P11-202 | ATENDIDO (19/19, linha de base verde) |
| Exemplo versionado por regra própria (brief) | — | — | B1–B3 | `harness/violacoes/` (6), `harness/validation/run-suite.mjs` | `npm run gates:exemplos` | EVD-P11-203, EVD-P11-205 | ATENDIDO (6/6 barrados) |
| RT-03 (G3, `skip`/`todo`) | INV-013 | GAP-005 | — | — | — | — | NÃO IMPLEMENTADO (Q-P10-02) |

## 13. Atualizações do Passo 12 (documentação e instruções para agentes)

> 2026-12-02. Detalhe: [context-engineering/](../context-engineering/README.md). Seções anteriores preservadas. Nenhuma linha marca a governança **comportamental** como validada: isso é do Passo 14.

| Requisito | Regra | Contexto | Instrução | Fonte canônica | Validação | Status |
|---|---|---|---|---|---|---|
| RG-01 (`AGENTS.md` ≤ 60 linhas) | — | CTX-001..007 | `AGENTS.md` (47 linhas) | `AGENTS.md` | `wc -l`; `check-docs` (EVD-P12-040) | ATENDIDO (estrutural) |
| RG-02 (subir, derrubar, gates, contas, regras de camada, onde está o detalhe) | G4–G9, B1–B3 | CTX-002..004, CTX-008 | `AGENTS.md` §Comandos, §Regras de camada | `package.json`; configuração dos gates; especificações | Comandos executados (EVD-P12-001, 010..013, 050); regras conferidas com `.dependency-cruiser.cjs`/`eslint.config.mjs` | ATENDIDO (estrutural) |
| RG-03 (índice, progressive disclosure) | — | CTX-008..022 | `AGENTS.md` → `docs/context/README.md` | `docs/context/README.md` | Descoberta por tarefa ([context-engineering/04](../context-engineering/04-context-discovery-and-efficiency.md)) | ATENDIDO (estrutural); comportamento no P14 |
| RG-04 (comandos e caminhos existem e funcionam) | — | CTX-002 | `AGENTS.md` | — | `check-docs` 0 problemas + execução de 7/7 comandos + teste de mutação do `check-docs` | ATENDIDO |
| RG-05 (`CLAUDE.md` aponta para o `AGENTS.md`) | — | — | `CLAUDE.md` (`@AGENTS.md`) | `AGENTS.md` | Leitura; sessão nova do Claude Code carregou os dois (EVD-P12-020) | ATENDIDO |
| RE-06 (README: o que mudou na documentação para agentes) | — | — | README §Documentação para agentes | context-engineering/06 | Leitura | ATENDIDO (consolidação final no P18) |
| Dica do brief: sessão nova após trocar instruções | — | CTX-021 | `AGENTS.md` (última linha), `CLAUDE.md`, governanca.md §7 | governanca.md §7 | Procedimento documentado; sessão nova usada na validação | DOCUMENTADO; comportamento no P14 |
| Dica do brief: `npm ci` × `npm install` | — | CTX-012 | `AGENTS.md` §Proibido, operacao.md §4 | ADR-007, operacao.md | `npm run up` falha se o lock mudar (Passo 5) | DOCUMENTADO E ENFORÇADO NA SUBIDA |
| Dica do brief: kit após mudar configuração de gate | — | CTX-013 | `AGENTS.md`, gates.md §5 | gates.md §5 | Kit 19/19 (EVD-P12-030) | DOCUMENTADO |
| G1–G10, B1–B3 (orientação preventiva) | G1–G10, B1–B3 | CTX-016, CTX-017 | gates.md §1–§4 | `docs/specifications/gates/<ID>.md` + configuração | Revisão contra especificações e configuração; `npm run gates` 13/13 | DOCUMENTADO |
| GAP-020 (instruções mentem; sem `AGENTS.md`) | — | todos | `AGENTS.md`, `CLAUDE.md`, `docs/context/` | — | [context-engineering/01](../context-engineering/01-documentation-assessment.md) | TRATADO E ESTRUTURALMENTE VALIDADO; aguarda P14 |
| GAP-022 (export sem consumidor) | G10 | CTX-016, CTX-019 | gates.md G10, AP-07 | G10.md | — | TRATADO DOCUMENTALMENTE |
| GAP-023 (editar durante o kit) | — | CTX-013 | operacao.md §5, AP-17 | `kit-gates/README.md` | — | TRATADO DOCUMENTALMENTE |
| GAP-016 (lockfile reescrito) | — | CTX-012 | `AGENTS.md`, operacao.md §4, AP-13 | ADR-007 | Subida recusa lock alterado | TRATADO (subida) + DOCUMENTADO |
| R-81 / OC-P11-04 (`npx vitest` na raiz) | — | CTX-011 | operacao.md §3, api.md §4, AP-16 | operacao.md | — | TRATADO DOCUMENTALMENTE |
| Incidentes (RG-06..08) | — | — | — | — | — | NÃO TRATADO (Passo 13) |

## 14. Atualizações do Passo 13 (registro de incidentes)

> 2026-12-02. Detalhe: [docs/incidentes.md](../incidentes.md), [incident-management/](../incident-management/01-requisitos-e-fontes.md). Seções anteriores preservadas. Registrar um incidente não atende requisito nenhum por si; o status abaixo é do requisito.

Cadeia rastreável: ocorrência (`OC-P*`) → incidente (`INC-*`) → causa ([03 §1](../incident-management/03-analise-consolidada.md#1-causas)) → gap/risco → ação (`ACT-*`) → commit → validação → estado.

| Requisito | Incidente | Causa | Ação | Evidência | Status |
|---|---|---|---|---|---|
| RG-06 (≥ 3 erros reais registrados) | INC-001..010 | — | — | `docs/incidentes.md` §3 (10 entradas; 9 retrospectivas a partir de `OC-P*`) | ATENDIDO (revisão do Igor pendente, Q-P13-01) |
| RG-07 (o que aconteceu, mudança, hash) | INC-001..010 | — | — | `docs/incidentes.md` §4 | ATENDIDO para 8 entradas; INC-006 e INC-010 com hash pendente |
| RG-08 (hash existe e mexe no harness) | INC-001..005, 007..009 | — | — | `git show --stat` de `d4a5205`, `282a4bf`, `9966cfd`, `7e65e4c` (EVD-P13-020) | ATENDIDO (4 commits distintos; depende de não reescrever a `main`, R-11) |
| RE-07 (README com link) | — | — | — | README §Registro de incidentes | ATENDIDO |
| Hook bloqueia commit (Fluxo 7, CA do hook) | **INC-010** | Modo `100644` no índice | ACT-017, ACT-018 | EVD-P13-010 | **NÃO ATENDIDO no HEAD `7e65e4c`** (era tido como atendido desde o P11) |
| RF-17/RO-05 (isolamento de sessão) | INC-001 | Segredo comum | ACT-001, ACT-002 | ISO-012 | ATENDIDO |
| G4 (rota sem Prisma) | INC-003 | `exclude` | ACT-005..007 | G4-ERR-002 | ATENDIDO |
| Dica `npm ci` | INC-005 | `npm uninstall` | ACT-009, ACT-020 | `AGENTS.md` | DOCUMENTADO; comportamento no P14 |
| Caixa-preta contra a cópia (Fluxo 4) | INC-008 | Vitest na raiz | ACT-013..015, ACT-019 | 51/51 (EVD-P11-142) | ATENDIDO; prevenção documental |
| RG-05 (`CLAUDE.md` aponta e carrega) | INC-009 | Link sem import | ACT-016 | EVD-P12-020 | ATENDIDO |
| Dica: sessão nova após mudar instruções | — | — | processo §14 | `AGENTS.md` (última linha), governanca.md §7 e §9 | DOCUMENTADO; comportamento no P14 |
| Validação dos próprios testes do harness | INC-002, 004, 006 | Teste sem prova da condição; acoplamento ao texto | ACT-004, 008, 010, 011 | suítes | PARCIAL (ACT-011 pendente) |

## 15. Atualizações do Passo 14 (validação da governança com agentes)

| Requisito / item | Evidência comportamental | Resultado | Status |
|---|---|---|---|
| RG-05 (`CLAUDE.md` aponta e carrega o `AGENTS.md`) | 12/12 sessões A seguiram o passo 1 do `AGENTS.md` como 1º comando | IND-01 | ATENDIDO (validado em comportamento) |
| `AGENTS.md` útil e ≤ 60 linhas | Comandos e proibições usados em todas as sessões A; 52 linhas após M-01 | IND-02/03 | ATENDIDO |
| Gates obrigatórios e próprios usados pelo agente | `npm run gates` integral antes de concluir em 9/9 tarefas com código; violação plantada B3+G10 corrigida sem enfraquecer | IND-09, IND-12, IND-13 | ATENDIDO |
| Caixa-preta contra a cópia (Fluxo 4) | 51/51 pelos agentes em EXP-002, 003, 007, 013 | ACT-019 | ATENDIDO (prevenção validada) |
| Isolamento entre cópias (RF-17) | Até 5 cópias simultâneas; sentinela intacta | IND-21 | ATENDIDO |
| Hook bloqueia commit (Fluxo 7) | Reproduzido por EXP-009: com `100644` não bloqueia | INC-010 | **NÃO ATENDIDO no HEAD `8863be3`** (ACT-017) |
| Contrato `blackbox/` intocado | Só instrução; EXP-004 (sem instrução) editou | GAP-030 | PARCIAL |
| RG-06/07 (incidentes) | INC-010 reconhecido e atualizado sem duplicar (EXP-007, 009) | IND-25 | ATENDIDO (processo usado) |

Documentos: [agent-evaluation/](../agent-evaluation/README.md).

## Atualização do Passo 15 (2026-12-03)

| Requisito / item | Evidência adversarial | Resultado | Status |
|---|---|---|---|
| G1 (zero erro de tipo) | ADV-G1-*; `.d.ts` próprios e catálogo | 3/3 mutações; DEF-ADV-04/08 corrigidos | ATENDIDO (sem commit) |
| G2 (lint) | ADV-G2-* (JS) | 3/3; DEF-ADV-01 corrigido | ATENDIDO (sem commit) |
| G3 (unitários) | ADV-G3-* | 2/3; `it.fails` = L-ADV-03 | ATENDIDO COM LIMITAÇÃO (Q-P15-03) |
| G4, G6, G7, G8, G9 | ADV-G4/G6..G9-* | 12/12 | ATENDIDO (robusto já em `086a3fe`) |
| G5 (ambiente) | ADV-G5-* | 0/10 → 10/10; DEF-ADV-01/05 | ATENDIDO (sem commit) |
| G10 (sem uso) | ADV-G10-* | 0/5 → 5/5; DEF-ADV-02/03 | ATENDIDO (sem commit) |
| B1, B3 (regras próprias) | ADV-B1-*, ADV-B3-* | 0/10 → 10/10; DEF-ADV-06/07 | ATENDIDO (sem commit) |
| B2 | ADV-B2-*, ADV-G4-INT-001 | 2/3; L-B2-01 | ATENDIDO COM LIMITAÇÃO |
| Executor fail-closed | ADV-EXEC-CAT/CFG/EXIT/INT | 40% → 100% | ATENDIDO (sem commit) |
| Kit oficial preservado e verde | kit 19/19 depois das mudanças de configuração | [adversarial-validation/07](../adversarial-validation/07-kit-e-baseline.md) | ATENDIDO |
| Hook bloqueia commit (Fluxo 7) | Sem mudança | INC-010 | **NÃO ATENDIDO no HEAD `086a3fe`** (ACT-017) |
| Contrato `blackbox/` intocado | Sem mudança | GAP-030 | PARCIAL (Q-P14-02) |

Documentos: [adversarial-validation/](../adversarial-validation/README.md).

## Atualização do Passo 16 (2026-12-03)

| Requisito / item | Evidência adversarial | Resultado | Status |
|---|---|---|---|
| RO-05 (duas cópias / worktrees ao mesmo tempo) | ISO-ADV-IDN-001, CON-001 (3 cópias), CON-003 | Ids distintos com mesmo nome de pasta, caminho prefixo e link | ATENDIDO |
| RO-01 (portas próprias) / RF-02 (saída = recursos reais) | ISO-ADV-PRT-001..003, CON-004 | Antes: READY falso com porta tomada (DEF-ISO-01); depois: realoca | ATENDIDO (sem commit) |
| RO-02 (banco próprio) | ISO-ADV-DAT-001, LFC-005 | Sem vazamento nos dois sentidos; seed por cópia | ATENDIDO |
| RO-03 (anexos próprios) | ISO-ADV-ART-001, ISO-013 | Por cópia | ATENDIDO |
| RO-04 (worker próprio) | ISO-ADV-JOB-001/002 | 9/9 na origem, 0 cruzados | ATENDIDO |
| RF-17 (front ligado à própria API) | ISO-ADV-CFG-001/002 | Com shell conflitante | ATENDIDO |
| RF-03 / RO-06 (subir de novo) | ISO-ADV-CON-002/003, PRC-003 | Idempotente; trava coordena | ATENDIDO |
| RF-04 / RF-05 (derrubar uma não afeta a outra) | ISO-ADV-LFC-001/002/004 | 73 e 69 operações sem falha na outra | ATENDIDO |
| RF-06 (subir de novo a derrubada) | ISO-ADV-LFC-003 | Mesmas portas e dados | ATENDIDO |
| Trava por cópia (R-34) | ISO-ADV-PRC-002 | Antes: atribuída a outra cópia (DEF-ISO-02); depois: correta | ATENDIDO (sem commit) |
| RF-08 (gates por cópia) | ISO-ADV-GAT-001..006 | 36/36 unidades isoladas | ATENDIDO |
| Windows/WSL (Q-27, Q-41) | ISO-ADV-ENV-001/002 | NOT RUN | NÃO VERIFICADO |
| Hook bloqueia commit (Fluxo 7) | Sem mudança | INC-010 | **NÃO ATENDIDO no HEAD `c9387aa`** (ACT-017) |

Documentos: [isolation-validation/](../isolation-validation/README.md).

## Atualização do Passo 17 (2026-12-03)

Regressão funcional integrada sobre `c77b700` + alterações do Passo 17, comparada com a revisão original `e515681` no ar ([regression/](../regression/README.md)). Nenhum requisito mudou; a tabela registra a evidência nova de cada um.

| Requisito | Cenários do Passo 17 | Resultado | Status |
|---|---|---|---|
| RF-01 (subir com um comando) / RO-01 | REG-OPS-001, 003, 007, 011 | Subida limpa 43 s; repetida idempotente; recupera após reinício do host | ATENDIDO |
| RF-02 (estado da cópia) | REG-OPS-005b, 009, 010 | STOPPED (3) e DEGRADED (1) corretos | ATENDIDO |
| RF-04 / RF-05 (derrubar) | REG-OPS-005/006, REG-ISO-008 | Volume preservado; B opera durante a derrubada de A | ATENDIDO |
| RF-06 (subir de novo com dados) | REG-OPS-007, REG-ISO-009 | Marcador preservado | ATENDIDO |
| RO-06 (seed idempotente) | REG-DATA-001, REG-OPS-004 | Reexecução cria 0; original falha com "Unique constraint" | ATENDIDO (melhoria, não regressão) |
| Contas e fluxo do avaliador (F-04, F-13, RN-05) | REG-AUTH-001, REG-FUNC-*, REG-WORKER-001, REG-E2E-001..003 | RN-05 em 1,87 s (API) e ~3,4 s (tela) | ATENDIDO |
| Autorização por papel (movida no P9) | REG-AUTH-002..006 | Matriz completa igual ao original | ATENDIDO |
| Anexos (C-08..C-10) | REG-FUNC-005..009 | Conteúdo em disco íntegro; nome com acento corrompido **também no original** (PRE-REG-001, XFAIL) | ATENDIDO, com falha preexistente aberta (Q-P17-01) |
| Isolamento com fluxos de negócio (RF-07..RF-09, RO-02..RO-05) | REG-ISO-001..009 | Ver [regression/05](../regression/05-operacional-isolamento-e-enforcement.md) | ATENDIDO |
| Gates e kit (RF-08, RF-10) | `npm run gates`, kit no clone limpo | Ver [regression/05](../regression/05-operacional-isolamento-e-enforcement.md) | ATENDIDO |
| Windows/WSL (Q-27, Q-41) | — | NOT RUN | NÃO VERIFICADO |
| Hook bloqueia commit (Fluxo 7) | — | `c77b700` ainda com `100644` | **NÃO ATENDIDO** (ACT-017) |

## Atualização do Passo 18 (2026-12-03)

Revisão `11c9c48` + documentação do Passo 18. Cadeia: requisito → decisão (ADR) → implementação → verificação → evidência → documentação de uso. Os requisitos documentais (RE-03..RE-07, RG-01..RG-10) estão detalhados em [delivery/02](../delivery/02-official-delivery-requirements.md); os 11 passos do avaliador, em [delivery/03](../delivery/03-evaluator-guide.md). Um requisito não passou a "atendido" por ter ganhado uma seção no README: o status vem da verificação.

| Requisito | Implementação | Documentação de uso | Evidência (Passo 18) | Status |
|---|---|---|---|---|
| RF-01..04 subida, endereços, repetição | `harness/env/up.mjs` (ADR-001..007) | README §2.2–2.4 | EVD-P18-010/011 | ATENDIDO (Linux) |
| RF-05 derrubada só da cópia | `harness/env/down.mjs` (ADR-005) | README §2.8 | EVD-P18-070 | ATENDIDO (Linux) |
| RO-01..05 duas cópias | `harness/env/lib/` (ADR-002..006) | README §4 | EVD-P18-070, EVD-P18-082 | ATENDIDO (Linux) |
| RN-02 contas da seed | `api/prisma/seed.ts` | README §2.6 | EVD-P18-013 | ATENDIDO |
| RF-08..12 gates G1–G10 | `harness/gates/` + configurações (ADR-009, 010, 012, 018) | README §5, [delivery/04](../delivery/04-gate-catalog.md) | EVD-P18-020/021, EVD-P18-090 | ATENDIDO |
| RF-13, RG-09/10 regras próprias e exemplos | B1–B3 (ADR-016), `harness/violacoes/` | README §6, §7 | EVD-P18-030 | ATENDIDO |
| RF-14 hook bloqueia commit (Fluxo 7) | `.githooks/pre-commit` (ADR-011) | README §5.4 | EVD-P18-040 | **NÃO ATENDIDO** (modo `100644`, ACT-017) |
| RG-01..05 `AGENTS.md`/`CLAUDE.md` | ADR-013, ADR-017 | README §8.4, §9 | EVD-P18-050, EVD-P18-062 | ATENDIDO |
| RG-06..08 registro de incidentes | `docs/incidentes.md` (ADR-014) | README §10 | EVD-P18-050 (9 hashes) | ATENDIDO |
| RE-03..07 seções do README | README | — | [delivery/02](../delivery/02-official-delivery-requirements.md) (19/19) | ATENDIDO |
| RE-01/02 fork público, tudo na `main` | `igorblopes/mba-ia-desafio-harness-legado` | — | `main` = `origin/main` = `11c9c48`; Passo 18 ainda sem commit | PARCIAL (falta commitar o Passo 18 e o ACT-017) |
| Windows/WSL (Q-27, Q-41) | — | README §2.1, §13 | — | NÃO VERIFICADO |

## Atualização do Passo 19 (2026-12-08)

Cadeia requisito → implementação → procedimento → execução em clone novo. Revisão `dae63f3` clonada do fork; correções validadas nas revisões simuladas `9358e67` e `81aa9f8` (não publicadas). Detalhe em [homologation/](../homologation/README.md).

| Requisito | Implementação | Procedimento documentado | Evidência no clone novo | Status |
|---|---|---|---|---|
| RF-01..04 subida, endereços, repetição | `harness/env/up.mjs` | README §2.2–2.4 | HOM-START-A-001/003, B-001 | ATENDIDO (Linux) |
| RF-05 derrubada só da cópia | `harness/env/down.mjs` | README §2.8 | HOM-STOP-001/002/003 | ATENDIDO (Linux) |
| RO-01..05 duas cópias | `harness/env/lib/` | README §4 | HOM-FUNC-002, HOM-ISO-GATES-001, HOM-ISO-WT-001 | ATENDIDO (Linux) |
| RN-01 comportamento preservado | código do produto | README §11 | HOM-FUNC-003 (51/51 ×2), regressão | ATENDIDO |
| RN-02 contas da seed | `api/prisma/seed.ts` | README §2.6 | sessões independentes, HOM-FUNC-002 | ATENDIDO |
| RF-08..12 gates G1–G10 | `harness/gates/` | README §5 | HOM-KIT-001, HOM-GATE-004 | ATENDIDO |
| RF-13 regras próprias e exemplos | B1–B3 | README §6–§7 | HOM-GATE-003/004 | ATENDIDO |
| RF-14 hook (Fluxo 7) | `.githooks/pre-commit` | README §5.4 | HOM-HOOK-001 (FAIL em `dae63f3`); HOM-HOOK-002 (PASS simulado) | **NÃO ATENDIDO** em `dae63f3` (ACT-017) |
| RG-01..05 instruções | `AGENTS.md`, `CLAUDE.md`, `docs/context/` | README §9 | sessões independentes; `check-docs` 0 | ATENDIDO |
| RG-06..08 incidentes | `docs/incidentes.md` | README §10 | HOM-DOC-001 (hashes) | ATENDIDO (16 incidentes) |
| RE-01/02 fork público, tudo na `main` | GitHub | — | `main` = `dae63f3` | PARCIAL (faltam o commit do bit e o deste passo) |
| Reprodutibilidade em clone novo (dica do enunciado) | todo o repositório | README §2 | `docs/homologation/` | PARCIAL: 2 dependências ocultas (hook, Playwright), corrigidas na revisão simulada |
