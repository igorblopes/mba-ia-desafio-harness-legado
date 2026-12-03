# 03 — Resultados por regra: obrigatórias, próprias, escopo e configuração

> Passo 15. Entregáveis 05 (gates obrigatórios), 06 (gates próprios), 07 (escopo e resolução) e 08 (integridade das configurações). Números de cada cenário em [02](02-catalogo-e-cobertura.md); evidência em `passo-15/evidencias/EVD-P15-010-antes` e `EVD-P15-020-depois` (um log por cenário). Índice: [README](README.md).

Legenda de status final da regra: **ROBUSTA** (todas as mutações dentro do contrato detectadas, sem falso positivo), **ROBUSTA COM LIMITAÇÃO** (sobrevive só forma registrada como limitação), **CORRIGIDA** (tinha deficiência confirmada, corrigida e validada neste passo).

## Resumo

| Regra | Mutações (dentro do contrato) | Antes | Depois | Controles positivos | Deficiências | Status final |
|---|---|---|---|---|---|---|
| G1 | 3 | 1 | 3 | 1/1 | DEF-ADV-04, DEF-ADV-08 | CORRIGIDA |
| G2 | 3 | 1 | 3 | 1/1 | DEF-ADV-01 | CORRIGIDA |
| G3 | 3 | 2 | 2 | — | — | ROBUSTA COM LIMITAÇÃO (L-ADV-03) |
| G4 | 2 | 2 | 2 | ADV-G4-INT-001 (G4 aprova, pelo contrato) | — | ROBUSTA (L-ADV-04 fora do contrato) |
| G5 | 10 | 0 | 10 | 1/1 | DEF-ADV-01, DEF-ADV-05 | CORRIGIDA |
| G6 | 3 | 3 | 3 | — (Passo 8) | — | ROBUSTA |
| G7 | 3 | 3 | 3 | — (Passo 8) | — | ROBUSTA |
| G8 | 2 | 1 (+1 inválida) | 2 | — (Passo 8) | — | ROBUSTA |
| G9 | 2 | 2 | 2 | — (Passo 8) | — | ROBUSTA |
| G10 | 5 | 0 | 5 | 2/2 | DEF-ADV-02, DEF-ADV-03 | CORRIGIDA |
| B1 | 6 | 0 | 6 | 1/1 | DEF-ADV-01, DEF-ADV-06 | CORRIGIDA |
| B2 | 3 | 2 | 2 | — | — | ROBUSTA COM LIMITAÇÃO (L-B2-01) |
| B3 | 4 | 0 | 4 | 1/1 | DEF-ADV-01, DEF-ADV-07 | CORRIGIDA (L-B3-02 fora do contrato) |

## G1

Tipo em `.d.ts` próprio escapava (`skipLibCheck: true` nos dois projetos). `.mts` novo já era checado (ADV-G1-SCP-003). Correção: `harness/gates/checks/tsc.mjs` (segunda passada só para os `.d.ts` próprios). Consequência a conhecer: um `.d.ts` próprio que **redeclara** algo que uma biblioteca já declara (ex.: `declare module '*.svg'` com o `vite/client`) passa a ser acusado (TS2300); é erro real do compilador que o `skipLibCheck` escondia (TDD-06). O front e a API não têm `.d.ts` próprios hoje, então a segunda passada não roda e o tempo não muda. Catálogo: sem `tsc-web` a G1 aprovava erro de tipo no front (ADV-EXEC-CAT-001) — DEF-ADV-08.

## G2

`.js`, `.jsx` novos sem lint (ADV-G2-SCP-001/002); `.cts` já era coberto (ADV-G2-SCP-003). Correção: extensões JS nos blocos do `eslint.config.mjs` e na conferência de cobertura. Controle `.js` válido aprovado.

## G3

`process.exit(0)` dentro de teste que falha: Vitest acusa o encerramento inesperado e a G3 reprova (ADV-G3-SEM-001). Pasta `__tests__` profunda e nova: reprovada (ADV-G3-SCP-001). `it.fails()` sobrevive (ADV-G3-LIM-001): é a API do Vitest para "este teste deve falhar", e o contrato da G3 ("os unitários passam") é atendido pela ferramenta. Registrada como L-ADV-03 e Q-P15-03 (barrar `it.fails`/`skip`/`todo` é a mesma decisão pendente de Q-P10-02).

## G4

Caminho com voltas e `.js` novo em `http/`: reprovados. Barrel **fora** de `http/` que reexporta repositório: a G4 aprova (a especificação permite transitivo) e a B2 acusa o barrel de valor (ADV-G4-INT-001: defesa em profundidade funcionando). Barrel só de tipo passa nas duas (L-ADV-04, fora do contrato das duas).

## G5

Pior resultado da rodada "antes": 0 de 10. Sete formas equivalentes de ler o ambiente e três extensões JS passavam. A regra passou a avaliar o **valor** (o objeto de processo ou `import.meta`) em vez de uma lista de sintaxes: chave constante, `Reflect.get`, `Object.getOwnPropertyDescriptor`, valor padrão de parâmetro, desestruturação aninhada de `globalThis`, apelido por atribuição posterior. Colchete com chave que não dá para resolver, sobre o próprio `process`, também é acusado (`chave dinâmica (pode ser env)`): prefere falso positivo explicável a falso negativo, como a especificação do Passo 3 já pedia. Controle positivo (`Reflect.get` de outro objeto, `process['cwd']`) aprovado.

## G6, G7, G8, G9 (dependency-cruiser)

Nenhuma deficiência. O `tsPreCompilationDeps: 'specify'` e o `tsConfig` fazem o grafo enxergar consulta de tipo (`import('express')`, `import('openai')`, `typeof import('../http/app')`), `/// <reference types>`, `export * from`, `require` em `.cjs`, JSON e ciclos só por tipo. O único "falso negativo" da rodada antes (ADV-G8-SEM-001) era o cenário apontando para um arquivo inexistente (TDD-01).

## G10

Duas deficiências independentes: escopo (`project` = `src`/`prisma`/`test` e só TS) e supressão (`@public`, `@beta`, `@alias` fazem o knip ignorar o export, sem nenhuma configuração). Correções: `project` amplo para TS e JS em `src`; unidade `knip-tags`. Controles: JSDoc comum (`@param`, `@returns`, `@deprecated`) não é acusado; `web/dist` com `.js` gerado não vira "arquivo sem uso" (ADV-G10-POS-002).

## B1

As duas limitações registradas no Passo 11 (L-B1-01 concatenação, L-B1-02 constante) foram testadas e corrigidas, junto com template com constante, `join` e URL de banco montada. Controle positivo: concatenação com valor da configuração, número que não é porta e `join` sem porta continuam aprovados.

## B2

Job `.cjs` com `require("@prisma/client")` e barrel de valor: reprovados. `import()` com especificador em variável sobrevive (L-B2-01, limitação conhecida da análise estática).

## B3

Apelido de `window`/`globalThis` (inclusive encadeado) e `Reflect.get(window, 'localStorage')` passavam (L-B3-01); corrigidos. `.jsx` passava (DEF-ADV-01). `navigator.sendBeacon` e `document.cookie` continuam passando: o contrato de B3 enumera `fetch`, XHR, WebSocket, EventSource, storage e pacotes HTTP, então isso não é falso negativo e sim gap (GAP-032).

## Escopo e resolução (entregável 07)

| Pergunta | Resultado |
|---|---|
| Arquivo novo não rastreado é analisado? | Sim, todas as regras (todos os cenários plantam arquivos não rastreados) |
| Pasta nova? | Sim depois de DEF-ADV-02 (G10) e DEF-ADV-01 (ESLint, sondas em `nova-pasta/`) |
| Extensões `.mts/.cts/.js/.jsx/.mjs/.cjs`? | TS: sim em todas. JS: dependency-cruiser sim; ESLint e knip só depois das correções; tsc não (L-ADV-05) |
| `.d.ts` próprio? | Só depois de DEF-ADV-04 |
| Caminho com voltas, JSON, consulta de tipo, diretiva? | Sim (dependency-cruiser) |
| Barrel / reexport? | `export *` de pacote proibido: sim (G7). Barrel de repositório: B2 (valor), L-ADV-04 (tipo) |
| Exceções autorizadas (`config/`, `api/`, raízes de composição) | Continuam aceitas: baseline 13/13 PASS e controles positivos |

## Integridade das configurações (entregável 08)

| Ataque | Antes | Depois |
|---|---|---|
| Bloco da G5 de volta a só TypeScript (ADV-EXEC-CFG-001) | Não se aplicava (o bloco já era só TS: era o DEF-ADV-01) | `config-eslint` acusa a sonda `.js/.mjs/.cjs` não coberta → G2, G5, B1, B3 ERROR, código 2 |
| `project` do knip de volta a `src`/`prisma`/`test` (ADV-EXEC-CFG-002) | Idem (era o DEF-ADV-02) | `config-knip` acusa → G10 ERROR, código 2 |
| Remover a unidade de integridade `config-eslint` (ADV-EXEC-CAT-002) | Código 0 (integridade sumia sem aviso) | `ERRO [catálogo]`, código 2 |
| Ferramenta ausente (ADV-EXEC-EXIT-002, ADV-EXEC-INT-002) | Código 2 | Código 2 |
| Configurações inválidas, `exclude`, `ignore*`, severidade rebaixada | Cobertos desde os Passos 8 e 11 (G*-ERR, CFG-01..08) | Sem mudança; canários novos para JS |
