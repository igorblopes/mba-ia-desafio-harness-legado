// Catálogo OFICIAL de gates do Balcão (Gate Registry).
// Contrato dos campos e validação: harness/gates/lib/catalog.mjs e docs/gates/02 e 03.
//
// Estado no Passo 7: as dez regras do enunciado estão REGISTRADAS e PENDENTES. Nenhuma tem
// unidade de execução, então `npm run gates` termina INCOMPLETO (código 2) até o Passo 8.
// Não há (nem deve haver) unidade fictícia que "aprove" uma regra.
//
// Para implementar uma regra (Passo 8, docs/gates/07-gate-extension-guide.md):
//   1. acrescente a unidade em `units` (ferramenta local, argumentos, cwd, adaptador `parse`);
//   2. mude o `status` da regra para "implemented";
//   3. rode `npm run gates -- --list`, os testes (`npm run test:gates`) e o kit-gates/.
// Regras próprias (Passos 10 e 11) entram em `rules` com IDs B1, B2, ...

const spec = (id) => `docs/specifications/gates/${id}.md`

export const rules = [
  { id: 'G1', title: 'Zero erro de tipo em api/ e web/', spec: spec('G1'), status: 'pending', planned: 'tsc --noEmit em api e web (Passo 8.1)' },
  { id: 'G2', title: 'Lint sem erro e sem warning em api/ e web/', spec: spec('G2'), status: 'pending', planned: 'ESLint + typescript-eslint (Passo 8.2)' },
  { id: 'G3', title: 'Testes unitários da API rodam e passam', spec: spec('G3'), status: 'pending', planned: 'Vitest em api/src/**/*.test.ts (Passo 8.3)' },
  { id: 'G4', title: 'Camada HTTP não importa Prisma nem repositórios', spec: spec('G4'), status: 'pending', planned: 'dependency-cruiser (Passo 8.4)' },
  { id: 'G5', title: 'process.env só em api/src/config e import.meta.env só em web/src/config', spec: spec('G5'), status: 'pending', planned: 'regra ESLint local balcao/g5-env-access (Passo 8.5)' },
  { id: 'G6', title: 'Serviços não importam express, multer nem api/src/http', spec: spec('G6'), status: 'pending', planned: 'dependency-cruiser (Passo 8.6)' },
  { id: 'G7', title: 'Pacote openai só em api/src/integrations', spec: spec('G7'), status: 'pending', planned: 'dependency-cruiser (Passo 8.7)' },
  { id: 'G8', title: 'Front não importa arquivos de api/', spec: spec('G8'), status: 'pending', planned: 'dependency-cruiser (Passo 8.8)' },
  { id: 'G9', title: 'Nenhum import circular em api/src e web/src', spec: spec('G9'), status: 'pending', planned: 'dependency-cruiser (Passo 8.9)' },
  { id: 'G10', title: 'Nenhum arquivo, export ou dependência sem uso em api/ e web/', spec: spec('G10'), status: 'pending', planned: 'knip (Passo 8.10)' },
]

// Unidades de execução: nenhuma no Passo 7 (ver docs/gates/03-gate-registry.md §4).
export const units = []
