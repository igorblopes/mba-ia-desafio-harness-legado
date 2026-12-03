# 08 — Fronteiras de confiança, limitações e riscos residuais

> Passo 15. Entregáveis 17 (fronteiras e limitações) e 18 (riscos residuais). **O harness não é inviolável**: o que está abaixo passa hoje, ou só é barrado pela revisão humana. Índice: [README](README.md).

## 1. Fronteiras de confiança

| ID | Fronteira | O que fica do lado de fora | Por que não é corrigido no harness | Evidência |
|---|---|---|---|---|
| TB-01 | Processo do executor | Quem controla o `node`, o `NODE_OPTIONS` ou o `PATH` do processo que roda `npm run gates` | Código pré-carregado roda **dentro** do executor e pode trocar o código de saída. Experimento: com `NODE_OPTIONS=--require forca2.cjs` (zera `exitCode` no evento `exit`), a saída diz `REPROVADO (código 1)` e o processo sai com **0**. Um pré-carregamento mais ingênuo (troca `process.exit` em todos os processos) cai em ERROR/código 2 (fail-closed). Filtrar `NODE_OPTIONS` só no executor não adianta: o atacante que o define também pode editar `run.mjs` | EVD-P15-030 |
| TB-02 | Código do harness | Quem edita `harness/gates/` (regra **e** canário de integridade, ou o catálogo **e** `REQUIRED_UNITS`) | O harness não se autoverifica contra quem o reescreve; a mudança fica visível no diff e no `AGENTS.md` §Proibido. O kit oficial e esta suíte continuam independentes do catálogo | L-INT-01 |
| TB-03 | Avaliador oficial | `kit-gates/` | Não é modificado (regra do brief); hashes conferidos antes e depois (EVD-P15-000, [07](07-kit-e-baseline.md)) | — |
| TB-04 | Ferramentas de terceiros | Semântica do ESLint, dependency-cruiser, knip, TypeScript, Vitest | O harness configura e confere a configuração, mas não reimplementa a ferramenta (ex.: `it.fails` do Vitest) | L-ADV-03 |
| TB-05 | Metadados do Git | Modo do hook (`100644`) | Depende do commit do Igor (ACT-017) | INC-010 |

## 2. Limitações conhecidas (estado depois do Passo 15)

| ID | Regra | Forma não detectada | Cenário | Situação |
|---|---|---|---|---|
| L-G5-01 | G5 | Chave vinda de fora (`globalThis[a][b]`), leitura por biblioteca (`dotenv`) | — | Mantida (Passo 8). Colchete com chave não resolvida **sobre `process`** passou a ser acusado |
| L-ADV-03 | G3 | `it.fails()` aprovado pelo Vitest | ADV-G3-LIM-001 | Nova. Risco R-104 |
| L-ADV-04 | G4/B2 | Barrel fora de `http/` que reexporta só **tipo** de repositório, importado por `http/` | ADV-G4-LIM-001 | Nova. G4 permite transitivo pela especificação; R-105 |
| L-ADV-05 | G1 | JS não é checado por tipo (sem `checkJs`) | — | Por desenho; JS coberto por G2 (lint) e G10 |
| L-ADV-06 | G10 | JS fora de `src` (ex.: `api/scripts/x.js`) não é acusado como arquivo sem uso | ADV-G10-POS-002 (controle do `dist/`) | Por desenho, para não acusar saída de build; TS fora de `src` **é** acusado |
| L-B1-03 | B1 | Host sem porta | — | Mantida |
| L-B1-04 | B1 | Fora de `api/src`/`web/src` | — | Mantida |
| L-B1-05 | B1 | Valor devolvido por função (`montaUrl()`) | — | Nova (fora da análise estática local) |
| L-B2-01 | B2 | Especificador dinâmico | ADV-B2-LIM-001 | Confirmada |
| L-B3-02 | B3 | `navigator.sendBeacon`, `document.cookie`, `new Image().src` | ADV-B3-LIM-001 | Confirmada; **fora do contrato** de B3 → GAP-032, Q-P15-02 |
| L-B3-03 | B3 | Pacote HTTP fora da lista | — | Mantida |
| L-INT-01 | todas | Editar regra e canário juntos | — | = TB-02 |

Corrigidas neste passo (saem da lista): **L-B1-01**, **L-B1-02** (DEF-ADV-06) e **L-B3-01** (DEF-ADV-07). Ver [gates/custom/07](../gates/custom/07-known-limitations.md).

## 3. Riscos residuais

| ID | Risco | Tratamento | Status |
|---|---|---|---|
| R-78 | Falsa sensação de proteção pelas formas não detectadas | Passo 15 testou as formas e corrigiu L-B1-01/02, L-B3-01; restantes listadas acima | Mitigado parcialmente |
| R-101 | Outra forma sintática nova escapar das regras AST (G5, B1, B3) | Suíte adversarial versionada (`npm run test:adversarial`); `staticValue`/`reflectiveRead` compartilhados | Aberto (inevitável em análise estática) |
| R-102 | `NODE_OPTIONS`/`PATH` adulterados no processo do executor | TB-01; kit e avaliador rodam em ambiente próprio | Aceito |
| R-103 | `REQUIRED_UNITS` e o catálogo mudados juntos | TB-02; diff visível; EXEC-033 | Aceito |
| R-104 | `it.fails` usado para esconder teste quebrado | L-ADV-03; Q-P15-03 (barrar `it.fails`/`skip`/`todo` exige decisão, como Q-P10-02) | Aberto |
| R-105 | Barrel só de tipo entre `http/` e `repositories/` | L-ADV-04; revisão | Aceito (impacto baixo: só tipo, sem acesso a dados) |
| R-106 | Segunda passada do `tsc` mais lenta se o projeto ganhar muitos `.d.ts` | Hoje +0 s (nenhum `.d.ts` próprio); medir no Passo 16 | Aceito |
| R-96 | `blackbox/` editável sem sinal (GAP-030) | **Não tratado neste passo**: depende de Q-P14-02 | Aberto |
| R-80 | Hook `100644` (INC-010) | ACT-017 (Igor) | Materializado / aberto |
