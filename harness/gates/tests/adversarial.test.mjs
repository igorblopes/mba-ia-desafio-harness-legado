// Validação ADVERSARIAL dos gates (Passo 15): `npm run test:adversarial`.
//
// Mesmo motor das suítes de efetividade (scenario-suite.mjs): cópia descartável da revisão
// candidata, COMANDO OFICIAL, comparação com a linha de base de cada regra e restauração com
// `git status` limpo. Os cenários (adversarial/scenarios.mjs) são hipóteses de deficiência que os
// Passos 8 e 11 não anteciparam; o resultado esperado de cada um vem do contrato da regra
// (campo `oracle`), escrito antes da execução. Linha de base: todas as regras PASS (código real
// conforme). Filtro: GATES_ONLY=G5,B1. Evidências: GATES_EVIDENCE=<pasta>.
// Documentação: docs/adversarial-validation/ (catálogo em 04, resultados em 05–10).
import { runScenarioSuite } from './scenario-suite.mjs'
import { scenarios } from './adversarial/scenarios.mjs'

const ALL = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9', 'G10', 'B1', 'B2', 'B3']
runScenarioSuite({ title: 'validação adversarial dos gates (Passo 15)', scenarios, tmpPrefix: 'gates adversarial ', requireBaselinePass: ALL })
