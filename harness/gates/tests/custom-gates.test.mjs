// Testes de efetividade das regras próprias B1, B2 e B3 (Passo 11): `npm run test:custom`.
//
// Mesmo motor e mesmo critério da suíte das obrigatórias (scenario-suite.mjs): cópia descartável
// da revisão candidata (clone + alterações não commitadas), COMANDO OFICIAL com --only, comparação
// com a linha de base de cada regra e restauração com `git status` limpo. Diferença: a linha de
// base de B1..B3 precisa ser PASS (o código real está conforme desde as correções do Passo 11).
// Cenários: custom/scenarios.mjs. Filtro: GATES_ONLY=B2. Evidências: GATES_EVIDENCE=<pasta>.
import { runScenarioSuite } from './scenario-suite.mjs'
import { scenarios } from './custom/scenarios.mjs'

runScenarioSuite({ title: 'efetividade das regras próprias B1..B3', scenarios, tmpPrefix: 'gates proprias ', requireBaselinePass: ['B1', 'B2', 'B3'] })
