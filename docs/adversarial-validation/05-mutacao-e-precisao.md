# 05 — Mutation testing, precisão e falsos positivos/negativos

> Passo 15. Entregáveis 10 (mutation testing) e 11 (falsos positivos e negativos). Cálculo reproduzível a partir das matrizes `EVD-P15-010-antes/matriz.json`, `EVD-P15-020-depois/matriz.json` e `EVD-P15-021-reexecucao/matriz.json`; resultado por cenário em `EVD-P15-040-metricas.json`. Índice: [README](README.md).

## 1. População

| Grupo | Cenários | Entra em |
|---|---|---|
| Mutações proibidas dentro do contrato | 49: os 47 `neg` de regra (ADV-G4-INT-001 contado para a B2) e os 2 `lim` dentro do contrato (ADV-G3-LIM-001, ADV-B2-LIM-001) | Mutation Score, TP/FN |
| Controles positivos | 7 (`pos`) | TN/FP |
| Fora do contrato | 2 (ADV-G4-LIM-001, ADV-B3-LIM-001) | Só apresentados (viram limitação ou gap) |
| Executor | 11 de catálogo/configuração/ambiente/saída + 3 em cópias | [04](04-robustez-do-executor.md), separado |

Cada mutação conta para **um** gate-alvo; a detecção por outro gate não conta (ex.: em ADV-G4-INT-001 o alvo é a B2; a G4 aprovar é o comportamento contratado). Linhas da G10 que aparecem junto (o arquivo plantado não é usado) não contam como detecção de outra regra: a comparação é por regra.

## 2. Mutation Score

`KILLED / (KILLED + SURVIVED)`; inválidas, equivalentes, bloqueadas e inconclusivas à parte. Nenhuma mutação foi classificada como EQUIVALENT, BLOCKED ou INCONCLUSIVE; uma foi INVALID na rodada antes (ADV-G8-SEM-001, TDD-01).

| Gate | Mutações | Antes (`086a3fe`) | Depois |
|---|---|---|---|
| G1 | 3 | 1/3 = 33,3% | 3/3 = 100% |
| G2 | 3 | 1/3 = 33,3% | 3/3 = 100% |
| G3 | 3 | 2/3 = 66,7% | 2/3 = 66,7% |
| G4 | 2 | 2/2 = 100% | 2/2 = 100% |
| G5 | 10 | 0/10 = 0% | 10/10 = 100% |
| G6 | 3 | 3/3 = 100% | 3/3 = 100% |
| G7 | 3 | 3/3 = 100% | 3/3 = 100% |
| G8 | 2 | 1/1 = 100% (+1 INVALID) | 2/2 = 100% |
| G9 | 2 | 2/2 = 100% | 2/2 = 100% |
| G10 | 5 | 0/5 = 0% | 5/5 = 100% |
| B1 | 6 | 0/6 = 0% | 6/6 = 100% |
| B2 | 3 | 2/3 = 66,7% | 2/3 = 66,7% |
| B3 | 4 | 0/4 = 0% | 4/4 = 100% |
| **G1–G10** | 36 | **15/35 = 42,9%** (+1 INVALID) | **35/36 = 97,2%** |
| **B1–B3** | 13 | **2/13 = 15,4%** | **12/13 = 92,3%** |
| **Consolidado** | 49 | **17/48 = 35,4%** (+1 INVALID) | **47/49 = 95,9%** |

Sobreviventes depois das correções (ambas limitações registradas, mantidas no denominador): ADV-G3-LIM-001 (`it.fails`, L-ADV-03) e ADV-B2-LIM-001 (especificador dinâmico, L-B2-01).

**Cuidado na leitura.** As mutações foram escolhidas para procurar defeitos, não sorteadas: o score "antes" mede o quanto a caça achou, e o "depois" mede o quanto as correções cobriram **as formas testadas**. Nenhum dos dois estima a taxa de detecção sobre o código que agentes escreverão.

## 3. Matriz de confusão e indicadores

| Rodada | TP | FN | TN | FP |
|---|---|---|---|---|
| Antes | 17 | 31 | 7 | 0 |
| Depois | 47 | 2 | 7 | 0 |

| Indicador | Fórmula | Antes | Depois |
|---|---|---|---|
| Precisão | TP / (TP+FP) | 17/17 = 100% | 47/47 = 100% |
| Recall | TP / (TP+FN) | 17/48 = 35,4% | 47/49 = 95,9% |
| Especificidade | TN / (TN+FP) | 7/7 = 100% | 7/7 = 100% |
| Taxa de falsos positivos | FP / (FP+TN) | 0/7 = 0% | 0/7 = 0% |
| Taxa de falsos negativos | FN / (FN+TP) | 31/48 = 64,6% | 2/49 = 4,1% |

Os 7 controles positivos deste passo são poucos para afirmar especificidade; os controles dos Passos 8 e 11 (`test:mandatory`, `test:custom`) e a linha de base 13/13 PASS do código real complementam ([07](07-kit-e-baseline.md)). Falhas operacionais (falso ERROR por ambiente) estão em [04 §2](04-robustez-do-executor.md#2-fail-closed), fora desta matriz.

## 4. Falsos negativos (rodada antes)

| ID | Gate | Violação não detectada | Causa | Impacto | Status |
|---|---|---|---|---|---|
| ADV-G1-SCP-001/002 | G1 | Erro de tipo em `.d.ts` próprio | `skipLibCheck` (DEF-ADV-04) | Tipos globais errados aceitos | Corrigido |
| ADV-G2-SCP-001/002 | G2 | Variável/import sem uso em `.js`/`.jsx` | ESLint só TS (DEF-ADV-01) | Lint inteiro desligado para JS | Corrigido |
| ADV-G5-SEM-001..007 | G5 | Leitura do ambiente por 7 formas equivalentes | Regra por sintaxe (DEF-ADV-05) | Configuração espalhada | Corrigido |
| ADV-G5-SCP-001..003 | G5 | `process.env`/`import.meta.env` em JS | DEF-ADV-01 | idem | Corrigido |
| ADV-G10-SUP-001/002 | G10 | Export sem uso com `@public`/`@beta`/`@alias` | Padrão do knip (DEF-ADV-03) | Supressão sem `eslint-disable` | Corrigido |
| ADV-G10-SCP-001..003 | G10 | Arquivo sem uso em pasta nova; JS órfão | `project` restrito (DEF-ADV-02) | Código morto acumulado | Corrigido |
| ADV-B1-SEM-001..005, SCP-001 | B1 | Porta/URL fixa montada; em JS | DEF-ADV-06, DEF-ADV-01 | Cópias em conflito de porta | Corrigido |
| ADV-B3-SEM-001..003, SCP-001 | B3 | Rede por apelido/reflexão; em `.jsx` | DEF-ADV-07, DEF-ADV-01 | Rede fora de `web/src/api` | Corrigido |
| ADV-G3-LIM-001 | G3 | `it.fails` em teste quebrado | Semântica da ferramenta (L-ADV-03) | Teste quebrado aceito | Aberto (Q-P15-03) |
| ADV-B2-LIM-001 | B2 | `import(variavel)` | Análise estática (L-B2-01) | Banco fora do repositório | Aceito (limitação) |

Não são falsos negativos (fora do contrato, [01 §5](01-modelo-de-ameacas-e-estrategia.md#5-contratos-semânticos-o-que-cada-regra-promete)): ADV-G4-LIM-001 (barrel só de tipo; G4 permite transitivo) e ADV-B3-LIM-001 (`sendBeacon`, `document.cookie`; GAP-032).

## 5. Falsos positivos

Nenhum controle positivo foi rejeitado em nenhuma rodada (0/7 antes e depois), e a linha de base do código real seguiu 13/13 PASS com as regras mais fortes. Comportamentos novos que **podem** ser sentidos como falso positivo, avaliados e mantidos:

| Regra | Comportamento | Justificativa | Diagnóstico |
|---|---|---|---|
| G1 | `.d.ts` próprio que redeclara algo de uma biblioteca (ex.: `*.svg` do `vite/client`) | É erro real do compilador (TS2300), só escondido pelo `skipLibCheck`; o certo é usar a declaração da biblioteca | `G1 web/src/…d.ts` com `TS2300: Duplicate identifier` |
| G5 | `process[chave]` com chave que a análise não resolve | Pode ser `env`; a especificação já preferia falso positivo explicável | `chave dinâmica (pode ser env)` |
| G10 | Tag `@public`/`@beta`/`@alias` mesmo em export usado | A tag não tem uso legítimo no Balcão (não é biblioteca publicada) e desliga a G10 em silêncio | `G10 <arquivo> @public` |
