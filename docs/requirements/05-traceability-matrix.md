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
