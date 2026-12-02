# 01 — Implementação do Executor Central de Gates

> Passo 7 (2026-12-02). Arquitetura de referência: [architecture/09](../architecture/09-gates-architecture.md) e [ADR-009](../architecture/adr/ADR-009-executor-de-gates.md) (com a atualização do Passo 7). Contrato de cópia: [isolation/10 §5](../isolation/10-isolation-summary.md).
> **O executor está implementado; as regras G1–G10 não.** Elas estão registradas como pendentes e o comando oficial termina `INCOMPLETO` (código 2) até o Passo 8.

## 1. Comando

| Comando | Equivalente | Uso |
|---|---|---|
| `npm run gates` | `node harness/gates/run.mjs` | Execução **integral** (comando do kit, do hook futuro e do avaliador) |
| `npm run gates -- --only G1,G2` | idem `--only` | Execução **parcial**, sempre rotulada como tal |
| `npm run gates -- --list` | idem `--list` | Catálogo, estado de cada regra e validação; não executa nada |
| `npm run gates -- --help` | idem `--help` | Ajuda |
| `npm run test:gates` | `node --test` sobre `unit`, `integration` e `copies.test.mjs` | Testes do **executor** (não das regras) |

Não exige `npm run up`, `.env`, Docker nem serviços no ar. Não instala nada.

## 2. Arquivos

```text
harness/gates/
├── run.mjs              Entrypoint: contexto + catálogo oficial + runCli()
├── registry.mjs         Catálogo oficial: rules (G1..G10, pendentes) e units (vazio)
├── lib/
│   ├── context.mjs      Context Resolver (raiz pelo script, Git, resolveIdentity do Passo 6)
│   ├── catalog.mjs      Conjunto oficial G1..G10, validação do catálogo, planejamento (--only)
│   ├── tools.mjs        Resolução de ferramentas locais e marcadores {tmp}/{root} (preflight)
│   ├── process.mjs      Process Runner (spawn sem shell, timeout, grupo de processos, captura)
│   ├── results.mjs      Result Classifier, consolidação por regra, Exit Code Policy
│   ├── report.mjs       Reporter (execução, diagnósticos, regras, resumo, lista final)
│   └── engine.mjs       Orquestração (runGates) e ponto de entrada de processo (runCli)
└── tests/               Testes do executor (unitários, integração, cópias) e fixtures
```

Nove módulos para nove responsabilidades conceituais do pedido, sem classes nem plugins. Não há dependências de runtime (só Node ≥ 22.12, já exigido pelo `package.json` da raiz).

## 3. Fluxo efetivamente implementado

```mermaid
flowchart TD
    A["npm run gates<br/>run.mjs"] --> B["resolveContext()<br/>raiz pelo script · git rev-parse · resolveIdentity()"]
    B -->|erro de contexto| X2["ERRO [contexto] → código 2"]
    B --> C["registry.mjs<br/>rules + units"]
    C --> D["validateCatalog()<br/>completude vs OFFICIAL_RULES · IDs · caminhos · estados"]
    D -->|inválido| Y2["ERRO [catálogo] → código 2<br/>nada é executado"]
    D --> E["planRun()<br/>integral ou --only (parcial)"]
    E -->|ID desconhecido| Z2["ERRO [uso] → código 2"]
    E --> T["mkdtemp os.tmpdir()/balcao-gates-&lt;id&gt;-*"]
    T --> L{"próxima unidade<br/>(sequencial)"}
    L -->|sinal recebido| NR["NOT RUN"]
    L --> P["resolveTool()<br/>node_modules da cópia · script versionado"]
    P -->|ausente| BL["BLOCKED + ação sugerida"]
    P --> R["runProcess()<br/>node &lt;bin&gt; args · cwd · timeout · grupo"]
    R --> K["classifyUnit()<br/>código × contrato · adaptador parse() · escopo · caminhos"]
    K --> L
    NR --> L
    BL --> L
    L -->|fim| G["aggregateRules()<br/>regra sem unidade = NOT IMPLEMENTED"]
    G --> H["Reporter: diagnósticos → regras → resumo → resultado"]
    H --> V["lista final 'ID arquivo [detalhe]' (última seção)"]
    V --> O{"overallResult()"}
    O -->|tudo PASS| S0["0 APROVADO"]
    O -->|só FAIL| S1["1 REPROVADO"]
    O -->|NOT IMPLEMENTED / ERROR / BLOCKED / NOT RUN| S2["2 INCOMPLETO / ERRO"]
    O -->|SIGINT / SIGTERM| S130["130 / 143 INTERROMPIDO"]
```

## 4. Componentes

| Componente (pedido) | Onde | Responsabilidade implementada |
|---|---|---|
| Entrypoint | `run.mjs`, `engine.runCli` | Recebe argumentos; instala tratamento de `SIGINT`/`SIGTERM` e `EPIPE`; define `process.exitCode`. Não aceita catálogo externo |
| Context Resolver | `lib/context.mjs` | Raiz = `realpath` do script (via `harness/env/lib/context.mjs`); conferida com `git rev-parse --show-toplevel`; identidade só por `resolveIdentity()`; avisa se o diretório atual está fora da cópia |
| Gate Registry | `registry.mjs` | Lista declarativa de regras e unidades |
| Validação | `lib/catalog.mjs` | Completude contra `OFFICIAL_RULES` (fixo no código, fora do catálogo), unicidade, campos, caminhos, coerência de estado |
| Execution Planner | `lib/catalog.mjs` (`planRun`) | Integral (todas as regras) ou parcial (`--only`); ordem = ordem do catálogo |
| Preflight | `lib/catalog.mjs` + `lib/tools.mjs` | Catálogo: `cwd`, scripts, especificações e `requires` existem. Por unidade: ferramenta instalada na própria cópia |
| Process Runner | `lib/process.mjs` | `spawn(process.execPath, [bin, ...args])` sem shell, stdin fechado, captura separada, limite de 16 MiB, timeout, grupo de processos |
| Result Classifier | `lib/results.mjs` (`classifyUnit`) | Código × contrato da ferramenta, adaptador, escopo vazio, achados não mapeados ou fora da cópia |
| Reporter | `lib/report.mjs` | Progresso por unidade, diagnósticos com saída original, tabela de regras, resumo, lista final |
| Exit Code Policy | `lib/results.mjs` (`overallResult`) | 0/1/2/130/143 ([04](04-result-and-exit-code-policy.md)) |

## 5. Decisões de implementação

| Decisão | Motivo | Alternativa descartada |
|---|---|---|
| Node ESM sem dependências | Mesma stack do harness do Passo 5/6; `spawn` com argumentos estruturados; testável | Bash (propagação frágil, sem estrutura para catálogo/adaptadores), task runners (dependência nova) |
| Execução **sequencial** | Determinismo, diagnósticos legíveis, sem disputa de CPU/cache entre ferramentas; ganho do paralelo não medido (Q-23) | Paralelo limitado (architecture/09 §2) — adiado até medir no Passo 8; mudança fica restrita a `engine.mjs` |
| Ferramenta executada com o **Node do executor** sobre o `bin` do pacote | Sem PATH, sem `npx`, sem `.cmd` no Windows, sem shell; versão = a do `node_modules` da cópia | `npx --no-install` (ainda depende de PATH/npm), `node_modules/.bin` (shims diferentes por SO) |
| `OFFICIAL_RULES` em `lib/catalog.mjs`, fora do `registry.mjs` | Apagar uma regra do catálogo não a tira da verificação: invalida o catálogo | Contar só o que foi carregado |
| Sem campo `required`/`enabled` | Toda regra do catálogo é obrigatória na execução integral; não existe forma declarativa de desligar uma regra (campo desconhecido = catálogo inválido) | Flag de obrigatoriedade (abriria um "desligar" silencioso) |
| Unidade ≠ regra | Uma ferramenta alimenta várias regras (dependency-cruiser → G4, G6–G9), como no Passo 3 | Uma unidade por regra (rodaria a mesma ferramenta cinco vezes) |
| Temporários em `mkdtemp` por execução, removidos no fim | Execuções concorrentes e cópias diferentes nunca compartilham arquivo; nenhum resultado antigo é reaproveitado | Pasta fixa ou relatório em `.balcao/` |

Ajustes em relação ao planejado no Passo 3 estão em [ADR-009 (atualização do Passo 7)](../architecture/adr/ADR-009-executor-de-gates.md) e em [08 §3](08-executor-summary.md).

## 6. Efeitos colaterais

O executor **não** escreve no working tree, não instala, não corrige (`--fix`, `--write`), não altera lockfiles e não encerra processos que não iniciou. Escreve apenas na sua pasta temporária (`os.tmpdir()/balcao-gates-<id>-XXXXXX/<unidade>/`), apagada ao final, inclusive após falha ou interrupção (bloco `finally`). Ferramentas do Passo 8 que precisarem de cache devem usá-lo dentro de `node_modules/.cache` da própria cópia ou em `{tmp}` ([07 §4](07-gate-extension-guide.md)).
