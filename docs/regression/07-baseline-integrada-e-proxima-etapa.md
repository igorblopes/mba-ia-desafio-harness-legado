# 07 — Rodada final, baseline integrada e próxima etapa

> Passo 17 · 2026-12-03 · rodada final às 21:07–21:43 UTC sobre `c77b700` + todas as alterações do Passo 17 (inclusive a correção do INC-015), cópia A (`/opt/p17/cand`) no ar. Evidências em `passo-17/evidencias/final/`.

## 1. Rodada final

Comando: `npm run test:regression -- --full --out <final>/regression`, seguido de `npm run test:gates`. O kit e `gates:exemplos` exigem árvore limpa e foram executados no clone limpo com as mesmas alterações ([05 §4](05-operacional-isolamento-e-enforcement.md)).

| Camada | Resultado | Código | Duração |
|---|---|---|---|
| tsc-api / tsc-web | 0 erros / 0 erros | 0 / 0 | 2,1 s / 1,4 s |
| build-web | OK | 0 | 0,5 s |
| unit | 52/52 | 0 | 1,3 s |
| integration | 7/7 | 0 | 1,2 s |
| functional | 21/22 PASS, 0 FAIL, 1 XFAIL (PRE-REG-001) | 0 | 20,1 s |
| blackbox | 51/51 | 0 | 24,1 s |
| frontend (navegador) | 5/5 | 0 | 8,4 s |
| gates | APROVADO, 13/13 | 0 | 9,7 s |
| test-env | 29/29 | 0 | 214 s |
| test-isolation | 26/26 (1 N/A) | 0 | 523 s |
| test-adversarial | 72/72 | 0 | 264 s |
| test-isolation-adversarial | **35 PASS**, 0 FAIL, 2 NOT RUN (Windows, Docker Desktop) | 0 | 1032 s |
| kit (na cópia de trabalho) | NOT RUN: árvore não limpa → executado no clone limpo: **19/19** | — | — |
| `npm run test:gates` | 80/80 (0 fail, 0 skip) | 0 | 44 s |
| `npm run test:regression` agregado | PASS 13 · FAIL 0 · BLOCKED 0 · NOT RUN 1 (kit) | 2 (por causa do NOT RUN, como projetado) | 2102 s |

ISO-ADV-ART-001 passou com `/tmp/balcao` **preexistente** (deixada pela subida manual do REG-OPS-020): a correção do INC-015 foi exercitada na suíte completa, não só no controle. Uma nova tentativa por `UND_ERR_SOCKET` em `test:isolation` (A `/api/auth/login`) e outra em `test:isolation:adversarial` (B `/api/health`), nos **mesmos pontos** da R1 (R-113).

Não reexecutados na rodada final, por não terem código alterado depois da R1 (`harness/gates/` e `api/`/`web/` intocados no P17): `test:mandatory` 131/131 e `test:custom` 68/68 (R1); REG-OPS (R1, cópia A); REG-ISO 9/9, kit 19/19 e exemplos 6/6 rodaram **depois** da correção do INC-015, com as alterações do P17.

## 2. Baseline integrada de conformidade

| Informação | Resultado |
|---|---|
| Revisão candidata | `c77b700b993ac99289b7c17478ebcc1f29e4753f` + Passo 17 (sem commit); clone de homologação do kit `10f5a80` |
| Build | `vite build` OK |
| Type check | `tsc` 0 erros em `api` e `web` |
| Unitários | 52/52 (33 originais preservados) |
| Integração | 7/7 |
| Contratos | caixa-preta 51/51 (original 51/51) |
| End-to-End | navegador 5/5 (original 5/5) |
| Regressão funcional | 21/22 PASS + 1 XFAIL preexistente; 0 regressões |
| Regressão operacional | REG-OPS 15/15; `test:env` 29/29 |
| Isolamento | REG-ISO 9/9; `test:isolation` 26/26 (1 N/A); `test:isolation:adversarial` 35/37 (2 NOT RUN) |
| G1–G10 | 10/10 PASS; kit 19/19 barradas |
| Gates próprios | B1–B3 PASS; exemplos 6/6 barrados |
| Executor central | 13 esperados = registrados = executados = aprovados; 0 erros operacionais; código 0; `test:gates` 80/80 |
| Suítes adversariais | `test:adversarial` 72/72; `test:mandatory` 131/131; `test:custom` 68/68 |
| Kit oficial | APROVADO (19/19, código 0, hash íntegro, git limpo depois) |
| Regressões obrigatórias pendentes | 0 |
| Requisito obrigatório não atendido conhecido | Fluxo 7 (hook bloqueia commit): hook `100644` em `c77b700` (ACT-017, INC-010) |

## 3. Limites e riscos residuais

| Limite | Efeito | Registro |
|---|---|---|
| Só Linux com dockerd | Windows/WSL e Docker Desktop sem execução real | R-108, Q-P16-01 |
| Navegador depende do Playwright da máquina | sem ele, front `NOT RUN` | R-111, Q-P17-03 |
| Regressão não é gate nem roda em CI | depende de instrução | R-110, GAP-037, Q-P17-02 |
| Dados `reg-*`/`e2e-*` acumulam na cópia de dev | lista cresce | R-112 |
| `UND_ERR_SOCKET` ocasional | 1 nova tentativa por suíte longa | R-113 |
| Modo `AI_MODE=openai` | não exercitado (exige chave) | fora do escopo |
| Integração sem repositório de anexos e de triagem; `classifyFake` sem unitário | cobertos por E2E | oportunidade |
| Nome de anexo acentuado | corrompido desde o original | PRE-REG-001, GAP-036, Q-P17-01 |

## 4. Preparação para o Passo 18

A matriz "informação do README → fonte canônica → evidência → status" está no relatório de encerramento (§12.39). Este passo **não** consolida a documentação final, **não** faz a homologação em clone limpo e **não** publica nada.
