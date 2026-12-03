# 06 — Falhas, correções e métricas

> Passo 17 · 2026-12-03 · todas as falhas observadas, inclusive as do próprio teste, com classificação (brief 6.60), causa e tratamento. Nada foi corrigido alterando asserção, resultado esperado, fixture ou critério de aceite.

## 1. Registro de falhas

| ID | Onde | Sintoma | Revisões afetadas | Classificação | Causa | Tratamento | Status |
|---|---|---|---|---|---|---|---|
| PRE-REG-001 | REG-FUNC-009 (anexo `Relatório de pagamento.txt`) | nome gravado e devolvido como `RelatÃ³rio…`; conteúdo íntegro | candidata **e** original `e515681` | PREEXISTING_DEFECT | multer/busboy decodifica `originalname` como Latin-1 | Cenário XFAIL com o oráculo correto (sai XPASS e reprova quando corrigido); decisão de corrigir é do Igor (Q-P17-01, GAP-036). **Não** corrigido: é mudança de comportamento da API e não é regressão | Aberto |
| TDD-REG-01 | `frontend.mjs` (1ª tentativa) | elementos "não visíveis" | as duas (o teste) | TEST_REGRESSION | `isVisible()` sem espera | espera explícita (`visible()`) | Corrigido antes da R1 |
| TDD-REG-02 | `frontend.mjs` (1ª tentativa) | erro de console no login inválido | as duas (o teste) | TEST_REGRESSION | o 401 esperado contava como erro | aceita só aquele 401, e exatamente um | Corrigido antes da R1 |
| TDD-REG-03 | `frontend.mjs` (2ª tentativa) | "seed visível na lista" falha | as duas (o teste) | TEST_REGRESSION | oráculo dependia da população do banco | compara a tela com a página 1 da API | Corrigido antes da R1 |
| TDD-REG-04 / INC-015 | `test:isolation:adversarial`, ISO-ADV-ART-001 | `semTmpBalcao: false` | candidata `c77b700` (teste do P16) | TEST_REGRESSION (oráculo frágil a estado legítimo da máquina) | exigia que `/tmp/balcao` não existisse; a subida manual do README cria essa pasta | compara com o estado anterior à suíte; controles positivo e negativo | Corrigido (sem commit) |
| INT-REG-01 | `test:isolation`, `test:isolation:adversarial` | `UND_ERR_SOCKET` numa requisição keep-alive | candidata | ENVIRONMENT_ISSUE (intermitente) | conexão reaproveitada fechada pelo servidor; conhecida desde P6/P9 | nova tentativa automática já existente; resultado final PASS; R-113 | Aceito |
| OPS-REG-01 | REG-OPS-010 | status DEGRADED depois do reinício do container | — | ENVIRONMENT_ISSUE | o container do agente reiniciou (Docker e processos caíram) | `npm run up` recuperou em 30 s; o comportamento do harness foi o correto | Encerrado |
| EXE-REG-01 | `gates:exemplos` na cópia de trabalho | código 2, "git status limpo" | — | NOT RUN (pré-condição) | alterações do P17 não commitadas | executado no clone limpo | Encerrado |

Regressões de produto (funcional, arquitetural, operacional, isolamento, enforcement): **0**. Regressões do harness: **0**. Defeitos de teste: **4** (TDD-REG-01..04), todos corrigidos.

## 2. Correção do TDD-REG-04 (INC-015)

Arquivo: `harness/env/tests/isolation-adversarial.mjs`.

```js
// início da suíte, junto do tmpGatesBefore
const listTree = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map(String).sort() : null)
const tmpBalcaoBefore = listTree('/tmp/balcao')
// ISO-ADV-ART-001
const tmpBalcaoNow = listTree('/tmp/balcao')
checks.semTmpBalcao = tmpBalcaoBefore === null ? tmpBalcaoNow === null : JSON.stringify(tmpBalcaoNow) === JSON.stringify(tmpBalcaoBefore)
```

A propriedade protegida não mudou ("nenhuma cópia grava na pasta padrão global"); só deixou de depender de a máquina nunca ter usado a subida manual documentada.

| Verificação | Condição | Resultado | Evidência |
|---|---|---|---|
| Antes da correção | `/tmp/balcao` vazia, preexistente | FAIL (falso) | `R1/suites/test-isolation-adversarial.log` |
| Controle positivo | `/tmp/balcao` preexistente, nada gravado durante a suíte | PASS | `correcao/EVD-REG-ISO-ART-001-controle-negativo.log` (o plantio chegou depois do instantâneo final, por isso vale como positivo) |
| Controle negativo | arquivo gravado em `/tmp/balcao/uploads` durante a subida do CON-001 | FAIL, como deve | `correcao/EVD-REG-ISO-ART-001-controle-negativo-r2.log` |
| Suíte completa | rodada final, `/tmp/balcao` preexistente | 35 PASS, 0 FAIL, 2 NOT RUN; ART-001 PASS | `final/regression/13-test-isolation-adversarial.log` |

## 3. Métricas

Contagem da rodada R1 (a rodada final está em [07 §1](07-baseline-integrada-e-proxima-etapa.md)).

| Métrica | Valor |
|---|---|
| Cenários novos do Passo 17 (REG-*) planejados | 51 (22 HTTP, 5 navegador, 15 operacionais, 9 duas cópias) |
| Cenários REG-* executados | 51 (100%) |
| REG-* PASS / XFAIL / FAIL / NOT RUN | 50 / 1 / 0 / 0 |
| Testes existentes reexecutados (unit, integração, caixa-preta, `test:*`, gates) | 52 + 7 + 51 + 80 + 131 + 68 + 29 + 26 + 72 + 37 + 13 regras = 566 |
| Desses: PASS / FAIL / NOT RUN / N/A | 562 / 1 (falso, INC-015) / 2 (Windows, Docker Desktop) / 1 |
| Taxa de aprovação na R1 (executados, sem N/A) | 612/614 = 99,7% contando o XFAIL como não aprovado; 0 regressões |
| Cobertura de execução (executados ÷ planejados) | 615/617 = 99,7% (os 2 NOT RUN dependem do Windows/Docker Desktop) |
| Regressões encontradas / corrigidas | 0 / 0 (taxa de remediação: não aplicável) |
| Falhas preexistentes comprovadas | 1 (PRE-REG-001) |
| Defeitos de teste encontrados / corrigidos | 4 / 4 |
| Asserções enfraquecidas, `skip`, supressões | 0 (`EVD-REG-TEST-supressoes.txt`) |
| Nomes de testes unitários originais preservados | 33/33 (`EVD-REG-TEST-nomes-unitarios.txt`) |
| `blackbox/`, `kit-gates/`, `api/test` alterados desde `e515681` | não |
| Lockfiles alterados | não |
| Tempo da RN-05 (API / tela) | 1,87 s / ~3,4 s (limite: 15 s) |
| Subida limpa / repetida / após `down` | 43 s / 10 s / 19 s |

## 4. Antes e depois

| Aspecto | Original `e515681` | Antes do Passo 17 (`c77b700`) | Depois do Passo 17 |
|---|---|---|---|
| Regressão funcional repetível | não (ferramenta descartável do P4) | não (ferramentas descartáveis do P4/P9) | `npm run test:regression` versionado |
| Teste de front no navegador | nenhum | nenhum | 5 fluxos (REG-FRONT/E2E) |
| Comparação automática com o original | — | manual | mesma suíte contra qualquer URL |
| Duas cópias com fluxos de negócio | — | só operações técnicas (ISO-*) | REG-ISO-001..009 |
| ISO-ADV-ART-001 com subida manual prévia | — | falso FAIL | PASS, com controle negativo |
| Nome de anexo acentuado | corrompido | corrompido | corrompido, agora visível (XFAIL) |
