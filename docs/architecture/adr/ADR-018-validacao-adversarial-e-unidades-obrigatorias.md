# ADR-018 — Validação adversarial do enforcement, escopo pela regra e unidades obrigatórias

## Status

Proposto (2026-12-03, Passo 15). Implementado e validado na cópia de trabalho (suíte adversarial 72/72, kit 19/19); entregue sem commit. Aceite depende da revisão do Igor (Q-P15-01).

## Contexto

Os Passos 8 e 11 validaram G1–G10 e B1–B3 com o kit e com cenários de generalização, todos em `.ts`/`.tsx` e em pastas existentes. O Passo 15 atacou a cadeia código → ferramenta → configuração → adaptador → catálogo → executor ([adversarial-validation/01](../../adversarial-validation/01-modelo-de-ameacas-e-estrategia.md)) e confirmou nove deficiências (DEF-ADV-01..09): escopos menores que a regra, supressão por tag do knip, `.d.ts` próprios sem checagem, formas equivalentes não reconhecidas, unidade obrigatória removível e ambiente do usuário quebrando a saída das ferramentas.

## Decisão

1. **O escopo de cada gate é o da regra, não o do código existente.** ESLint (G2, G5, B1, B3) em TS e JS; knip (G10) em todo TS de `api/` e `web/` e JS em `src`; `tsc` também nos `.d.ts` próprios (`harness/gates/checks/tsc.mjs`, segunda passada com `--skipLibCheck false` filtrada para os arquivos do projeto). A integridade confere sondas em extensão e pasta novas.
2. **Regras AST avaliam o valor, não uma lista de sintaxes.** Avaliação estática compartilhada no plugin local (`staticValue`, `constInit`, `reflectiveRead`) para G5, B1 e B3. Chave não resolvida sobre o objeto de processo é acusada (falso positivo explicável em vez de falso negativo).
3. **Supressões implícitas da ferramenta são tratadas como supressões.** Unidade `knip-tags` acusa `@public`, `@beta` e `@alias` (o knip as ignora sempre).
4. **Unidades obrigatórias.** `REQUIRED_UNITS` (11 unidades com regras, cwd, ferramenta e argumentos) em `harness/gates/lib/catalog.mjs`; ausência ou diferença é erro de catálogo (código 2). O catálogo continua extensível: unidade **nova** entra sem mudar a lista.
5. **Ambiente das ferramentas.** Variáveis que mudam a saída (`TIMING`, `DEBUG`, `ESLINT_*`, `DEPCRUISE_*`, `KNIP_*`, `VITEST_*`, `TSC_*`) não passam para as ferramentas. `NODE_OPTIONS` passa: é fronteira de confiança (TB-01), filtrá-lo daria falsa proteção.
6. **Suíte adversarial versionada** (`npm run test:adversarial`) com oráculo escrito antes da execução, controles positivos e limitações como cenários; roda depois de qualquer mudança em gate, junto com o kit.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Proibir `.js` em `api/` e `web/` com uma regra nova | Gate novo; o enunciado não proíbe JS. Cobrir JS é o que a regra existente pede |
| `skipLibCheck: false` nos `tsconfig` | Quebra a API (tipos do Vitest/Vite em `node_modules`, TS2307); mudaria o build do produto |
| `checkJs` | Faria a G1 acusar o JS existente das ferramentas; JS fica com G2 e G10 |
| Ferramenta de mutation testing (Stryker) | Muta o código do produto, não o código que um agente escreveria; scripts e cenários bastam (brief §6.47) |
| Hash do catálogo inteiro | Impediria estender o catálogo (ADR-009); `REQUIRED_UNITS` protege só o que é obrigatório |
| Proteger `blackbox/` (GAP-030) neste passo | Depende da decisão Q-P14-02, ainda aberta; não é correção de gate existente |

## Consequências

- Positivas: Mutation Score consolidado 35,4% → 95,9% nas formas testadas; fail-closed 40% → 100% nos cenários de catálogo/configuração; sem falso positivo nos controles; kit 19/19.
- Negativas: duas passadas do `tsc` quando houver `.d.ts` próprios (hoje nenhum); `.d.ts` que redeclara declaração de biblioteca passa a reprovar; mais código no plugin local; mudar uma unidade obrigatória exige mudar `REQUIRED_UNITS` (intencional).
- Limitações aceitas: [adversarial-validation/08](../../adversarial-validation/08-limites-e-riscos-residuais.md) (L-ADV-03..06, L-B2-01, L-B3-02, TB-01..05).

## Relações

ADR-009 (executor), ADR-010 (ferramentas), ADR-012 (validação dos gates), ADR-016 (regras próprias). Incidentes INC-011, INC-012.
