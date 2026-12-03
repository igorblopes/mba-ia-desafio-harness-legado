// Catálogo OFICIAL de gates do Balcão (Gate Registry).
// Contrato dos campos e validação: harness/gates/lib/catalog.mjs e docs/gates/02 e 03.
//
// Estado no Passo 8: as dez regras do enunciado estão IMPLEMENTADAS por 10 unidades reais
// (ferramentas do node_modules da cópia ou scripts versionados de harness/gates/checks/).
// Documentação: docs/gates/mandatory/ (visão geral, ferramentas, escopo, validação, backlog).
//
// Para acrescentar ou mudar uma regra (docs/gates/07-gate-extension-guide.md):
//   1. acrescente/ajuste a unidade em `units` (ferramenta local, argumentos, cwd, adaptador);
//   2. mantenha o `status` coerente ("implemented" só com unidade);
//   3. rode `npm run gates -- --list`, `npm run test:gates`, `npm run test:mandatory` e o kit-gates/.
// Regras próprias (Passos 10 e 11) entram em `rules` com IDs B1, B2, ...
//
// Unidades de INTEGRIDADE (config-*): conferem, a cada execução, que a configuração da
// ferramenta não desliga nem enfraquece a regra (severidade, exclusões, opções) e rodam um
// canário com violações conhecidas. Problema de configuração = ERROR (código 2), nunca aprovação.

import { parseConfigCheck } from './adapters/config.mjs'
import { parseDepcruise } from './adapters/depcruise.mjs'
import { parseEslint } from './adapters/eslint.mjs'
import { parseKnip } from './adapters/knip.mjs'
import { parseTags } from './adapters/tags.mjs'
import { parseTsc } from './adapters/tsc.mjs'
import { parseVitest } from './adapters/vitest.mjs'

const spec = (id) => `docs/specifications/gates/${id}.md`

// Argumentos do knip (G10): os mesmos usados pelo canário de checks/config-integrity.mjs.
// --no-gitignore: um .gitignore não pode tirar arquivos de api/ ou web/ da análise.
const KNIP_ARGS = ['--config', 'knip.json', '--reporter', 'json', '--no-progress', '--no-gitignore', '--no-config-hints', '--include', 'files,dependencies,exports,nsExports,types,nsTypes,namespaceMembers']

export const rules = [
  { id: 'G1', title: 'Zero erro de tipo em api/ e web/', spec: spec('G1'), status: 'implemented' },
  { id: 'G2', title: 'Lint sem erro e sem warning em api/ e web/', spec: spec('G2'), status: 'implemented' },
  { id: 'G3', title: 'Testes unitários da API rodam e passam', spec: spec('G3'), status: 'implemented' },
  { id: 'G4', title: 'Camada HTTP não importa Prisma nem repositórios', spec: spec('G4'), status: 'implemented' },
  { id: 'G5', title: 'process.env só em api/src/config e import.meta.env só em web/src/config', spec: spec('G5'), status: 'implemented' },
  { id: 'G6', title: 'Serviços não importam express, multer nem api/src/http', spec: spec('G6'), status: 'implemented' },
  { id: 'G7', title: 'Pacote openai só em api/src/integrations', spec: spec('G7'), status: 'implemented' },
  { id: 'G8', title: 'Front não importa arquivos de api/', spec: spec('G8'), status: 'implemented' },
  { id: 'G9', title: 'Nenhum import circular em api/src e web/src', spec: spec('G9'), status: 'implemented' },
  { id: 'G10', title: 'Nenhum arquivo, export ou dependência sem uso em api/ e web/', spec: spec('G10'), status: 'implemented' },
  // Regras próprias (Passo 10, ADR-016; implementadas no Passo 11). Obrigatórias no veredito:
  // o conjunto exigido (G1–G10 + B1–B3) fica fixo em lib/catalog.mjs (REQUIRED_RULES).
  { id: 'B1', title: 'Sem valor de instância fixo (endereço, porta, URL de banco, pasta de dados) fora de config/', spec: spec('B1'), status: 'implemented' },
  { id: 'B2', title: 'Banco só pelos repositórios, ligados nas raízes de composição', spec: spec('B2'), status: 'implemented' },
  { id: 'B3', title: 'Rede, sessão e endereço da API do front só em web/src/api/', spec: spec('B3'), status: 'implemented' },
]

// Unidades de execução (Passo 8). Cada uma: ferramenta LOCAL da cópia (campo `bin` do pacote),
// argumentos sem shell, diretório, códigos da ferramenta e adaptador da saída (adapters/).
// Nenhuma usa --fix/--write; relatórios e caches temporários só em {tmp}.
export const units = [
  // G1 (8.1) — o type checker de cada aplicação, com o tsconfig dela (sem afrouxar nada), pelo
  // invólucro checks/tsc.mjs (Passo 15, DEF-ADV-04): mesmo tsc do node_modules da aplicação e mesma
  // passada de antes, mais os erros dos .d.ts PRÓPRIOS, que o skipLibCheck do tsconfig pulava.
  {
    id: 'tsc-api',
    rules: ['G1'],
    tool: { script: 'harness/gates/checks/tsc.mjs', package: 'typescript', from: 'api' },
    args: ['-p', 'tsconfig.json', '--noEmit', '--pretty', 'false', '--listFiles'],
    cwd: 'api',
    requires: ['api/tsconfig.json'],
    exitCodes: { pass: [0], violation: [1, 2] },
    timeoutMs: 180_000,
    parse: parseTsc,
  },
  {
    id: 'tsc-web',
    rules: ['G1'],
    tool: { script: 'harness/gates/checks/tsc.mjs', package: 'typescript', from: 'web' },
    args: ['-p', 'tsconfig.json', '--noEmit', '--pretty', 'false', '--listFiles'],
    cwd: 'web',
    requires: ['web/tsconfig.json'],
    exitCodes: { pass: [0], violation: [1, 2] },
    timeoutMs: 180_000,
    parse: parseTsc,
  },
  // G2 (8.2), G5 (8.5) e as próprias B1 e B3 (Passo 11) — uma execução do ESLint; o adaptador
  // separa as regras pelo ruleId (balcao/g5-* → G5, balcao/b<n>-* → B<n>, o resto → G2).
  {
    id: 'eslint',
    rules: ['G2', 'G5', 'B1', 'B3'],
    tool: { package: 'eslint', bin: 'eslint', from: '.' },
    args: ['--config', 'eslint.config.mjs', '--max-warnings', '0', '--format', 'json', '--output-file', '{tmp}/eslint.json', 'api', 'web'],
    cwd: '.',
    requires: ['eslint.config.mjs'],
    exitCodes: { pass: [0], violation: [1] },
    timeoutMs: 300_000,
    parse: parseEslint,
  },
  // Integridade da configuração do ESLint (regras em "error", nada ignorado, supressões sem efeito;
  // opções exatas e canário das próprias B1 e B3).
  {
    id: 'config-eslint',
    rules: ['G2', 'G5', 'B1', 'B3'],
    tool: { script: 'harness/gates/checks/config-integrity.mjs' },
    args: ['eslint', 'G2,G5,B1,B3'],
    cwd: '.',
    requires: ['eslint.config.mjs'],
    timeoutMs: 120_000,
    parse: parseConfigCheck,
  },
  // G3 (8.3) — o Vitest da API com a configuração dos unitários (src/**/*.test.ts, sem banco).
  {
    id: 'vitest-api',
    rules: ['G3'],
    tool: { package: 'vitest', bin: 'vitest', from: 'api' },
    args: ['run', '--config', 'vitest.config.mts', '--reporter=json', '--outputFile={tmp}/vitest.json', '--allowOnly=false', '--passWithNoTests=false'],
    cwd: 'api',
    requires: ['api/vitest.config.mts'],
    exitCodes: { pass: [0], violation: [1] },
    timeoutMs: 300_000,
    parse: parseVitest,
  },
  // G4 (8.4), G6–G9 (8.6–8.9) e a própria B2 (Passo 11) — uma execução do dependency-cruiser sobre
  // api/ e web/ inteiros (o adaptador separa pelo prefixo do nome: g<n>- → G<n>, b<n>- → B<n>)
  // (o invólucro devolve código coerente com o relatório JSON; ver checks/depcruise.mjs).
  {
    id: 'depcruise',
    rules: ['G4', 'G6', 'G7', 'G8', 'G9', 'B2'],
    tool: { script: 'harness/gates/checks/depcruise.mjs' },
    args: ['{tmp}/depcruise.json', '--config', '.dependency-cruiser.cjs', '--no-progress', 'api', 'web'],
    cwd: '.',
    requires: ['.dependency-cruiser.cjs'],
    exitCodes: { pass: [0], violation: [1] },
    timeoutMs: 300_000,
    parse: parseDepcruise,
  },
  // Integridade da configuração do dependency-cruiser (opções que apagam arestas, severidade) e
  // canário: um mini-projeto em {tmp} com uma violação de cada regra, analisado com a MESMA config.
  {
    id: 'config-depcruise',
    rules: ['G4', 'G6', 'G7', 'G8', 'G9', 'B2'],
    tool: { script: 'harness/gates/checks/config-integrity.mjs' },
    args: ['depcruise', 'G4,G6,G7,G8,G9,B2', '{tmp}'],
    cwd: '.',
    requires: ['.dependency-cruiser.cjs'],
    timeoutMs: 120_000,
    parse: parseConfigCheck,
  },
  // G10 (8.10) — knip por aplicação (cada uma com o próprio package.json e knip.json).
  ...['api', 'web'].map((app) => ({
    id: `knip-${app}`,
    rules: ['G10'],
    tool: { package: 'knip', bin: 'knip', from: '.' },
    args: KNIP_ARGS,
    cwd: app,
    requires: [`${app}/knip.json`, `${app}/package.json`],
    exitCodes: { pass: [0], violation: [1] },
    timeoutMs: 300_000,
    parse: parseKnip,
  })),
  // G10 — tags JSDoc que o knip trata como exceção (@public, @beta, @alias): supressão que o
  // knip.json não controla (Passo 15, DEF-ADV-03; checks/knip-tags.mjs).
  {
    id: 'knip-tags',
    rules: ['G10'],
    tool: { script: 'harness/gates/checks/knip-tags.mjs' },
    args: [],
    cwd: '.',
    requires: ['api/package.json', 'web/package.json'],
    exitCodes: { pass: [0], violation: [1] },
    timeoutMs: 60_000,
    parse: parseTags,
  },
  // Integridade do knip.json (só entry/project) e canário com órfão, export e dependência sem uso.
  {
    id: 'config-knip',
    rules: ['G10'],
    tool: { script: 'harness/gates/checks/config-integrity.mjs' },
    args: ['knip', 'G10', '{tmp}'],
    cwd: '.',
    requires: ['api/knip.json', 'web/knip.json'],
    timeoutMs: 180_000,
    parse: parseConfigCheck,
  },
]
