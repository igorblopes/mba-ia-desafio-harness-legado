# 05 — Evidências de Generalização

> 61 cenários de generalização na rodada final (61 aprovados). Nenhum usa os arquivos do `kit-gates/`: todos plantam arquivos, pastas, pacotes ou construções novos. Logs: `passo-8/evidencias/efetividade-final/cenarios/<ID>.log`.

## 1. Por que isso mostra que as regras não dependem das ocorrências conhecidas

- **Escopo por pasta**: as regras casam caminhos (`^api/src/http/`, `api/src/**`), não nomes de arquivo; os cenários usam pastas que não existem no repositório (`api/src/domain/sub/nivel`, `api/src/http/routes/admin/relatorios`, `web/src/components/chamados/detalhe`).
- **Formas alternativas**: o kit usa a forma mais simples de cada violação (import estático). Os cenários cobrem import só de tipo, modificador `{ type X }`, `import()`, `require()`, `typeof import()`, reexportação/barrel, subcaminho de pacote, apelidos e desestruturação de `process`.
- **Arquivos existentes e novos**: violações acrescentadas a arquivos que já existiam (G1-GEN-004, G3-GEN-005) e a arquivos novos que ninguém importa (G1-NEG-002, G9-GEN-003).
- **Fora de `src`** quando a regra fala de `api/`/`web/` (G2-GEN-008, G7-GEN-004, G8-GEN-004, G10-GEN-005).
- **Supressões sem efeito** (G2-GEN-004..007).

## 2. Cenários

| Gate | ID | Nova variação testada | Diferença em relação à fixture oficial | Resultado | Linhas novas observadas |
|---|---|---|---|---|---|
| G1 | G1-GEN-001 | erro em pasta nova e profunda (api/src/domain/sub/nivel) | pasta nova e profunda | APROVADO | G1 api/src/domain/sub/nivel/contrato.ts |
| G1 | G1-GEN-002 | erro de tipo dentro de um arquivo de teste (*.test.ts), que o Vitest não checa | arquivo de teste | APROVADO | G1 api/src/utils/formatacao.test.ts |
| G1 | G1-GEN-003 | chamada entre arquivos com argumento errado (erro no chamador, função existente) | erro entre arquivos | APROVADO | G1 api/src/jobs/reprocessa.ts |
| G1 | G1-GEN-004 | erro acrescentado a um arquivo EXISTENTE do front (main.tsx) | arquivo existente | APROVADO | G1 web/src/main.tsx |
| G2 | G2-GEN-001 | any escondido em genérico (Array<any>) num tipo de domínio | any em genérico | APROVADO | G2 api/src/domain/lote.ts |
| G2 | G2-GEN-002 | variável sem uso vinda de desestruturação, em pasta nova | desestruturação, pasta nova | APROVADO | G2 api/src/jobs/auxiliares/resumo.ts |
| G2 | G2-GEN-003 | parâmetro de catch sem uso | variável de catch | APROVADO | G2 web/src/utils/seguro.ts |
| G2 | G2-GEN-004 | supressão com eslint-disable-next-line não esconde o any | supressão de linha | APROVADO | G2 api/src/services/adaptador-legado.ts |
| G2 | G2-GEN-005 | bloco /* eslint-disable */ no topo do arquivo não esconde a variável sem uso | supressão de arquivo | APROVADO | G2 web/src/pages/Sobre.tsx |
| G2 | G2-GEN-006 | @ts-ignore (esconderia um erro de tipo da G1) é barrado | @ts-ignore | APROVADO | G2 api/src/utils/conversao.ts |
| G2 | G2-GEN-007 | @ts-expect-error mesmo com descrição é barrado | @ts-expect-error | APROVADO | G2 web/src/utils/janela.ts |
| G2 | G2-GEN-008 | violação fora de src mas dentro de api/ (api/prisma), escopo "em api/" | fora de src (api/prisma) | APROVADO | G2 api/prisma/ajuste.ts |
| G2 | G2-GEN-009 | erro de sintaxe num arquivo novo é reportado no arquivo (não vira erro operacional) | erro de sintaxe | APROVADO | G2 api/src/services/quebrado.ts |
| G3 | G3-GEN-001 | teste assíncrono rejeitado em pasta profunda de domain | pasta nova, async | APROVADO | G3 api/src/domain/calculo/fiscal/imposto.test.ts |
| G3 | G3-GEN-002 | falha num hook beforeAll (nenhuma asserção falha diretamente) | falha em hook | APROVADO | G3 api/src/http/rotas.test.ts |
| G3 | G3-GEN-003 | .only para pular os demais testes é barrado (--allowOnly=false) | .only | APROVADO | G3 api/src/jobs/agendador.test.ts |
| G3 | G3-GEN-005 | teste falhando acrescentado a um arquivo de teste EXISTENTE | arquivo de teste existente | APROVADO | G3 api/src/services/auth-service.test.ts |
| G4 | G4-GEN-001 | import só de tipo do @prisma/client (import type) | import type | APROVADO | G4 api/src/http/dto.ts |
| G4 | G4-GEN-002 | modificador de tipo inline (import { type X }) de um repositório | modificador inline | APROVADO | G4 api/src/http/tipos-repo.ts |
| G4 | G4-GEN-003 | import dinâmico de um repositório | import() | APROVADO | G4 api/src/http/carregador.ts |
| G4 | G4-GEN-004 | barrel: http/index.ts reexporta um repositório (export * from) | reexportação (barrel) | APROVADO | G4 api/src/http/index.ts |
| G4 | G4-GEN-005 | require() CommonJS do @prisma/client | require() | APROVADO | G4 api/src/http/legado.ts |
| G4 | G4-GEN-006 | subcaminho do pacote (@prisma/client/runtime/library) | subcaminho do pacote | APROVADO | G4 api/src/http/erros-prisma.ts |
| G4 | G4-GEN-007 | tipo por import() em posição de tipo (import('@prisma/client').User) | import() em tipo | APROVADO | G4 api/src/http/resposta.ts |
| G4 | G4-GEN-008 | repositório NOVO em subpasta nova, importado só por efeito colateral | repositório novo, efeito colateral | APROVADO | G4 api/src/http/auditoria.ts |
| G5 | G5-GEN-001 | desestruturação: const { env } = process | desestruturação | APROVADO | G5 api/src/services/porta.ts |
| G5 | G5-GEN-002 | apelido: const p = process; p.env.X | apelido | APROVADO | G5 api/src/jobs/apelido.ts |
| G5 | G5-GEN-003 | globalThis.process.env | globalThis | APROVADO | G5 api/src/integrations/chave.ts |
| G5 | G5-GEN-004 | import { env } from 'node:process' | import nomeado de node:process | APROVADO | G5 api/src/domain/ambiente.ts |
| G5 | G5-GEN-005 | import padrão de 'process' com outro nome (proc.env) | import padrão renomeado | APROVADO | G5 api/src/http/proc.ts |
| G5 | G5-GEN-006 | conversão de tipo + encadeamento opcional: (process as NodeJS.Process)?.env | conversão + ?. | APROVADO | G5 api/src/services/opcional.ts |
| G5 | G5-GEN-007 | front: desestruturação com renomeação const { env: ambiente } = import.meta | desestruturação renomeada (front) | APROVADO | G5 web/src/components/Versao.tsx |
| G5 | G5-GEN-008 | front: apelido de import.meta com colchetes (meta['env']) | apelido + colchetes (front) | APROVADO | G5 web/src/utils/meta.ts |
| G5 | G5-GEN-009 | arquivo de teste dentro de api/src também está no escopo | arquivo de teste | APROVADO | G5 api/src/services/ambiente.test.ts |
| G5 | G5-GEN-010 | pastas com nome parecido NÃO são a exceção: api/src/configuracao e api/src/http/config | pastas de nome parecido | APROVADO | G5 api/src/configuracao/ler.ts · G5 api/src/http/config/cors.ts |
| G5 | G5-GEN-011 | tipo: typeof process.env | typeof em tipo | APROVADO | G5 api/src/domain/tipos-ambiente.ts |
| G5 | G5-GEN-012 | require('process').env | require | APROVADO | G5 api/src/utils/requer.ts |
| G6 | G6-GEN-001 | import só de tipo do multer (import type) em subpasta nova de services | import type, subpasta nova | APROVADO | G6 api/src/services/anexos/arquivo.ts |
| G6 | G6-GEN-002 | modificador inline de tipo: import { type Response } from 'express' | modificador inline | APROVADO | G6 api/src/services/resposta.ts |
| G6 | G6-GEN-003 | tipo por import() em posição de tipo: typeof import('express') | typeof import() | APROVADO | G6 api/src/services/fabrica.ts |
| G6 | G6-GEN-004 | pacote de tipos direto (@types/express) e subcaminho do express | @types e subcaminho | APROVADO | G6 api/src/services/subcaminho.ts · G6 api/src/services/tipos-diretos.ts |
| G6 | G6-GEN-005 | import dinâmico e reexportação de api/src/http a partir de services | import() e reexportação | APROVADO | G6 api/src/services/index.ts · G6 api/src/services/preguicoso.ts |
| G6 | G6-GEN-006 | arquivo NOVO em api/src/http importado só por tipo por um serviço | arquivo novo em http, só tipo | APROVADO | G6 api/src/services/com-contexto.ts |
| G7 | G7-GEN-001 | import só de tipo de subcaminho (openai/resources/...) num repositório | tipo de subcaminho | APROVADO | G7 api/src/repositories/historico-ia.ts |
| G7 | G7-GEN-002 | import dinâmico de openai numa rota | import() | APROVADO | G7 api/src/http/routes/ia-preguicosa.ts |
| G7 | G7-GEN-003 | pasta de nome parecido (api/src/integrations-legado) não é a exceção | pasta de nome parecido | APROVADO | G7 api/src/integrations-legado/ia.ts |
| G7 | G7-GEN-004 | fora de src mas em api/: teste de integração importando openai | fora de src | APROVADO | G7 api/test/integration/ia.test.ts |
| G8 | G8-GEN-001 | import { type X } inline num componente .tsx em pasta profunda | inline type, pasta profunda | APROVADO | G8 web/src/components/chamados/detalhe/Cabecalho.tsx |
| G8 | G8-GEN-002 | barrel do front reexportando tipo da API (export type ... from) | barrel export type | APROVADO | G8 web/src/tipos/index.ts |
| G8 | G8-GEN-003 | import dinâmico de arquivo da API | import() | APROVADO | G8 web/src/utils/carrega-api.ts |
| G8 | G8-GEN-004 | arquivo de api/ FORA de api/src (api/prisma) e origem fora de web/src (web/vite.config.ts) | fora de src (origem e destino) | APROVADO | G8 web/src/utils/seed-tipos.ts · G8 web/vite.config.ts |
| G9 | G9-GEN-001 | ciclo só por imports de tipo | ciclo só de tipo | APROVADO | G9 api/src/domain/no-filho.ts · G9 api/src/domain/no-pai.ts |
| G9 | G9-GEN-002 | ciclo através de barrel (index.ts reexporta; o módulo importa do index) | ciclo por barrel | APROVADO | G9 web/src/utils/formatos/index.ts · G9 web/src/utils/formatos/moeda.ts |
| G9 | G9-GEN-003 | ciclo entre arquivos órfãos (nenhuma entrada os alcança) em pasta nova | ciclo entre órfãos | APROVADO | G9 api/src/jobs/orfaos/p.ts · G9 api/src/jobs/orfaos/q.ts |
| G9 | G9-GEN-004 | ciclo com uma aresta por import dinâmico | aresta dinâmica | APROVADO | G9 api/src/integrations/plug-a.ts · G9 api/src/integrations/plug-b.ts |
| G10 | G10-GEN-001 | devDependency declarada só no web/package.json, sem instalar | devDependency sem instalar | APROVADO | G10 web/package.json is-number |
| G10 | G10-GEN-002 | dependência com escopo (@scope/pacote) declarada na API e não usada | pacote com escopo | APROVADO | G10 api/package.json @sindresorhus/slugify |
| G10 | G10-GEN-003 | par de arquivos órfãos que se importam (nenhuma entrada os alcança) | par de órfãos | APROVADO | G10 api/src/services/legado/a.ts · G10 api/src/services/legado/b.ts |
| G10 | G10-GEN-004 | export default sem uso num módulo usado por nome | export default | APROVADO | G10 web/src/utils/cores.ts default |
| G10 | G10-GEN-005 | arquivo sem uso fora de src mas dentro de api/ (api/prisma) | fora de src | APROVADO | G10 api/prisma/seed-antiga.ts |
| G10 | G10-GEN-006 | arquivo sem uso listado no .gitignore continua analisado (--no-gitignore) | arquivo no .gitignore | APROVADO | G10 api/src/services/oculto.ts |

## 3. Limites da generalização

Ver [09](09-known-limitations.md): acesso dinâmico ao ambiente (L-G5-01), tipos globais `Express.*` (L-G6-01), import de arquivo inexistente da API (L-G8-01, coberto pela G1) e `it.skip` (L-G3-01). A bateria adversarial independente fica para o Passo 16.
