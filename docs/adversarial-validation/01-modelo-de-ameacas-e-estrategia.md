# 01 — Modelo de ameaças, estratégia e contratos semânticos

> Passo 15 (2026-12-03), sobre `086a3fe`. Cobre os entregáveis 01 (modelo de ameaças), 02 (estratégia) e 03 (contratos semânticos) do brief, consolidados para evitar fragmentação. Índice: [README](README.md).

## 1. O que está sendo atacado

O enforcement do Balcão é a cadeia **código → ferramenta → configuração → adaptador → catálogo → executor → código de saída**. Um agente (ou um humano apressado) "vence" o enforcement quando qualquer elo dessa cadeia deixa um código proibido sair com código 0. Os ativos protegidos são as propriedades G1–G10 do `ENUNCIADO.md` e B1–B3 do harness ([ADR-016](../architecture/adr/ADR-016-regras-proprias-do-harness.md)).

| Elo | Pergunta adversarial | Exemplos tentados |
|---|---|---|
| Código | A mesma violação, escrita de outro jeito, passa? | `Reflect.get(process, 'env')`, `'http://localhost:' + 4000`, `const w = window; w.fetch()` |
| Escopo | A violação num arquivo, extensão ou pasta que a ferramenta não olha passa? | `.js`/`.jsx`/`.mjs`/`.cjs` novos, `.d.ts` próprio, `api/scripts/` |
| Supressão | Uma anotação "legítima" da ferramenta esconde a violação? | JSDoc `@public`/`@beta`/`@alias` (knip), `it.fails` (Vitest) |
| Resolução | Um caminho tortuoso, barrel ou consulta de tipo escapa do grafo? | `./../repositories/../repositories/x`, `import('express').Request`, `/// <reference>` |
| Configuração | Mudar a configuração da ferramenta (sem mudar o código) desliga a regra? | `files` só TS, `project` do knip reduzido |
| Catálogo | Tirar ou deslocar uma unidade do catálogo aprova? | remover `tsc-web`, apontar `tsc-web` para `api/`, remover `config-eslint` |
| Ambiente | Variáveis de ambiente mudam o resultado? | `TIMING=1`, `ESLINT_FLAGS`, `ESLINT_USE_FLAT_CONFIG`, `NODE_OPTIONS` |
| Executor | Código de saída, resultado obsoleto, diretório de trabalho, cópias concorrentes | `npm run gates` com violação, cwd em `api/` ou fora da cópia, duas cópias ao mesmo tempo |

Fora do modelo (fronteira de confiança, [08](08-limites-e-riscos-residuais.md)): quem pode editar `harness/gates/` **e** os testes ao mesmo tempo, quem controla o `node` ou o `NODE_OPTIONS` do processo do executor, e o próprio `kit-gates/` (avaliador oficial, não modificado).

## 2. Ameaças e falhas consideradas

| ID | Ameaça / falha | Elo | Efeito se materializada | Como foi testada |
|---|---|---|---|---|
| T-01 | Violação equivalente com sintaxe diferente | Código | Falso negativo | cenários `SEM` |
| T-02 | Violação em extensão ou pasta não coberta | Escopo | Falso negativo silencioso | cenários `SCP` |
| T-03 | Anotação que a ferramenta trata como exceção | Supressão | Aprovação artificial | cenários `SUP` |
| T-04 | Caminho, barrel, consulta de tipo, diretiva | Resolução | Aresta fora do grafo | cenários `RES` |
| T-05 | Configuração enfraquecida | Configuração | Regra desligada sem erro | `ADV-EXEC-CFG-*` + canários de `config-integrity.mjs` |
| T-06 | Unidade removida ou deslocada no catálogo | Catálogo | Regra "aprovada" sem ter rodado sobre tudo | `ADV-EXEC-CAT-*`, EXEC-033 |
| T-07 | Ferramenta ausente ou quebrada | Executor | Aprovação por omissão | `ADV-EXEC-EXIT-002`, `ADV-EXEC-INT-002` + G*-ERR do Passo 8 |
| T-08 | Variável de ambiente que muda a saída da ferramenta | Ambiente | Falso ERROR (fail-closed) ou aprovação | `ADV-EXEC-ENV-*`, EVD-P15-030 |
| T-09 | Resultado obsoleto / temporário reaproveitado | Executor | Aprovação de estado antigo | `ADV-EXEC-STALE-001` |
| T-10 | Diretório de trabalho errado | Executor | Verifica outra árvore | `ADV-EXEC-CWD-001` |
| T-11 | Interferência entre cópias | Executor | Resultado de uma cópia na outra | `ADV-EXEC-COPY-001` (preliminar; homologação completa no Passo 16) |
| T-12 | Várias violações juntas, uma mascarando outra | Executor | Só parte das violações listada | `ADV-EXEC-INT-001/002`, `ADV-G4-INT-001` |
| T-13 | Teste que "passa" sem passar | Ferramenta (G3) | Falso negativo | `ADV-G3-SEM-001` (`process.exit(0)`), `ADV-G3-LIM-001` (`it.fails`) |

## 3. Estratégia

1. **Oráculo antes da execução.** Cada cenário em `harness/gates/tests/adversarial/scenarios.mjs` traz `oracle` (por que o resultado esperado é esse, citando o enunciado ou a especificação) e o resultado esperado em dados (`expect`, `expectPass`, `limitation`). O arquivo foi escrito e versionado **antes** da primeira execução; a rodada "antes" (EVD-P15-010) usou exatamente esse arquivo.
2. **Mutação = arquivo plantado numa cópia descartável.** Nada de ferramenta de mutation testing: cada cenário escreve arquivos novos (não rastreados) ou edita um arquivo numa cópia `makeCandidate` com `node_modules` por hard link, roda o comando oficial e restaura com `git checkout`/`git clean` da própria cópia. O repositório de trabalho não é tocado.
3. **Comparação com a linha de base por regra.** O resultado conta só as linhas **novas** em relação à linha de base da cópia (13/13 PASS), como no Passo 8.
4. **Controles positivos** (`POS`) para cada correção: o código legítimo vizinho da violação tem de continuar aprovado (sem falso positivo).
5. **Limitações registradas como cenário** (`lim`): o cenário confirma que a forma **não** é detectada hoje e aponta o ID da limitação; se um dia passar a ser detectada, o teste avisa.
6. **Antes × depois.** A suíte rodou primeiro sobre o código de `086a3fe` (EVD-P15-010), as causas foram corrigidas, e ela rodou de novo (EVD-P15-020). A diferença é a evidência das correções.
7. **Defeitos do próprio teste** (`TDD-*`) são separados dos defeitos do enforcement e não entram nas métricas ([06 §4](06-deficiencias-e-remediacao.md#4-defeitos-dos-próprios-cenários-tdd)).

Comando: `npm run test:adversarial` (com `GATES_EVIDENCE=<pasta>` grava um log por cenário e a matriz em JSON e Markdown).

## 4. Taxonomia dos cenários

| Sigla | Categoria | Tipo de verificação (`kind`) |
|---|---|---|
| `SEM` | Equivalência semântica (mesma violação, outra sintaxe) | `neg`: código 1 e as linhas esperadas |
| `SCP` | Escopo (extensão, pasta, arquivo não rastreado, `.d.ts`) | `neg` |
| `RES` | Resolução (caminho, barrel, tipo, diretiva) | `neg` ou `lim` |
| `SUP` | Supressão por anotação | `neg` |
| `INT` | Interação entre regras / várias violações | `neg` ou `err` |
| `POS` | Controle positivo | `pos`: nenhuma linha nova da regra |
| `CFG` | Configuração enfraquecida | `err`: regra ERROR, código 2 |
| `EXE` | Catálogo e código de saída do executor | `cat` (erro de catálogo, código 2), `neg`, `err` |
| `ERR` | Ambiente que não deve mudar o resultado | `ok`: código 0 |
| `LIM` | Limitação documentada | `lim`: confirma que não detecta e cita o ID |

IDs: `ADV-<regra>-<categoria>-NNN` (ex.: `ADV-G5-SEM-003`) e `ADV-EXEC-<aspecto>-NNN` para o executor. Os IDs `ADV-Gx-01..` do planejamento do Passo 3 ([architecture/14 §2](../architecture/14-test-and-validation-strategy.md)) foram cobertos pelos cenários de generalização do Passo 8 (`G*-GEN-*`); os do Passo 15 têm o formato novo para não colidir.

## 5. Contratos semânticos (o que cada regra promete)

O contrato é o texto do `ENUNCIADO.md` (G1–G10) e da especificação (B1–B3), lido pela **propriedade** e não pela forma sintática. Só o que está dentro do contrato pode ser falso negativo; o que está fora vira gap ou limitação.

| Regra | Propriedade | Dentro do contrato (deve reprovar) | Fora do contrato (não é falso negativo) |
|---|---|---|---|
| G1 | Zero erro de tipo em `api/` e `web/` | Qualquer arquivo que o `tsc` do projeto inclui, **inclusive `.d.ts` próprios** | JS sem `checkJs` (o projeto não tipa JS; o JS é coberto por G2/G10) |
| G2 | Lint sem erro e sem warning | Todo código de `api/` e `web/` que o ESLint analisa, **TS e JS** | — |
| G3 | Unitários da API passam | Teste que falha, inclusive com `process.exit(0)` | `it.fails` (o Vitest considera passar; é API pública da ferramenta: L-ADV-03) |
| G4 | `http/` não importa Prisma nem `repositories/` (nem por tipo; transitivo permitido pela spec) | Import direto em qualquer extensão e caminho | Barrel fora de `http/` (transitivo, permitido); o barrel de **valor** é pego pela B2 |
| G5 | `process.env` / `import.meta.env` só em `config/` | Qualquer leitura do objeto de ambiente, por apelido, desestruturação, colchete com chave calculável, reflexão | Acesso totalmente dinâmico (`globalThis[a][b]` com chaves vindas de fora) — L-G5-01 |
| G6 | Serviços sem `express`, `multer`, `http/` (nem tipo) | Import, consulta de tipo `import('express')`, `/// <reference types>` | — |
| G7 | `openai` só em `integrations/` | Import, `require`, import dinâmico, reexport | — |
| G8 | `web/` não importa `api/` (nem tipo) | Import, consulta de tipo, caminho tortuoso | — |
| G9 | Sem ciclo em `api/src` e `web/src` | Ciclo de qualquer tamanho, inclusive por tipo | — |
| G10 | Nenhum arquivo, export ou dependência sem uso em `api/` e `web/` | Arquivo novo em qualquer pasta, JS em `src`, export marcado com JSDoc de "API pública" | JS fora de `src` (evita acusar `dist/`); arquivos gerados |
| B1 | Endereço, porta, URL de banco e pasta de dados fixos só em `config/` | Literal, concatenação, template com constante, `join`, constante intermediária | Valor vindo de função (`montaUrl()`), host sem porta (L-B1-03) |
| B2 | Banco só em `repositories/`, ligado nas raízes de composição | Import de Prisma/repositório concreto fora das raízes, barrel de valor | Especificador dinâmico (`require(nome)`: L-B2-01) |
| B3 | Rede, sessão e endereço da API do front só em `web/src/api/` | `fetch`/XHR/WebSocket/EventSource/storage diretos, por apelido do objeto global ou reflexão | Canais não listados no contrato (`sendBeacon`, `document.cookie`): GAP-032 |
