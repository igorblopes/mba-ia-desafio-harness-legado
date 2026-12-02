# 03 — Escopo de Enforcement

> Regra geral: o escopo é definido **por pasta** (padrões de caminho), nunca por lista de arquivos ou pelas fixtures do kit. Arquivo novo dentro do escopo entra sozinho na análise; arquivo novo que a ferramenta **não** analisar faz o adaptador falhar (ERROR), em vez de passar despercebido.

## 1. Escopo por gate

| Gate | Analisado | Fronteira protegida | Exceções da regra | Exclusões técnicas |
|---|---|---|---|---|
| G1 | `api/`: `src`, `prisma`, `test` (include do tsconfig); `web/`: `src` | Tipos de todo o programa de cada app | Nenhuma | Arquivos fora do `include` dos tsconfigs (`web/vite.config.ts`, `api/vitest*.mts`): cobertos pela G2 (L-G1-01) |
| G2 | Todo `.ts/.tsx/.mts/.cts` de `api/` e `web/` | Qualidade de código | Nenhuma | `api/dist/**`, `web/dist/**` (saída de build); `node_modules` (padrão do ESLint) |
| G3 | `api/src/**/*.test.ts` | Unitários da API | Nenhuma | `api/test/**` (integração, precisa de banco) e `blackbox/` — fora da definição "unitários" |
| G4 | Origem `api/src/http/**` | `http` ↛ `repositories`, `@prisma/client` | Nenhuma | — |
| G5 | `api/src/**`, `web/src/**` | Leitura de ambiente | `api/src/config/**`, `web/src/config/**` | — |
| G6 | Origem `api/src/services/**` (com os testes ao lado) | `services` ↛ `http`, express, multer | Nenhuma | — |
| G7 | Tudo de `api/` e `web/` exceto a exceção | Pacote `openai` | `api/src/integrations/**` | — |
| G8 | Origem `web/**` | `web` ↛ `api` | Nenhuma | — |
| G9 | `api/src/**`, `web/src/**` (inclusive módulos órfãos) | Grafo acíclico | Nenhuma | Ciclos fora de `src` (ex.: `api/test`) não são da regra |
| G10 | `api/` (`src`, `prisma`, `test`, `package.json`) e `web/` (`src`, `package.json`) | Código e dependências sem uso | Nenhuma | Nenhuma além do que os plugins do knip tratam como entrada |

## 2. Como cada escopo é garantido

| Mecanismo | Onde | Efeito |
|---|---|---|
| Padrões de pasta nas configurações | `eslint.config.mjs`, `.dependency-cruiser.cjs`, `knip.json` | Arquivos novos entram sem mudar configuração |
| Cobertura conferida pelo adaptador | `adapters/scope.mjs` (`assertCovered`) usado por tsc, eslint, vitest e depcruise | Arquivo de `api/src`/`web/src` (ou teste da API) não analisado → ERROR |
| `scanned` | todos os adaptadores | Zero arquivos analisados → ERROR |
| Sondas e canários | `checks/config-integrity.mjs` | Pasta ignorada, regra desligada ou exceção alargada → ERROR |
| `--no-gitignore` no knip | `registry.mjs` | O `.gitignore` não tira arquivo da G10 (cenário G10-GEN-006) |

## 3. Exclusões rejeitadas

| Exclusão | Por que não | Cenário que prova a rejeição |
|---|---|---|
| `ignores` de pasta de `src` no ESLint | Esconderia violações | G2-ERR-003 |
| `*IgnorePattern` (`varsIgnorePattern: ".*"`) | Exceção por nome | G2-ERR-004 |
| `exclude` no dependency-cruiser | Apaga arestas para pacotes (OC-P8-04) | G4-ERR-002 |
| `ignore`/`rules` no knip | Desliga achados | G10-ERR-001, G10-ERR-003 |
| `entry` abrangente no knip | Tudo vira "usado" | G10-ERR-002 |
| `exclude` de pasta no tsconfig/vitest | Arquivos fora da verificação | G1-ERR-003, G3-ERR-001 |

## 4. Limites de escopo assumidos

- **G3 e `api/test/`**: testes de integração dependem do Postgres da cópia e não são "unitários"; ficam com `npm run up` + suíte de integração (Passo 5/6), não com a G3 (G3-POS-002).
- **G5 em testes**: `*.test.ts` dentro de `src` estão no escopo (G5-GEN-009); testes de `api/test` não (fora de `api/src`).
- **G7 fora de `src`**: a regra fala em "só em `api/src/integrations`", então também vale para `api/test` e para o front (G7-GEN-004, G7-NEG-002).
- **G8 e `web/vite.config.ts`**: a origem é `web/` inteiro, não só `web/src` (G8-GEN-004).
