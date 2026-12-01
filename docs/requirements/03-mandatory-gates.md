# 03 — Gates Obrigatórios (G1–G10) e Gates Próprios

> Origem: `§R2`, `§CA-GAT`, `§FLX-5..8` do [`ENUNCIADO.md`](../../ENUNCIADO.md) e [`kit-gates/README.md`](../../kit-gates/README.md). IDs de catálogo em [02](02-requirements-catalog.md). Questões em [06](06-open-questions.md). Riscos em [07](07-risk-register.md).
>
> **Nenhuma ferramenta é escolhida neste documento.** O brief diz "as ferramentas são escolha sua" (`§R2`). Aqui se define apenas o comportamento a ser garantido.

## 1. Regras transversais a todas as invariantes

Estas regras valem para G1–G10 e são repetidas aqui para não serem perdidas na leitura individual:

| # | Regra | Origem |
|---|---|---|
| T1 | Todas as dez invariantes são obrigatórias. | `§R2` |
| T2 | O código de hoje viola várias; na `main`, os gates passam **porque as violações foram corrigidas, não escondidas**. | `§R2` |
| T3 | Comentário de supressão ou arquivo excluído da verificação **não vale**. A única exceção aceita é a que define a própria regra (ex.: `api/src/config/` na G5). | `§R2`, `§CA-GAT` |
| T4 | Saída: uma linha por violação, com ID e arquivo; o comando roda tudo antes de sair e termina com código ≠ 0 se algo falhar. | `§R2` |
| T5 | O avaliador planta violações **diferentes** das do kit ("outros nomes e outras formas de escrever o mesmo erro"), **sempre em arquivos novos dentro das pastas fixas**; a de dependência acrescenta uma dependência a um `package.json`. | `§R2`, `§FLX-5` |
| T6 | Como quase toda violação também cria um arquivo sem uso (G10), as rodadas citam mais de uma regra; isso é esperado. O kit alerta se um arquivo for ligado a mais de 4 regras. | `§FLX-5`, `KIT` |
| T7 | Gate que varre o repositório deve se restringir às pastas das regras e não ler `kit-gates/`. | `KIT` |
| T8 | Uma opção errada de configuração pode desligar uma regra sem aviso; o kit deve ser rodado de novo sempre que a configuração de uma ferramenta mudar. | `§DICAS` |
| T9 | G6 e G8 contam também imports só de tipo; "como cada ferramenta trata esse caso não é abordado no módulo, e descobrir faz parte do desafio". | `§R2` |

**Resultado esperado diante de qualquer violação** (aplica-se a todas as regras abaixo): o comando de gates continua executando as demais verificações, imprime na lista final uma linha `G<n> <arquivo>` (e, para dependência, o nome da dependência) e sai com código ≠ 0. No hook (G1 e G2, no mínimo), o commit é bloqueado.

**Critério geral de efetividade:** uma regra só é considerada efetiva quando há evidência de que (a) passa no código correto da `main` (sem falso positivo) e (b) falha em cada violação plantada do kit **e** em variações adversariais da mesma regra (sem falso negativo). A existência de configuração não é evidência.

---

## 2. Análise individual das invariantes

<a id="g1"></a>
## G1 — Zero erro de tipo (RT-01)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "Zero erro de tipo em `api/` e em `web/`." |
| **Interpretação** | A verificação de tipos estrita (conforme a configuração TypeScript do projeto) não pode reportar nenhum erro em nenhum arquivo TypeScript pertencente a `api/` e `web/`. |
| **Objetivo** | Garantir que o código compila; base para refatorações seguras feitas por agentes. |
| **Problema prevenido** | Agentes introduzindo código que não compila ou "contornando" tipos (o `CLAUDE.md` atual chega a recomendar `any` em handler). |
| **Escopo** | `api/` e `web/` (literalmente as pastas inteiras). A violação do avaliador será sempre um **arquivo novo** nas pastas fixas. |
| **Permitido** | Código que tipa corretamente; exceções de tipos legítimas expressas no próprio código (casts explícitos não são proibidos por G1, mas `any` explícito é barrado por G2). |
| **Proibido** | Qualquer erro do type checker; `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck` (T3/RT-05); excluir arquivos do type check (RT-06). |
| **Exceções autorizadas** | Nenhuma explícita. |
| **Exemplos de conformidade** | `export function contarPendentes(c: string[]): number { return c.length }` |
| **Exemplos de violação** | Kit: retorno `string` em função `number` (`api/src/services/contagem-pendentes.ts`); rótulo `string` em função `number` no front (`web/src/rotulo-vazio.ts`). Hook (`§FLX-7`): `export const total: number = 'muitos'`. Variações a considerar: atribuição incompatível, propriedade inexistente, argumento faltante, erro em `.tsx`, erro em arquivo de teste. |
| **Resultado esperado** | Linha `G1 <arquivo>` por arquivo com erro; código ≠ 0; commit bloqueado pelo hook. |
| **Critério de efetividade** | Kit `G01-a`/`G01-b` → `barrada`; arquivo novo em **qualquer** pasta fixa de `api/src` e em `web/src` (inclusive `.tsx` e arquivo não importado por ninguém) gera a linha `G1`. |
| **Lacunas / ambiguidades** | [Q-03](06-open-questions.md#q-03): "em `api/`" inclui `api/prisma/seed.ts`, `api/test/integration/`, arquivos de config (`vite.config.ts`, `vitest*.mts`)? Um arquivo novo **não importado** precisa ser verificado — a verificação não pode depender só do grafo a partir das entradas. |

<a id="g2"></a>
## G2 — Lint sem erro e sem warning (RT-02)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "Lint sem erro e sem warning em `api/` e em `web/`, acusando pelo menos variável ou import sem uso e `any` explícito." |
| **Interpretação** | Um linter configurado para `api/` e `web/` deve terminar sem erros **e sem warnings**; o conjunto de regras deve incluir, no mínimo: variável sem uso, import sem uso e `any` explícito. Warnings contam como falha. |
| **Objetivo** | Higiene de código e proibição de "fugas" de tipagem. |
| **Problema prevenido** | Código morto local, imports esquecidos, `any` usado para "não travar a entrega". |
| **Escopo** | `api/` e `web/`. |
| **Permitido** | Variáveis e imports usados; tipos explícitos ou `unknown`. |
| **Proibido** | Variável sem uso, import sem uso, `any` explícito (em parâmetro, retorno, genérico, cast `as any`, etc.); qualquer outra regra configurada; `eslint-disable` e equivalentes (RT-05). |
| **Exceções autorizadas** | Nenhuma explícita. |
| **Exemplos de conformidade** | `export function normalizarTexto(valor: unknown): string { … }` |
| **Exemplos de violação** | Kit: variável `quantidade` sem uso (`soma-prazos.ts`); parâmetro `any` (`normaliza-texto.ts`); `import { useState }` sem uso no front (`titulo-pagina.ts`). Hook (`§FLX-7`): `const sobra = 1` sem uso. Variações: `as any`, `Array<any>`, `Record<string, any>`, import só de tipo sem uso, parâmetro de callback sem uso, variável desestruturada sem uso. |
| **Resultado esperado** | Linha `G2 <arquivo>`; código ≠ 0; commit bloqueado. |
| **Critério de efetividade** | Kit `G02-a/b/c` → `barrada`; um warning (não só erro) também falha; variações acima falham em `api/src` e `web/src`. |
| **Lacunas / ambiguidades** | [Q-04](06-open-questions.md#q-04): escopo fora de `src` (configs, testes de integração, seed). Uma regra configurada como "warning" pode passar despercebida se o comando não tratar warning como falha (ver [R-04](07-risk-register.md)). |

<a id="g3"></a>
## G3 — Testes unitários da API passam (RT-03)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "Os testes unitários da API (`api/src/**/*.test.ts`) rodam e passam." |
| **Interpretação** | Todos os arquivos que casam com `api/src/**/*.test.ts` são executados e nenhum teste falha. |
| **Objetivo** | Proteger o comportamento das unidades durante a refatoração. |
| **Problema prevenido** | Regressões não detectadas; testes ignorados ou movidos para fora do padrão. |
| **Escopo** | `api/src/**/*.test.ts` (padrão fixo, `§NM`). Os testes unitários rodam sem banco (`§HOJE`). Testes de integração (`api/test/integration/`) estão fora (`§FE`). |
| **Permitido** | Novos testes no padrão; testes que passam. |
| **Proibido** | Teste falhando; excluir arquivos de teste da execução; `skip`/`only` usados para esconder falha (implícito em T2/T3 — ver [Q-31](06-open-questions.md#q-31)). |
| **Exceções autorizadas** | Nenhuma. |
| **Exemplos de conformidade** | `expect(1 + 1).toBe(2)` |
| **Exemplos de violação** | Kit: `expect(1 + 1).toBe(3)` em `api/src/services/conferencia.test.ts`. Variações: teste novo em subpasta profunda; erro lançado no topo do arquivo de teste; teste assíncrono que rejeita. |
| **Resultado esperado** | Linha `G3 <arquivo de teste>`; código ≠ 0. |
| **Critério de efetividade** | Kit `G03` → `barrada`; arquivo de teste novo em qualquer pasta fixa de `api/src` é descoberto e executado. |
| **Lacunas / ambiguidades** | A linha precisa citar o **arquivo do teste** que falhou (o kit procura `conferencia.test.ts`). Arquivo de teste vazio ou sem testes: falha ou passa? ([Q-31](06-open-questions.md#q-31)). |

<a id="g4"></a>
## G4 — Camada HTTP não acessa dados (RA-01)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "Nada em `api/src/http/` importa `@prisma/client` nem qualquer módulo de `api/src/repositories/`." |
| **Interpretação** | Nenhum arquivo sob `api/src/http/` (inclusive subpastas) pode ter dependência de import — de qualquer forma sintática — para o pacote `@prisma/client` (e seus subcaminhos) ou para qualquer arquivo sob `api/src/repositories/`. |
| **Objetivo** | Impor a separação http → services → repositories. |
| **Problema prevenido** | "Rota falando direto com o banco" (`§INTRO`). |
| **Escopo** | Arquivos de origem: `api/src/http/**`. Destinos proibidos: `@prisma/client`, `api/src/repositories/**`. |
| **Permitido** | `http` importar `services`, `domain`, `config` (respeitadas as demais regras). |
| **Proibido** | `import … from '@prisma/client'`; `import … from '../repositories/x'`; formas equivalentes. |
| **Exceções autorizadas** | Nenhuma. |
| **Exemplos de conformidade** | Rota chama `ticketService.listar()`. |
| **Exemplos de violação** | Kit: `import { PrismaClient } from '@prisma/client'` em `api/src/http/contagem-chamados.ts`; `import { buscarRapido } from '../repositories/busca-rapida'` em `api/src/http/busca-rapida-rota.ts`. Variações adversariais: `import type { Ticket } from '@prisma/client'`; `export { x } from '../repositories/y'` (re-export); `import * as r from '../repositories'`; `await import('../repositories/x')`; `require('@prisma/client')`; caminho com `./../`; arquivo em subpasta `http/routes/sub/`; subcaminho `@prisma/client/runtime`. |
| **Resultado esperado** | Linha `G4 <arquivo em http/>`; código ≠ 0. |
| **Critério de efetividade** | Kit `G04-a/b` → `barrada`; variações acima barradas; rotas atuais refatoradas passam. |
| **Lacunas / ambiguidades** | [Q-08](06-open-questions.md#q-08): o texto não diz "inclusive imports só de tipo" (G6/G8 dizem). A redação "Nada… importa" sugere que qualquer import conta. Recomendação: tratar import de tipo como violação. |

<a id="g5"></a>
## G5 — Leitura de ambiente centralizada (RA-02)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "Em `api/src/`, `process.env` só aparece em `api/src/config/`. Em `web/src/`, `import.meta.env` só aparece em `web/src/config/`." |
| **Interpretação** | Qualquer acesso a `process.env` em `api/src/` fora de `api/src/config/**`, ou a `import.meta.env` em `web/src/` fora de `web/src/config/**`, é violação. |
| **Objetivo** | Uma fonte única e tipada de configuração por aplicação. |
| **Problema prevenido** | "Variável de ambiente lida em qualquer lugar" (`§INTRO`); configuração inconsistente entre cópias. |
| **Escopo** | `api/src/**` exceto `api/src/config/**`; `web/src/**` exceto `web/src/config/**`. **Exceção definida pela regra:** as próprias pastas `config/`. |
| **Permitido** | Ler `process.env` em `api/src/config/` e `import.meta.env` em `web/src/config/`; demais módulos importam a configuração. |
| **Proibido** | `process.env.X`, `process.env['X']`, `const { X } = process.env`, `import.meta.env.VITE_X`, `import.meta.env['VITE_X']` fora de `config/`. |
| **Exceções autorizadas** | `api/src/config/` e `web/src/config/` (esta última ainda não existe; pode ser criada — `§NM` permite criar pastas). |
| **Exemplos de conformidade** | `import { env } from '../config/env'`. |
| **Exemplos de violação** | Kit: `process.env.AI_MODE` em `api/src/services/modo-ia.ts`; `import.meta.env.VITE_API_URL` em `web/src/url-api.ts`. Variações: acesso por colchetes; desestruturação; `const e = process.env`; `globalThis.process.env`; `const { env } = process` (ver [Q-09](06-open-questions.md#q-09)); uso em `.tsx`. |
| **Resultado esperado** | Linha `G5 <arquivo>`; código ≠ 0. |
| **Critério de efetividade** | Kit `G05-a/b` → `barrada`; variações barradas; arquivos em `config/` não acusados. |
| **Lacunas / ambiguidades** | [Q-09](06-open-questions.md#q-09): "aparece" é textual ou semântico? Formas indiretas (`process['env']`, `const { env } = process`). Recomendação: cobrir pelo menos as formas sintáticas listadas. |

<a id="g6"></a>
## G6 — Serviços independentes de HTTP (RA-03)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "Nada em `api/src/services/` importa `express`, `multer` ou qualquer módulo de `api/src/http/`, inclusive imports só de tipo." |
| **Interpretação** | Nenhum arquivo sob `api/src/services/**` pode importar `express`, `multer` (e subcaminhos/`@types` correspondentes via import) ou qualquer arquivo sob `api/src/http/**`, **incluindo `import type` e especificadores `type` inline**. |
| **Objetivo** | Regras de negócio desacopladas do transporte. |
| **Problema prevenido** | "Serviço que conhece o Express" (`§INTRO`). |
| **Escopo** | Origem: `api/src/services/**` (inclui `*.test.ts` dessa pasta). Destinos: `express`, `multer`, `api/src/http/**`. |
| **Permitido** | Serviços importarem `domain`, `repositories`, `integrations`, `config`; tipos próprios de domínio. |
| **Proibido** | `import type { Request } from 'express'`; `import { type Request } from 'express'`; `import { ErroEspecial } from '../http/erro-especial'`; re-export; import dinâmico; `require`. |
| **Exceções autorizadas** | Nenhuma. |
| **Exemplos de conformidade** | Serviço recebe `{ userId: string }` em vez de `Request`. |
| **Exemplos de violação** | Kit: `import type { Request } from 'express'` em `usuario-da-requisicao.ts`; `import { ErroEspecial } from '../http/erro-especial'` em `falha-especial.ts`. Variações: `import { type Request }`; `import type { Multer } from 'multer'`; `typeof import('express')` em anotação de tipo (ver [Q-37](06-open-questions.md#q-37)); `import '../http/errors'`. |
| **Resultado esperado** | Linha `G6 <arquivo em services/>`; código ≠ 0. |
| **Critério de efetividade** | Kit `G06-a/b` → `barrada`; imports só de tipo (ambas as sintaxes) barrados. |
| **Lacunas / ambiguidades** | Ferramentas podem ignorar imports só de tipo por padrão (T9, [R-06](07-risk-register.md)). Tipos de erro HTTP hoje usados por serviços precisarão ser movidos (refatoração — Passo 2). |

<a id="g7"></a>
## G7 — SDK de IA isolado (RA-04)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "O pacote `openai` só é importado em `api/src/integrations/`." |
| **Interpretação** | Qualquer import do pacote `openai` (ou subcaminhos `openai/...`) fora de `api/src/integrations/**` é violação. |
| **Objetivo** | Isolar o provedor de IA atrás de uma integração (cliente real e fake). |
| **Problema prevenido** | Acoplamento das regras de negócio ao SDK do provedor. |
| **Escopo** | Todo `api/src/**` fora de `integrations/`; por extensão, `web/` (ver [Q-10](06-open-questions.md#q-10)). |
| **Permitido** | `api/src/integrations/**` importar `openai`. |
| **Proibido** | `import OpenAI from 'openai'` em `services/` e demais pastas; `import type`; subcaminhos; import dinâmico; `require`. |
| **Exceções autorizadas** | `api/src/integrations/` (definida pela regra). |
| **Exemplos de conformidade** | `services` usa uma interface de cliente de IA exportada por `integrations`. |
| **Exemplos de violação** | Kit: `import OpenAI from 'openai'` em `api/src/services/cliente-ia.ts`. Variações: `import type { ChatCompletion } from 'openai/resources'`; uso em `jobs/` ou `http/`. |
| **Resultado esperado** | Linha `G7 <arquivo>`; código ≠ 0. |
| **Critério de efetividade** | Kit `G07` → `barrada`; variações barradas. |
| **Lacunas / ambiguidades** | [Q-10](06-open-questions.md#q-10): imports só de tipo e subcaminhos contam? Recomendação: sim (redação "só é importado"). |

<a id="g8"></a>
## G8 — Front independente do código da API (RA-05)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "Nada em `web/` importa arquivos de `api/`, inclusive imports só de tipo." |
| **Interpretação** | Nenhum arquivo sob `web/` pode importar, por qualquer caminho (relativo, absoluto, alias), um arquivo localizado em `api/`, inclusive imports só de tipo. |
| **Objetivo** | Front e API como unidades independentes; contrato via HTTP. |
| **Problema prevenido** | Acoplamento de build entre aplicações; vazamento de código de servidor no bundle. |
| **Escopo** | Origem: `web/**` (literalmente, não só `web/src`). Destino: `api/**`. |
| **Permitido** | Tipos duplicados/definidos no front; consumo da API por HTTP. |
| **Proibido** | `import type { X } from '../../api/src/domain/x'`; alias apontando para `api/`; re-export. |
| **Exceções autorizadas** | Nenhuma. |
| **Exemplos de conformidade** | `web/src/types/ticket.ts` próprio. |
| **Exemplos de violação** | Kit: `import type { ItemCompartilhado } from '../../api/src/domain/item-compartilhado'` em `web/src/id-do-item.ts`. Variações: import de valor; `export * from '../../api/...'`; alias configurado no bundler/tsconfig. |
| **Resultado esperado** | Linha `G8 <arquivo em web/>`; código ≠ 0. |
| **Critério de efetividade** | Kit `G08` → `barrada`; import só de tipo barrado. |
| **Lacunas / ambiguidades** | [Q-11](06-open-questions.md#q-11): escopo "web/" inclui `web/vite.config.ts`? Alias. |

<a id="g9"></a>
## G9 — Sem ciclos de import (RA-06)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "Nenhum import circular em `api/src/` nem em `web/src/`." |
| **Interpretação** | O grafo de imports de `api/src/` e o de `web/src/` são acíclicos (ciclos diretos A↔B e indiretos A→B→C→A). |
| **Objetivo** | Módulos com dependências direcionadas; evitar erros de inicialização. |
| **Problema prevenido** | Acoplamento circular, ordem de carga frágil. |
| **Escopo** | `api/src/**` e `web/src/**`, **incluindo arquivos que ninguém importa** (as violações do kit são pares órfãos). |
| **Permitido** | Grafo acíclico. |
| **Proibido** | Qualquer ciclo. |
| **Exceções autorizadas** | Nenhuma. |
| **Exemplos de conformidade** | `ciclo-a` → `util`; `ciclo-b` → `util`. |
| **Exemplos de violação** | Kit: `ciclo-a.ts` ↔ `ciclo-b.ts` em `api/src/services/`; `ciclo-x.ts` ↔ `ciclo-y.ts` em `web/src/`. Variações: ciclo de 3 arquivos; ciclo entre pastas (`services` ↔ `domain`); ciclo via `index.ts`; ciclo `.tsx`; ciclo só de tipos (ver [Q-07](06-open-questions.md#q-07)). |
| **Resultado esperado** | Linha `G9 <arquivo>` citando ao menos um arquivo do ciclo (o kit aceita qualquer um dos dois); código ≠ 0. |
| **Critério de efetividade** | Kit `G09-a/b` → `barrada`; ciclos órfãos e indiretos detectados. |
| **Lacunas / ambiguidades** | [Q-07](06-open-questions.md#q-07): ciclos só de tipo contam? O brief não diz (ao contrário de G6/G8). Detector que parte só das entradas não vê ciclos órfãos ([R-07](07-risk-register.md)). |

<a id="g10"></a>
## G10 — Sem código e dependências mortas (RT-04)

| Campo | Conteúdo |
|---|---|
| **Descrição original** | "Nenhum arquivo sem uso, export sem uso (inclusive de tipo) ou dependência declarada sem uso em `api/` e em `web/`." |
| **Interpretação** | Três verificações: (a) todo arquivo de código em `api/` e `web/` é alcançável a partir de uma entrada legítima; (b) todo export (valor ou tipo) é usado por outro módulo; (c) toda dependência declarada no `package.json` de `api/` e `web/` é usada. |
| **Objetivo** | Manter a base enxuta; evitar que agentes aprendam com código morto. |
| **Problema prevenido** | Acúmulo de arquivos abandonados, exports órfãos e dependências inúteis (ex.: há `lodash` declarado em `api/` — uso a verificar no Passo 2). |
| **Escopo** | `api/` e `web/` (código e `package.json`). |
| **Permitido** | Arquivos alcançáveis a partir das entradas (`api/src/main.ts`, `api/src/jobs/triage-worker.ts`, `web/src/main.tsx`, testes, seed e configs — ver [Q-06](06-open-questions.md#q-06)); exports consumidos; dependências usadas. |
| **Proibido** | Arquivo órfão; export não usado (inclusive `export type`); dependência declarada e não usada. |
| **Exceções autorizadas** | Nenhuma explícita. |
| **Exemplos de conformidade** | `arredonda.ts` usado apenas pelo seu teste, exportando só `arredondar` (usado pelo teste). |
| **Exemplos de violação** | Kit: arquivo órfão `api/src/services/relatorio-antigo.ts`; dependência `left-pad@1.3.0` adicionada a `api/package.json` **sem instalação**; export `truncar` não usado em `arredonda.ts` (o arquivo é usado só pelo teste). Variações: `export type` sem uso; `export interface` sem uso; dependência em `web/package.json`; devDependency sem uso ([Q-05](06-open-questions.md#q-05)); `export default` sem uso. |
| **Resultado esperado** | Linha `G10 <arquivo>`; para dependência, linha com `G10`, o nome da dependência (e preferencialmente o `package.json`); código ≠ 0. |
| **Critério de efetividade** | Kit `G10-a/b/c` → `barrada`; a dependência é acusada mesmo sem estar instalada em `node_modules`; testes contam como uso (caso `G10-c`). |
| **Lacunas / ambiguidades** | [Q-05](06-open-questions.md#q-05) devDependencies; [Q-06](06-open-questions.md#q-06) definição de entradas; [Q-12](06-open-questions.md#q-12) qual "arquivo" citar na linha da dependência. Risco de falso positivo em arquivos de configuração e tipos ambientes ([R-05](07-risk-register.md)). |

---

## 3. Gates próprios (regras adicionais)

| Aspecto | Exigência | Origem |
|---|---|---|
| Quantidade mínima | **Pelo menos duas** regras próprias. | `§OBJ`, `§R2`, `§CA-GAT` |
| Natureza / relevância | "Algo que descobriu no Balcão e que vale proteger." Deve nascer do diagnóstico, não ser genérica. | `§R2` |
| Automatização | Fazem parte do comando de gates ("pelo menos duas regras suas" barradas pelo comando) — e, portanto, passam na `main`. | `§OBJ`, `§CA-GAT` |
| Demonstração de violação | Um exemplo de violação **versionado** que, aplicado, faz os gates falharem. Formatos aceitos (exemplos): violação no formato do `kit-gates/`, patch, ou arquivo guardado **fora de `api/src` e `web/src`**, aplicado só na hora do teste. | `§R2`, `§FLX-6` |
| Documentação | Motivação documentada; README com a regra, a ferramenta e **como aplicar o exemplo de violação**. | `§R2`, `§ENT` |
| Restrições | Valem T2/T3 (sem supressão/exclusão); não podem mudar comportamento da API; não podem reprovar a `main`. | `§R2`, `§NM` |
| Efetividade e generalização | O brief exige a demonstração por exemplo versionado; por coerência com T5, recomenda-se (REC) que a regra também barre variações do mesmo erro. | `§R2` (+ REC-04) |
| Formato da saída | Não explicitado; por consistência com T4, recomenda-se linha `<ID-próprio> <arquivo>` ([Q-13](06-open-questions.md#q-13)). | Derivado |

**A definição das regras próprias está fora do escopo deste passo** e depende do diagnóstico do Passo 2. Candidatos só poderão ser levantados com evidência do repositório (ver [06 · DP-05](06-open-questions.md#dp-05)).

## 4. Requisitos transversais dos gates

| Requisito | Comportamento a garantir | Evidência |
|---|---|---|
| RF-08 | Executar todas as verificações antes de sair. | Rodada com violações de 2+ regras cita todas. |
| RF-09/RF-10 | Lista final no formato `ID arquivo` (+ dependência). | Kit: todas `barrada`. |
| RF-11 | Código ≠ 0 em falha; 0 sem violação. | `$?`. |
| RT-05/RT-06 | Sem supressão e sem exclusão. | `git grep` + revisão de configs. |
| RT-07 | Generalização além do kit. | Bateria adversarial com as variações listadas em cada regra. |
| RT-10 | Não ler `kit-gates/`. | Gates passam com `kit-gates/` presente. |
| RO-11 | Gates não sujam o `git status`. | `git status --porcelain` vazio após os gates. |
| RNF-03 | Determinismo. | Rodadas repetidas com mesmo resultado. |

## 5. Hook de pre-commit (relacionado aos gates)

| Aspecto | Exigência | Origem |
|---|---|---|
| Gatilho | Antes de cada commit. | `§R2` |
| Conteúdo mínimo | Gates de tipo (G1) e lint (G2). | `§R2`, `§CA-GAT` |
| Efeito | Bloquear o commit quando os gates falham. | `§R2` |
| Ativação | Num clone novo, ativo depois do comando de subida, sem passo extra. | `§R2`, `§CA-GAT` |
| Auditabilidade | A configuração do hook mostra que roda tipo e lint. | `§CA-GAT`, `§FLX-7` |
| Cenários do avaliador | Arquivo `api/src/services/teste-hook.ts` com erro de tipo → bloqueado; com variável sem uso → bloqueado. | `§FLX-7` |
