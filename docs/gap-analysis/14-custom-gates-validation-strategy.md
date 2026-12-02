# 14 — Estratégia de Validação das Regras Próprias (6.38–6.41)

> Cenários **planejados**; nenhum foi executado como teste do gate (o gate não existe). IDs por regra nas specs ([B1 §5](../specifications/gates/B1.md#5-cenários-de-validação-planejados--não-executados), [B2 §5](../specifications/gates/B2.md#5-cenários-planejados), [B3 §5](../specifications/gates/B3.md#5-cenários-planejados)).

## 1. Onde cada cenário roda

| Tipo | Mecanismo (Passo 11) | Por quê |
|---|---|---|
| POS, NEG, GEN, ERR, RST | Extensão da suíte `test:mandatory` (ou suíte irmã `test:custom`) com o mesmo motor de cenários do Passo 8: cópia descartável, comando oficial, comparação com a linha de base, `apply()` que falha se a edição não muda o arquivo (OC-P8-06) | Mesmo critério das regras obrigatórias; cenários **plantam os próprios alvos** (lição OC-P9-02) |
| Exemplo versionado (critério do brief) | `harness/violacoes/B<n>-*/` no formato do kit + `harness/validation/run-suite.mjs` (ADR-012) que copia `kit-gates/verificar.sh` **sem alterá-lo** para uma pasta temporária ao lado dos exemplos | Mesmo juiz do avaliador; kit intocado |
| COP (cópias) | `copies.test.mjs` (Passo 7) estendido: duas cópias rodando `npm run gates` ao mesmo tempo com uma violação B<n> só numa delas | Independência |
| Regressão | `npm run gates` integral, `test:gates`, `test:mandatory`, **kit oficial** (configs mudam), unitários, caixa-preta nas 2 cópias, `test:env`, `test:isolation` | Preservar G1–G10 e o comportamento |

## 2. Matriz consolidada (12.16)

| Regra | Teste positivo | Teste negativo | Generalização | Validação adversarial (Passo 15) |
|---|---|---|---|---|
| B1 | código atual; porta interpolada; literal em `config/`; URL relativa (POS-001..004) | URL fixa no front; CORS fixo; `listen(4000)`; `/tmp`; `postgresql://` (NEG-001..005) | pasta nova, `127.0.0.1`, `[::1]`, host não local, template, `.tsx`, teste, `{port}` (GEN-001..006) | `` `${4000}` ``, concatenação, constante reexportada, comentário (não acusa), `eslint-disable` sem efeito |
| B2 | após remediação; interface; `import type` do Prisma; job novo com repositório (POS-001..004) | job com `PrismaClient`; serviço com repositório concreto; job com `repositories/prisma` (NEG-001..003) | `require`, `import()`, reexport, subcaminho, teste (GEN-001..005) | especificador dinâmico, raiz que repassa `prisma`, `tsPreCompilationDeps` alterado |
| B3 | após remediação; página com função da camada; `fetch` em `api/`; `createObjectURL` (POS-001..004) | página com `fetch`+`API_URL`; componente com `localStorage` (NEG-001..002) | `window/globalThis/self.fetch`, XHR/WebSocket/EventSource, `sessionStorage`, namespace de `env`, pasta nova (GEN-001..005) | acesso computado, pacote HTTP novo, função recebida por parâmetro |

Cenários por tipo (planejados): POS 12 · NEG 10 · GEN 16 · ERR 6 · COP 3 · RST 3 · REG 1 = **51** (B1 20, B2 17, B3 14). Exemplos válidos documentados: 13 (B1 5, B2 4, B3 4). Exemplos de violação versionados planejados: 6 (2 por regra; 1 por regra é o mínimo do brief).

## 3. Cenários transversais (6.40)

| Cenário | Objetivo | Esperado |
|---|---|---|
| Configuração inválida (regra com opção inexistente) | Falha operacional | ERROR, código 2, nunca PASS |
| Regra desabilitada (`off`, `warn`, `allow` ampliado, `tsPreCompilationDeps` alterado) | Aprovação silenciosa | ERROR pela integridade (`config-*`) |
| `--only B1` / `--only B2` / `--only B3` | Seleção | Só a unidade da regra roda; resumo coerente |
| Duas cópias | Independência | Violação em A não aparece em B |
| Restauração | Estado conforme | Código 0, `git status` limpo |

## 4. Adversarial (6.41)

| Regra | Cenário | Risco investigado | Esperado |
|---|---|---|---|
| B1 | Violação em pasta nova `api/src/novo/` | escopo por lista | FAIL |
| B1 | `eslint-disable-next-line` antes do literal | supressão | Comentário reportado (G2) e B1 continua acusando (`noInlineConfig`) |
| B2 | `tsPreCompilationDeps: false` | opção apaga arestas | ERROR |
| B2 | `doNotFollow`/`exclude` novos | escopo vazio | ERROR (integridade) |
| B3 | Ferramenta ausente (`node_modules` sem eslint) | erro operacional | BLOCKED/ERROR, código 2 |
| Todas | Rodar de subpasta | diretório errado | O executor resolve a raiz (contrato P7) |

Não se exige que as regras detectem o que está fora do contrato (valor montado em partes, especificador dinâmico, acesso computado).

## 5. Evidências esperadas no Passo 11

`EVD-P11-B<n>-*`: saída de `npm run gates` antes/depois de cada exemplo, `--only`, logs dos cenários, kit oficial completo, `test:mandatory`, unitários, caixa-preta A/B, ISO/OP após as remediações, diff das configs, versão das ferramentas.
