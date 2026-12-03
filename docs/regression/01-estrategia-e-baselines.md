# 01 — Estratégia integrada de regressão e consolidação das baselines

> Passo 17 · 2026-12-03 · revisão candidata `c77b700` + as alterações do próprio Passo 17 (não commitadas) · ambiente: container Linux (Ubuntu 24.04.5, Node 22.23.5, npm 10.9.9, Docker 29.9.3, Compose v5.7.1, Chromium do Playwright 1.63.0). O Windows/WSL do Igor não foi exercitado (Q-27, Q-41, Q-P16-01).

## 1. Objetivo e escopo

Provar que o **Balcão continua funcionando** depois dos Passos 5–16, e não só que o harness funciona. O escopo cobre as cinco dimensões do brief:

| Dimensão | Pergunta | Mecanismos usados |
|---|---|---|
| Funcional | Regras de negócio, fluxos, autenticação, autorização, worker e front continuam corretos? | `harness/regression/functional.mjs` (22 cenários HTTP), `harness/regression/frontend.mjs` (5 fluxos no navegador), caixa-preta (51), unitários (52), integração (7) |
| Arquitetural | Fronteiras e contratos continuam válidos? | `npm run gates` (G1–G10, B1–B3), comparação de contrato com a revisão original |
| Operacional | Instalação, subida, readiness, encerramento, reinício e recuperação funcionam? | `npm run up/down/status`, `test:env` (29), ciclo completo com dados (REG-OPS) |
| Enforcement | Gates, executor, suítes adversariais e kit continuam efetivos? | `test:gates`, `test:mandatory`, `test:custom`, `gates:exemplos`, `test:adversarial`, kit oficial |
| Integrada | Tudo junto, com duas cópias no ar? | Cópias A e B com fluxos de negócio, violação localizada em A, derrubada de A com B em operação (REG-ISO), `test:isolation`, `test:isolation:adversarial` |

Fora de escopo (brief §8): funcionalidade nova, gate novo, mudança no kit, README definitivo (Passo 18), clone limpo (Passo 19), reavaliação de agentes.

## 2. Oráculos de teste

Os resultados esperados foram escritos **antes** da execução, a partir de, nesta ordem: brief (`ENUNCIADO.md`), requisitos (`docs/requirements/02`, `04`), contratos e fluxos da engenharia reversa (`docs/discovery/05` §1–§5: C-01..C-25, F-01..F-16, regra de classificação fake), baseline funcional do Passo 4 (`docs/baseline/05`, FB-01..FB-25) e decisões aprovadas (JWT e CORS por cópia, seed idempotente).

Para não transformar o comportamento atual em oráculo, a mesma suíte foi executada contra a **revisão original `e515681` no ar** (subida manual pelo README original, sem nenhum arquivo do harness) e contra a candidata. Um cenário só é "preservado" se passa nas duas; uma divergência só é "regressão" se o original cumpre o oráculo e a candidata não; se nenhuma cumpre, é falha preexistente (comprovada pela execução, não presumida).

## 3. Camadas e priorização

| Camada | Finalidade | Mecanismo | Existia antes? |
|---|---|---|---|
| Unitária | Serviços isolados | `cd api && npm test` (Vitest) | Sim (33 originais + 19 do P9) |
| Integração | Repositórios + Postgres real | `cd api && npm run test:integration` | Sim (7) |
| Contrato | Rotas, corpos, status, erros | Caixa-preta `blackbox/` (51), intocada | Sim |
| Funcional / E2E por HTTP | Regras e fluxos que a caixa-preta não fixa | **`harness/regression/functional.mjs` (novo)** | Não (P4/P9 usaram ferramentas descartáveis, não versionadas) |
| Front / E2E no navegador | Tela real, polling, upload/download, papéis | **`harness/regression/frontend.mjs` (novo)** | Não |
| Arquitetural | Fronteiras | `npm run gates` | Sim |
| Operacional | Ciclo de vida | `test:env`, REG-OPS | Sim + ciclo com dados (novo, manual com evidência) |
| Isolamento | Independência | `test:isolation`, `test:isolation:adversarial`, REG-ISO | Sim + fluxos de negócio em A e B (novo, manual com evidência) |
| Enforcement / adversarial | Proteções | `test:gates`, `test:mandatory`, `test:custom`, `gates:exemplos`, `test:adversarial`, kit | Sim |

Prioridade aplicada (brief 6.11): 1) requisitos obrigatórios e contas da seed; 2) fluxo do avaliador F-04 + F-13 (RN-05); 3) autenticação e autorização (o Passo 9 moveu regras de papel); 4) integridade de dados e anexos; 5) worker (movido para repositório no P9/P11); 6) componentes remediados no P9; 7) subida e encerramento; 8) isolamento; 9) enforcement; 10) complementares.

**Lacunas preenchidas** (brief 6.9): não havia teste versionado para dados da seed, tabela de triagem, ausência de efeito duplicado do worker, paginação com população controlada, matriz de autorização completa, conteúdo de anexo em disco, expiração do token, nem nenhum teste de front no navegador. Nada redundante com a caixa-preta foi reescrito: a suíte nova só repete um caso da caixa-preta quando ele é pré-condição de outro.

## 4. Ambientes

| Ambiente | Revisão | Como | Uso |
|---|---|---|---|
| Cópia A | candidata (`/opt/p17/cand`, clone de `c77b700` + P17) | `npm run up` | Todas as camadas |
| Cópia B | candidata (clone de A com as mesmas alterações) | `npm run up` | REG-ISO (duas cópias) |
| Referência original | `e515681` (`/opt/p17/orig`) | README original: `.env.example`, `docker compose -p p17-orig up -d`, `npm ci`, `prisma migrate deploy`, `seed`, `npm start`, `worker`, `vite` | Comparação de comportamento (REG-FUNC, REG-FRONT, caixa-preta, unitários) |
| Cópias descartáveis das suítes | candidata | criadas pelas próprias suítes em `os.tmpdir()` | `test:env`, `test:isolation*`, `test:mandatory`, `test:custom`, `test:adversarial`, kit |

Dados: só contas públicas da seed e registros criados pela própria execução, marcados `reg-<execução>`/`e2e-<execução>`. Nenhum dado pessoal, nenhum ambiente externo.

## 5. Critérios de avaliação

Status por cenário: PASS, FAIL, BLOCKED, INCONCLUSIVE, NOT RUN, NOT APPLICABLE (brief 6.59) e **XFAIL** (falha preexistente comprovada na revisão original, mantida com o oráculo correto; se passar a funcionar o cenário sai XPASS e reprova, para forçar a atualização do registro). Classificação das falhas pela taxonomia do brief 6.60. Comparação com o original pelas classes do brief 6.39.

## 6. Execução reproduzível

```bash
npm run up                                   # cópia no ar
npm run test:regression                      # tipos, build, unitários, integração, funcional, caixa-preta, front, gates
npm run test:regression -- --full            # + test:env, test:isolation, test:adversarial, test:isolation:adversarial, kit
node harness/regression/functional.mjs --api <URL> --front <URL>   # contra qualquer revisão no ar (ex.: a original)
node harness/regression/frontend.mjs  --api <URL> --front <URL>
```

O comando não substitui `npm run gates` e não é gate. Front sem Playwright na máquina sai `NOT RUN` (código 2), nunca aprovado. Evidências em `.balcao/regression/<data>/` (ignorado pelo Git).

## 7. Preservação de evidências

Cada execução registra revisão, ferramenta e versão, cópia, comando, saída e código. Pacote fora do repositório: `/mnt/project-files/passo-17/evidencias/` (`R1/` = rodada inicial, `original/` = revisão original, `final/` = rodada final, `isolamento/` = A e B). Identificadores `EVD-REG-<camada>-NNN`. Nenhum segredo: as credenciais citadas são as públicas de desenvolvimento do brief.

## 8. Baselines consolidadas

Registros históricos preservados; os números abaixo são os da época, não a situação atual.

| Baseline | Origem | Revisão | Data | Comandos | Resultado registrado | Falhas conhecidas / limitações | Evidência |
|---|---|---|---|---|---|---|---|
| Original (comportamento antes do harness) | Passo 4 | `7868619` (código = `e515681`) | 2026-12-01 | `npm ci`, `tsc`, `vite build`, Vitest, caixa-preta, FB-01..FB-25 | unit 33/33, integração 7/7 (banco manual), caixa-preta 51/51, tsc 0/0, 27 cenários FB PASS, kit 0/19 | BASE-FAIL-001..013; ferramenta funcional não versionada | [baseline/05](../baseline/05-functional-baseline.md), [baseline/13](../baseline/13-baseline-summary.md) |
| Operacional | Passo 5 | `978dda6` → entregue em `083e407` | 2026-12-02 | `npm run up/down/status`, `test:env` | 29/29 OP; up limpo 24 s, re-subida 8 s | Só Linux | [infrastructure/](../infrastructure/) |
| Isolamento | Passo 6 | `d4a5205` | 2026-12-02 | `test:isolation` | 25 PASS + 1 N/A (ISO-009) | Só Linux | [isolation/10](../isolation/10-isolation-summary.md) |
| Conformidade | Passo 9 | `b4a85c6` | 2026-12-02 | `npm run gates`, kit, regressão | gates 0 violações; kit 19/19; unit 52/52; caixa-preta 51/51; 69 requisições antigo × novo idênticas | DEC-P9-01..06 | [remediation/10](../remediation/10-compliance-baseline.md) |
| Gates próprios | Passo 11 | `9966cfd` | 2026-12-02 | `test:custom`, `gates:exemplos` | 13/13 regras; test:custom 68; exemplos 6/6; kit 19/19 | Hook `100644` (R-80) | [gates/custom/](../gates/custom/) |
| Robustez do enforcement | Passo 15 | `c9387aa` | 2026-12-03 | `test:adversarial` | 72/72; mutation score 95,9% (47/49); fail-closed 100% | `it.fails` (G3), `import(var)` (B2) | [adversarial-validation/07](../adversarial-validation/07-kit-e-baseline.md) |
| Robustez do isolamento | Passo 16 | `c77b700` | 2026-12-03 | `test:isolation:adversarial` | 35 PASS, 2 NOT RUN (Windows, Docker Desktop) | Só Linux | [isolation-validation/06](../isolation-validation/06-metricas-e-baseline.md) |
| **Integrada (este passo)** | Passo 17 | `c77b700` + P17 | 2026-12-03 | `npm run test:regression -- --full` e REG-* | ver [07](07-baseline-integrada-e-proxima-etapa.md) | ver [06](06-falhas-correcoes-e-metricas.md) | `passo-17/evidencias/` |
