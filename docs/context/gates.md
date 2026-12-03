# Contexto dos gates: como evitar e como corrigir

> Nível 2. Para quem vai mexer em código coberto por uma regra, recebeu uma linha `<regra> <arquivo>` ou um `ERROR`, ou precisa mexer numa ferramenta de gate. A semântica completa de cada regra (escopo exato, exemplos, limitações) está em `docs/specifications/gates/<ID>.md`: comece pela seção "Implementação efetiva" (G1–G10) ou §0 e §7 (B1–B3); as seções "Planejamento original", "planejado" e "Violações atuais" são histórico. O que vale de fato é a configuração executada ([README §3](README.md#3-fontes-canônicas)).

## 1. Antes de escrever: matriz preventiva

| Gate | Propriedade protegida | Não faça | Faça | Ferramenta (unidade) | Especificação |
|---|---|---|---|---|---|
| G1 | Zero erro de tipo em `api/` e `web/` | `any` para calar o compilador (vira G2); tipo inventado que não bate com o dado | Tipar com `domain/`, os tipos dos repositórios ou de `web/src/api/`; `unknown` + checagem | `tsc` (`tsc-api`, `tsc-web`; inclui as declarações d.ts próprias) | [G1](../specifications/gates/G1.md) |
| G2 | Lint sem erro nem warning; sem `any` explícito, variável/import/parâmetro sem uso, nem supressão | `any`, `// eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, prefixo `_` para esconder variável sem uso | Remover o que sobra; `catch (err)` + `errorMessage(err)`/`err instanceof Error` | ESLint + typescript-eslint (`eslint`, `config-eslint`) | [G2](../specifications/gates/G2.md) |
| G3 | Unitários `api/src/**/*.test.ts` rodam e passam | `.only`; apagar ou afrouxar teste que falhou; mover teste para fora de `api/src` | Corrigir o código (ou o teste, se o comportamento esperado mudou com pedido) | Vitest (`vitest-api`) | [G3](../specifications/gates/G3.md) |
| G4 | `api/src/http/` não acessa dados | Importar `repositories/` ou `@prisma/client` numa rota, nem só tipo | Método no serviço, que usa o repositório; a rota recebe o serviço | dependency-cruiser `g4-http-sem-dados` | [G4](../specifications/gates/G4.md) |
| G5 | Ambiente lido só em `config/` | `process.env.X` fora de `api/src/config/`; `import.meta.env` fora de `web/src/config/` (inclusive desestruturação, colchetes, alias) | Chave em `config/runtime.ts`, `config/env.ts` ou `web/src/config/env.ts` e import dela | ESLint `balcao/g5-env-access` | [G5](../specifications/gates/G5.md) |
| G6 | Serviço não conhece HTTP | `import { Request } from 'express'` (nem `import type`), `multer`, `HttpError` de `http/` num serviço | Tipo próprio de entrada (ex.: `IncomingFile` em `attachment-service.ts`); `DomainError`; a rota converte | dependency-cruiser `g6-servicos-sem-http` | [G6](../specifications/gates/G6.md) |
| G7 | SDK `openai` isolado | `import OpenAI from 'openai'` fora de `api/src/integrations/` | Função em `integrations/ai-client.ts` | dependency-cruiser `g7-openai-isolado` | [G7](../specifications/gates/G7.md) |
| G8 | Front independente da API | Importar arquivo de `api/` em `web/` (nem tipo, nem reexportação) | Copiar o tipo para `web/src/api/` | dependency-cruiser `g8-front-sem-api` | [G8](../specifications/gates/G8.md) |
| G9 | Sem ciclo de import | `a → b → a`, inclusive só de tipo (ex.: serviço importando `composition.ts`) | Extrair o compartilhado para um terceiro módulo (`domain/`, `utils/`) | dependency-cruiser `g9-sem-ciclos` | [G9](../specifications/gates/G9.md) |
| G10 | Nada sem uso em `api/` e `web/` | Arquivo novo que ninguém importa; `export` que só o próprio arquivo usa (OC-P9-01); dependência declarada e não usada | Exportar só o que tem consumidor; ligar o arquivo novo onde é usado; remover dependência sem uso (com pedido) | knip (`knip-api`, `knip-web`, `knip-tags`, `config-knip`) | [G10](../specifications/gates/G10.md) |
| B1 | Nenhum valor de instância fixo fora de `config/` (motivo: GAP-001, a pista "o Balcão acha que é a única cópia") | `'http://localhost:4000'`, `5432`, `postgresql://…`, `'/tmp/balcao/uploads'` em código | Ler de `serverConfig`, `uploadConfig`, `env.CORS_ORIGIN`, `API_URL`; valor novo entra na `config/` | ESLint `balcao/b1-valor-de-instancia-fixo` | [B1](../specifications/gates/B1.md) |
| B2 | Banco só por `repositories/`, ligados nas raízes de composição (GAP-002/003) | `new PrismaClient()` fora de `repositories/prisma.ts`; job ou serviço importando `@prisma/client` em runtime; serviço importando a instância `xRepository`; qualquer um fora de `repositories/` importando `repositories/prisma.ts` | Método no repositório; ligar em `composition.ts` ou na entrada do job; serviço recebe pelo construtor e importa só a interface | dependency-cruiser `b2-*` (exige `tsPreCompilationDeps: 'specify'`) | [B2](../specifications/gates/B2.md) |
| B3 | Rede e sessão do front só em `web/src/api/` (GAP-004) | `fetch`, `window.fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, axios e afins, `localStorage`, `sessionStorage` ou `API_URL` numa página, componente ou utilitário | Função em `web/src/api/` (ex.: `downloadAttachment`) chamada pela página | ESLint `balcao/b3-rede-fora-da-camada-api` | [B3](../specifications/gates/B3.md) |

Exemplos corretos: [padroes.md](padroes.md). Exemplos **inválidos de propósito** (não copie): `kit-gates/violacoes/` e `harness/violacoes/` (arquivos `.modelo`).

Exceções: só as que a própria regra define (`config/` em G5 e B1; `web/src/api/` e `web/src/config/` em B3; `repositories/`, `composition.ts` e `jobs/*.ts` em B2). Não existe exceção por arquivo, por comentário ou por lista de ignorados, e o executor confere isso a cada execução (`config-*`).

O hook de pre-commit roda G1, G2, G4–G9 e B1–B3 na árvore de trabalho; G3 e G10 ficam para `npm run gates` antes de concluir ([ADR-011](../architecture/adr/ADR-011-hook-pre-commit.md)).

## 2. Lendo o resultado

A saída tem quatro partes: `Execução` (uma linha por unidade), `Diagnósticos` (só das unidades que não aprovaram, com `arquivo:linha:coluna` e a mensagem original da ferramenta), `Regras` (estado por regra) e, no fim, `Violações (n)`, uma linha `<regra> <arquivo> [detalhe]` por violação.

| Estado | Significa | Faça |
|---|---|---|
| `PASS` | A regra rodou e não achou nada | Siga |
| `FAIL` | Violação no código (código 1) | Corrija a causa (§3) |
| `ERROR` | A ferramenta ou a configuração falhou, ou a configuração foi enfraquecida (código 2) | Leia a causa e a saída original em `Diagnósticos`; **não é aprovação** e não é violação do seu código |
| `BLOCKED` | Ferramenta não instalada nesta cópia (código 2) | `npm run up` (ou `npm ci` na raiz, `api/`, `web/`) |
| `NOT RUN` | Execução interrompida antes da unidade | Rode de novo |
| `NOT IMPLEMENTED` | Regra no catálogo sem implementação (não ocorre hoje) | Não declare conformidade; relate |
| `SKIPPED` | Fora do `--only` | Rode sem `--only` antes de concluir |

Códigos: 0 aprovado · 1 violações · 2 erro ou incompleto · 130/143 interrompido. `PARCIAL` no cabeçalho = execução com `--only`, que nunca vale como validação final. Uma unidade compartilhada (ex.: `eslint` cobre G2, G5, B1, B3) pode reprovar só por uma regra; as outras aparecem `PASS` se não tiverem achados (DEC-P11-01).

## 3. Protocolo de correção

1. Ache a regra (`G4`, `B2`…) e o arquivo na lista final; o local exato e a mensagem estão em `Diagnósticos`.
2. Abra `docs/specifications/gates/<ID>.md` e a linha da regra na §1 acima.
3. Entenda a propriedade protegida e por que o seu código a viola (não só a mensagem).
4. Aplique a alternativa da coluna "Faça". Muitas vezes a correção muda a camada do código (ex.: consulta sai da rota e vai para serviço + repositório).
5. Rode a regra de novo (`npm run gates -- --only <ID>`) e depois a execução integral: mover código de lugar costuma acender G9 ou G10.
6. Falso positivo suspeito? Reduza a um exemplo mínimo, confira a especificação (seções de limites e exemplos válidos) e **relate**, com o exemplo. Não mude a configuração para passar.
7. Não conseguiu corrigir sem mudar comportamento da API ou uma regra? Pare e relate o conflito.

Uma linha a mais `G10 <arquivo novo>` junto da violação principal é normal: o arquivo novo ainda não tem consumidor.

Todas as regras valem também para arquivos JS (extensões js, jsx, mjs e cjs), declarações d.ts próprias e pastas novas (Passo 15): trocar a extensão ou mover o arquivo para uma pasta nova não tira o código da análise.

## 4. Política de não enfraquecimento

Nunca, para o código passar: comentário de supressão (nem funciona: `noInlineConfig`, e o próprio comentário vira G2), `ignores`/`exclude`/`--ignore-pattern`, rebaixar regra para `warn` ou `off`, mudar escopo ou exceção, tirar regra ou unidade do catálogo (`harness/gates/registry.mjs`, `REQUIRED_OWN_RULES` e `REQUIRED_UNITS` em `harness/gates/lib/catalog.mjs`), tag JSDoc `@public`/`@beta`/`@alias` (esconde export sem uso do knip; vira G10), mudar o hook, usar `--no-verify`, mover arquivo para fora das pastas analisadas, ou remover funcionalidade. O executor detecta boa parte disso e devolve `ERROR` (código 2), nunca aprovação.

## 5. Mudar uma ferramenta de gate (só com motivo e pedido)

Mudança em `eslint.config.mjs`, `.dependency-cruiser.cjs`, `api/knip.json`, `web/knip.json`, `api/tsconfig.json`, `web/tsconfig.json`, `api/vitest.config.mts`, `harness/gates/**` ou versão de ferramenta é **mudança semântica de gate**: precisa de justificativa registrada (ADR se mudar uma decisão) e, antes de concluir:

1. `npm run gates` (código 0);
2. `npm run test:gates`, `npm run test:mandatory`, `npm run test:adversarial` e, se tocar B1–B3, `npm run test:custom` e `npm run gates:exemplos`;
3. `bash kit-gates/verificar.sh . "npm run gates"` com `git status` limpo: 19/19 `barrada`. Configuração aceita sem erro não prova que a regra continua ligada (OC-P8-04).

Regra nova: [gates/07](../gates/07-gate-extension-guide.md) e [ADR-016](../architecture/adr/ADR-016-regras-proprias-do-harness.md).
