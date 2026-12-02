# ADR-001 — Arquitetura geral do harness

## Status

Proposto (2026-12-01). Validação técnica nos Passos 5 e 7.

## Contexto

O Balcão não tem nenhum mecanismo de subida por cópia, gates ou hook (discovery/07, 09). O avaliador só garante Linux/macOS, Docker, Git e Node (F-AR-01). O harness precisa de um ponto de entrada único para quatro operações: subir, derrubar, consultar estado e rodar gates.

## Requisitos relacionados

RF-01..RF-08, RF-14, RT-08, RO-09*, RNF-01.

## Forças arquiteturais

F-AR-01 (pré-requisitos mínimos), F-AR-02 (stack fixa), F-AR-25 (ferramentas × script próprio), simplicidade (§5.8 do roteiro).

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| A. Scripts Bash em `scripts/` | Frágeis com CRLF (R-15); parsing de JSON difícil; portabilidade Linux/macOS exige cuidado (`sed`, `ps`) |
| B. Makefile | `make` não é pré-requisito garantido |
| C. **Pasta `harness/` em Node (.mjs, só módulos nativos) + `package.json` na raiz com scripts npm** | Mesmo runtime do projeto; JSON nativo; indiferente a CRLF |
| D. Tudo em Docker Compose (inclusive API/front) | Ver ADR-005 |
| E. Ferramenta externa (Nx, Turborepo, pm2) | Dependência e conceitos a mais sem requisito que a justifique |

## Decisão

Opção C. O harness vive em `harness/` (env, gates, validation, violacoes) e é exposto por `npm run up|down|status|gates` no `package.json` da raiz, que também fixa as ferramentas de gate em `devDependencies`. Os scripts não importam código de `api/`/`web/` (BND-11).

## Justificativa

Único runtime garantido além de Docker/Git; o repositório já usa scripts npm como convenção; zero dependência de runtime reduz a superfície de instalação.

## Consequências positivas

- Comandos curtos e descobertos por `npm run`.
- Mesmo código em Linux e macOS.
- Saídas estruturadas fáceis de produzir (JSON nativo).

## Consequências negativas

- Mais linhas de código que um script Bash mínimo.
- Um terceiro `package-lock.json` (raiz) para manter.

## Riscos

R-15 (CRLF/portabilidade), R-38 (dependência excessiva de scripts customizados).

## Estratégia de validação

OP-01..OP-10; REP-01 em clone limpo (Passos 5 e 19).

## Referências

[03](../03-architecture-to-be.md), [06](../06-operational-contracts.md), [15](../15-repository-structure.md), T-01.

## Atualização do Passo 5 (2026-12-02)

Status mantido **Proposto**; implementação parcial. `package.json` da raiz criado com `up`, `down`, `status` e `test:env` (Node, sem dependências, portanto ainda sem lockfile na raiz). `npm run gates` e `harness/gates` ficam para o Passo 7. Hipótese confirmada: `npm run up` funciona num clone sem `node_modules` (OP-01). Evidências: [infrastructure/01](../../infrastructure/01-infrastructure-implementation.md), [04](../../infrastructure/04-operational-validation.md).
