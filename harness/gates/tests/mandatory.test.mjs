// Testes de efetividade dos gates obrigatórios G1..G10 (Passo 8): `npm run test:mandatory`.
//
// Cada cenário de harness/gates/tests/mandatory/scenarios.mjs é exercitado numa CÓPIA
// DESCARTÁVEL da revisão candidata (clone + alterações não commitadas, como o avaliador), com o
// COMANDO OFICIAL (harness/gates/run.mjs, catálogo e configurações reais, sem nada trocado):
//   1. linha de base por regra (`--only <regra>` sobre o código como está, com as violações
//      preexistentes destinadas ao Passo 9);
//   2. o cenário planta arquivos / altera manifesto ou configuração;
//   3. roda `--only <regras>` e compara com a linha de base DA MESMA REGRA:
//        neg/gen → as linhas esperadas aparecem (ID + arquivo), código 1, regra em FAIL;
//        pos     → nenhuma linha nova da regra e o estado da regra não piora;
//        err     → código 2 e a regra em ERROR/BLOCKED (nunca PASS ou FAIL);
//   4. desfaz (git checkout + git clean na cópia descartável) e confere `git status` limpo.
// A cópia recebe node_modules por hard link da origem (rápido; os gates não escrevem neles) ou,
// com GATES_MANDATORY_INSTALL=ci, por `npm ci` (reprodutibilidade, mais lento).
// Evidências: GATES_EVIDENCE=<pasta> grava a saída de cada cenário e a matriz (JSON e Markdown).
// Filtro: GATES_ONLY=G4,G6 roda só os cenários dessas regras.
import { runScenarioSuite } from './scenario-suite.mjs'
import { scenarios } from './mandatory/scenarios.mjs'

// Motor em scenario-suite.mjs (extraído no Passo 11, sem mudança de comportamento).
runScenarioSuite({ title: 'efetividade dos gates obrigatórios', scenarios })
