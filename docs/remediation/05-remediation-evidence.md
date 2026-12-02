# 05 — Evidências da Remediação

> Evidências brutas fora do repositório, na pasta do projeto: `passo-9/evidencias/`. Todos os números abaixo foram observados; nada é ilustrativo. Revisões: `282a4bf` (antes) e a candidata (cópia de trabalho com um checkpoint local por unidade; entregue sem commit).

## 1. Índice

| ID | Conteúdo | Arquivo |
|---|---|---|
| EVD-P9-000 | Estado inicial, versões, hashes de manifests/lockfiles, `kit-gates/` e configs inalterados | `EVD-P9-000-estado-e-ferramentas.txt` |
| EVD-P9-001 | `npm run gates` antes (55 linhas, código 1) | `EVD-P9-001-gates-antes.log` |
| EVD-P9-002 | Referência antes: unitários, `tsc`, build, caixa-preta, integração, `test:gates`, `test:mandatory`, kit | `antes/` |
| EVD-P9-005 | Caracterização do tratador de erro **no código antigo** (10/10) | `EVD-P9-005-caracterizacao-erros-antes.*` |
| EVD-P9-010..017 | `npm run gates` depois de cada unidade | `unidades/REM-*.log` |
| EVD-P9-020 | Rodada final R1 (revela OC-P9-02 e OC-P9-06) | `final-R1/` |
| EVD-P9-021 | Rodada final R2 (definitiva) | `final-R2/` |
| EVD-P9-030 | `npm uninstall lodash` reescreveria o lock (OC-P9-04) | `EVD-P9-030-npm-uninstall-lodash-reescreve-lock.diff` |
| EVD-P9-040 | Efetividade: 10 variações (uma por gate), plantadas e desfeitas | `efetividade/` |
| EVD-P9-041 | Cópias A/B: violação em A não afeta B e vice-versa | `copias/` |
| EVD-P9-042 | Contrato: 69 requisições antigo × novo | `contrato/` |
| EVD-P9-043 | Front no navegador (Playwright), 7 verificações | `front/` |

## 2. Antes × depois por unidade (6.24)

Comparação linha a linha da lista final de `npm run gates` (mesma configuração em todas: `eslint.config.mjs`, `.dependency-cruiser.cjs`, `api/knip.json`, `web/knip.json`, sem diff contra `282a4bf`).

| Unidade | Linhas antes → depois | Linhas que sumiram | Linhas novas | Código | Testes da unidade |
|---|---|---|---|---|---|
| REM-01/02 (G5) | 55 → 47 | G5 em `middlewares/auth.ts`, `ai-client.ts`, `triage-worker.ts`, `main.ts`, `attachment-service.ts`, `web/src/api/client.ts`, `web/src/api/tickets.ts`, `TicketDetailPage.tsx` | 0 | 1 | unitários 33/33 |
| REM-03 (G9) | 47 → 45 | G9 ×2 | 0 | 1 | unitários 33/33 |
| REM-04 (G6) | 45 → 39 | G6 ×4; G2 de `attachment-service.ts` e do seu teste | 0 | 1 | unitários 43/43 (+10 de `http/errors.test.ts`) |
| REM-05 (G4, G7) | 39 → 32 | G4 ×5, G5 `routes/tickets.ts`, G7, G2 `routes/stats.ts`, G10 `suggestReply` | **2** (G10 `TicketCounts`, `serializeUser`) | 1 | caixa-preta 51/51 |
| REM-05 (corrigida) | 32 → 30 | as 2 novas | 0 | 1 | unitários 52/52 (+9 de serviços novos) |
| REM-06 (G8) | 30 → 28 | G8 ×2 | 0 | 1 | `tsc` web 0 |
| REM-07 (G10) | 28 → 13 | G10 ×15 | 0 | 1 | `npm ci` api/web sem diff no lock |
| REM-08 (G2) | 13 → **0** | G2 ×13 | 0 | **0** | unitários 52/52 |

Registro estruturado (6.28), uma entrada por unidade:

```yaml
- id: REM-05
  related_violations: [VIO-001, VIO-002, VIO-003, VIO-004, VIO-005, VIO-007, VIO-019, VIO-025, VIO-042]
  related_gates: [G4, G7, G5, G10]
  root_cause: rotas montavam serviços com repositórios e reimplementavam a integração de IA (RC-01, RC-05)
  strategy: raiz de composição + rotas como fábricas + serviços de saúde/estatística/sugestão
  before: {diagnostic: "39 linhas; G4 x5, G5 routes/tickets.ts, G7 routes/tickets.ts", evidence: unidades/REM-04-gates.log}
  after: {diagnostic: "30 linhas; nenhuma G4/G7 e nenhuma G5 em rotas", evidence: unidades/REM-05-gates-b.log}
  functional_regression: {status: PASS, evidence: "caixa-preta 51/51 (unidades/REM-05/blackbox.log); contrato/"}
  gate_effectiveness: {status: VALIDATED, evidence: "efetividade/G4-*, G7-*"}
  new_violations: ["G10 TicketCounts", "G10 serializeUser"]  # corrigidas na mesma unidade (OC-P9-01)
  status: RESOLVED
```

As demais unidades seguem o mesmo formato; os campos estão na tabela acima e em [02](02-violations-backlog.md).

## 3. Efetividade após a correção (6.27)

Variações diferentes das violações originais e das do kit, plantadas uma por vez na cópia A e desfeitas (`efetividade/RESUMO.txt`). Estado inicial: código 0, 0 linhas.

| Gate | Variação plantada | Plantada | Restaurada |
|---|---|---|---|
| G1 | `export const horasUrgente: number = 'quatro'` em `domain/` | código 1, `G1 api/src/domain/sla-tipo.ts` | código 0, 0 linhas |
| G2 | variável de `catch` sem uso em `integrations/` (variação da VIO-033) | código 1, `G2 …/leitura-json.ts` | código 0 |
| G3 | teste em `http/` exigindo 401 para `forbidden` (mapa novo) | código 1, `G3 api/src/http/mapa-erros.test.ts` | código 0 |
| G4 | `import type` de `HealthRepository` numa rota | código 1, `G4 …/saude-direta.ts` | código 0 |
| G5 | `const { PORT } = process.env` (desestruturação) num serviço | código 1, `G5 …/porta-padrao.ts` | código 0 |
| G6 | `export { HttpError as ErroHttp } from '../http/errors'` (reexport) | código 1, `G6 …/erros-compat.ts` | código 0 |
| G7 | `import type OpenAI` em `jobs/` | código 1, `G7 api/src/jobs/ia-direta.ts` | código 0 |
| G8 | `export type { DomainErrorCode } from '../../../api/…'` no front | código 1, `G8 web/src/api/codigos-erro.ts` | código 0 |
| G9 | ciclo só de tipos entre dois serviços novos | código 1, `G9` nos dois arquivos | código 0 |
| G10 | export sem uso acrescentado a `domain/errors.ts` (arquivo existente) | código 1, `G10 api/src/domain/errors.ts CODIGOS_LEGADOS` | código 0 |

Extra: import de arquivo **inexistente** de `api/` no front aparece como `G1` (+`G10`), não como `G8` (`efetividade/EXTRA-…log`) — registrado como oportunidade em [11](11-residual-risks-and-gaps.md).

Distinção (6.27): o código corrigido passa (0 linhas); cada teste negativo passa porque a violação foi detectada; os gates são operacionais (0 erros) e efetivos (10/10 variações barradas); a conformidade integral é a da execução final R2.
