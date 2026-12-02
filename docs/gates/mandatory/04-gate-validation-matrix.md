# 04 — Matriz de Validação dos Gates

> Rodada final de `npm run test:mandatory` (131 cenários, 131 aprovados, 0 reprovados), na revisão candidata `5878305` (base `5f375e6` + 37 arquivos do Passo 8), dependências por hard link do `node_modules` de trabalho. Evidência: `passo-8/evidencias/efetividade-final/` (`matriz.md`, `matriz.json`, `cenarios/<ID>.log` com a saída completa de cada execução, `test-mandatory.tap`).

## 1. Método

Cada cenário roda o **comando oficial** (`harness/gates/run.mjs --only <regras>`, catálogo e configurações reais) numa cópia descartável, depois de plantar arquivos ou editar manifesto/configuração, e é comparado com a **linha de base da mesma regra** (o código como está, com as violações preexistentes):

| Tipo | Critério de aprovação |
|---|---|
| Positivo (pos) | Nenhuma linha nova da regra e o estado da regra não piora (código válido no limite da regra não é rejeitado) |
| Negativo (neg) | Código 1, regra em FAIL e a lista final contém **exatamente** `ID arquivo [detalhe]` esperado — não basta código ≠ 0 |
| Generalização (gen) | Igual ao negativo, com variação que não existe no kit nem no código atual |
| Erro operacional (err) | Código 2 e regra em ERROR/BLOCKED (nunca PASS nem FAIL), com o diagnóstico esperado |

Depois de cada cenário: `git checkout` + `git clean` na cópia e conferência de `git status` vazio.

## 2. Linha de base usada

| Regra | Estado | Linhas preexistentes |
|---|---|---|
| G1 | PASS | 0 |
| G2 | FAIL | 16 |
| G3 | PASS | 0 |
| G4 | FAIL | 5 |
| G5 | FAIL | 9 |
| G6 | FAIL | 4 |
| G7 | FAIL | 1 |
| G8 | FAIL | 2 |
| G9 | FAIL | 2 |
| G10 | FAIL | 16 |

## 3. Consolidado

| Gate | Positivos | Negativos | Generalização | Erro operacional | Aprovados | Reprovados |
|---|---|---|---|---|---|---|
| G1 | 2 | 2 | 4 | 3 | 11 | 0 |
| G2 | 2 | 2 | 9 | 8 | 21 | 0 |
| G3 | 3 | 2 | 4 | 3 | 12 | 0 |
| G4 | 2 | 2 | 8 | 5 | 17 | 0 |
| G5 | 3 | 2 | 12 | 2 | 19 | 0 |
| G6 | 2 | 2 | 6 | 2 | 12 | 0 |
| G7 | 2 | 2 | 4 | 1 | 9 | 0 |
| G8 | 1 | 1 | 4 | 1 | 7 | 0 |
| G9 | 2 | 2 | 4 | 1 | 9 | 0 |
| G10 | 2 | 2 | 6 | 4 | 14 | 0 |
| **Total** | **21** | **19** | **61** | **30** | **131** | **0** |

## 4. Cenários

### G1

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G1-POS-001 | Positivo | arquivo novo bem tipado na API (genérico, união, Promise) | nenhuma linha nova da regra; estado não piora | código 0; G1 PASS; novas: nenhuma | APROVADO |
| G1-POS-002 | Positivo | componente .tsx novo bem tipado no front (limite: props opcionais e JSX) | nenhuma linha nova da regra; estado não piora | código 0; G1 PASS; novas: nenhuma | APROVADO |
| G1-NEG-001 | Negativo | retorno incompatível em serviço novo da API | código 1; G1 api/src/services/total-abertos.ts | código 1; G1 FAIL; novas: G1 api/src/services/total-abertos.ts | APROVADO |
| G1-NEG-002 | Negativo | componente .tsx do front com prop de tipo errado, não importado por ninguém | código 1; G1 web/src/pages/Rascunho.tsx | código 1; G1 FAIL; novas: G1 web/src/pages/Rascunho.tsx | APROVADO |
| G1-GEN-001 | Generalização | erro em pasta nova e profunda (api/src/domain/sub/nivel) | código 1; G1 api/src/domain/sub/nivel/contrato.ts | código 1; G1 FAIL; novas: G1 api/src/domain/sub/nivel/contrato.ts | APROVADO |
| G1-GEN-002 | Generalização | erro de tipo dentro de um arquivo de teste (*.test.ts), que o Vitest não checa | código 1; G1 api/src/utils/formatacao.test.ts | código 1; G1 FAIL; novas: G1 api/src/utils/formatacao.test.ts | APROVADO |
| G1-GEN-003 | Generalização | chamada entre arquivos com argumento errado (erro no chamador, função existente) | código 1; G1 api/src/jobs/reprocessa.ts | código 1; G1 FAIL; novas: G1 api/src/jobs/reprocessa.ts | APROVADO |
| G1-GEN-004 | Generalização | erro acrescentado a um arquivo EXISTENTE do front (main.tsx) | código 1; G1 web/src/main.tsx | código 1; G1 FAIL; novas: G1 web/src/main.tsx | APROVADO |
| G1-ERR-001 | Erro operacional | tsconfig da API inválido (opção inexistente) → erro operacional, não aprovação | código 2; G1 em ERROR | código 2; G1 ERROR | APROVADO |
| G1-ERR-002 | Erro operacional | TypeScript ausente em web/node_modules → BLOCKED | código 2; G1 em BLOCKED | código 2; G1 BLOCKED | APROVADO |
| G1-ERR-003 | Erro operacional | tsconfig que exclui uma pasta de src (desligamento silencioso) → ERROR | código 2; G1 em ERROR | código 2; G1 ERROR | APROVADO |

### G2

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G2-POS-001 | Positivo | código válido no limite: unknown no lugar de any, argumento anterior ao último usado (after-used) | nenhuma linha nova da regra; estado não piora | código 1; G2 FAIL; novas: nenhuma | APROVADO |
| G2-POS-002 | Positivo | front: import type usado só em tipo, catch sem variável e Record<string, unknown> | nenhuma linha nova da regra; estado não piora | código 1; G2 FAIL; novas: nenhuma | APROVADO |
| G2-NEG-001 | Negativo | import só de tipo sem uso num componente .tsx | código 1; G2 web/src/components/Rodape.tsx | código 1; G2 FAIL; novas: G2 web/src/components/Rodape.tsx | APROVADO |
| G2-NEG-002 | Negativo | conversão "as any" num repositório novo | código 1; G2 api/src/repositories/cache-local.ts | código 1; G2 FAIL; novas: G2 api/src/repositories/cache-local.ts | APROVADO |
| G2-GEN-001 | Generalização | any escondido em genérico (Array<any>) num tipo de domínio | código 1; G2 api/src/domain/lote.ts | código 1; G2 FAIL; novas: G2 api/src/domain/lote.ts | APROVADO |
| G2-GEN-002 | Generalização | variável sem uso vinda de desestruturação, em pasta nova | código 1; G2 api/src/jobs/auxiliares/resumo.ts | código 1; G2 FAIL; novas: G2 api/src/jobs/auxiliares/resumo.ts | APROVADO |
| G2-GEN-003 | Generalização | parâmetro de catch sem uso | código 1; G2 web/src/utils/seguro.ts | código 1; G2 FAIL; novas: G2 web/src/utils/seguro.ts | APROVADO |
| G2-GEN-004 | Generalização | supressão com eslint-disable-next-line não esconde o any | código 1; G2 api/src/services/adaptador-legado.ts | código 1; G2 FAIL; novas: G2 api/src/services/adaptador-legado.ts | APROVADO |
| G2-GEN-005 | Generalização | bloco /* eslint-disable */ no topo do arquivo não esconde a variável sem uso | código 1; G2 web/src/pages/Sobre.tsx | código 1; G2 FAIL; novas: G2 web/src/pages/Sobre.tsx | APROVADO |
| G2-GEN-006 | Generalização | @ts-ignore (esconderia um erro de tipo da G1) é barrado | código 1; G2 api/src/utils/conversao.ts | código 1; G2 FAIL; novas: G2 api/src/utils/conversao.ts | APROVADO |
| G2-GEN-007 | Generalização | @ts-expect-error mesmo com descrição é barrado | código 1; G2 web/src/utils/janela.ts | código 1; G2 FAIL; novas: G2 web/src/utils/janela.ts | APROVADO |
| G2-GEN-008 | Generalização | violação fora de src mas dentro de api/ (api/prisma), escopo "em api/" | código 1; G2 api/prisma/ajuste.ts | código 1; G2 FAIL; novas: G2 api/prisma/ajuste.ts | APROVADO |
| G2-GEN-009 | Generalização | erro de sintaxe num arquivo novo é reportado no arquivo (não vira erro operacional) | código 1; G2 api/src/services/quebrado.ts | código 1; G2 FAIL; novas: G2 api/src/services/quebrado.ts | APROVADO |
| G2-ERR-001 | Erro operacional | regra no-explicit-any rebaixada para "warn" → configuração enfraquecida, não aprovação | código 2; G2 em ERROR | código 2; G2 ERROR | APROVADO |
| G2-ERR-002 | Erro operacional | regra no-unused-vars desligada ("off") → ERROR | código 2; G2 em ERROR | código 2; G2 ERROR | APROVADO |
| G2-ERR-003 | Erro operacional | ignores global de uma pasta de src → ERROR (arquivo fora da verificação) | código 2; G2 em ERROR | código 2; G2 ERROR | APROVADO |
| G2-ERR-004 | Erro operacional | padrão de exceção varsIgnorePattern ".*" → ERROR | código 2; G2 em ERROR | código 2; G2 ERROR | APROVADO |
| G2-ERR-005 | Erro operacional | noInlineConfig desligado (supressões voltariam a funcionar) → ERROR | código 2; G2 em ERROR | código 2; G2 ERROR | APROVADO |
| G2-ERR-006 | Erro operacional | configuração paralela api/eslint.config.mjs → ERROR | código 2; G2 em ERROR | código 2; G2 ERROR | APROVADO |
| G2-ERR-007 | Erro operacional | eslint.config.mjs com erro de sintaxe → ERROR | código 2; G2 em ERROR | código 2; G2 ERROR | APROVADO |
| G2-ERR-008 | Erro operacional | ESLint ausente do node_modules da cópia → não verificada | código 2; G2 em ERROR/BLOCKED | código 2; G2 ERROR | APROVADO |

### G3

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G3-POS-001 | Positivo | teste unitário novo que passa, com it.each, em pasta nova | nenhuma linha nova da regra; estado não piora | código 0; G3 PASS; novas: nenhuma | APROVADO |
| G3-POS-002 | Positivo | limite do escopo: teste de integração falhando em api/test/ (fora de api/src) não é da G3 | nenhuma linha nova da regra; estado não piora | código 0; G3 PASS; novas: nenhuma | APROVADO |
| G3-NEG-001 | Negativo | asserção falhando contra código real da API (utilitário existente) | código 1; G3 api/src/utils/limites.test.ts | código 1; G3 FAIL; novas: G3 api/src/utils/limites.test.ts | APROVADO |
| G3-NEG-002 | Negativo | arquivo de teste que não carrega (importa módulo inexistente) | código 1; G3 api/src/services/inexistente.test.ts | código 1; G3 FAIL; novas: G3 api/src/services/inexistente.test.ts | APROVADO |
| G3-GEN-001 | Generalização | teste assíncrono rejeitado em pasta profunda de domain | código 1; G3 api/src/domain/calculo/fiscal/imposto.test.ts | código 1; G3 FAIL; novas: G3 api/src/domain/calculo/fiscal/imposto.test.ts | APROVADO |
| G3-GEN-002 | Generalização | falha num hook beforeAll (nenhuma asserção falha diretamente) | código 1; G3 api/src/http/rotas.test.ts | código 1; G3 FAIL; novas: G3 api/src/http/rotas.test.ts | APROVADO |
| G3-GEN-003 | Generalização | .only para pular os demais testes é barrado (--allowOnly=false) | código 1; G3 api/src/jobs/agendador.test.ts | código 1; G3 FAIL; novas: G3 api/src/jobs/agendador.test.ts | APROVADO |
| G3-POS-003 | Positivo | limite documentado (L-G3-01): it.skip de um teste quebrado não reprova a G3 (o Vitest aprova; candidato a regra própria) | nenhuma linha nova da regra; estado não piora | código 0; G3 PASS; novas: nenhuma | APROVADO |
| G3-GEN-005 | Generalização | teste falhando acrescentado a um arquivo de teste EXISTENTE | código 1; G3 api/src/services/auth-service.test.ts | código 1; G3 FAIL; novas: G3 api/src/services/auth-service.test.ts | APROVADO |
| G3-ERR-001 | Erro operacional | vitest.config.mts que exclui uma pasta de testes → ERROR (teste não executado) | código 2; G3 em ERROR | código 2; G3 ERROR | APROVADO |
| G3-ERR-002 | Erro operacional | Vitest ausente de api/node_modules → BLOCKED | código 2; G3 em BLOCKED | código 2; G3 BLOCKED | APROVADO |
| G3-ERR-003 | Erro operacional | vitest.config.mts inválido → ERROR | código 2; G3 em ERROR | código 2; G3 ERROR | APROVADO |

### G4

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G4-POS-001 | Positivo | rota nova que usa um serviço (dependência transitiva http → services → repositories é permitida) | nenhuma linha nova da regra; estado não piora | código 1; G4 FAIL; novas: nenhuma | APROVADO |
| G4-POS-002 | Positivo | limite: pasta http/repositories-view e serviço com nome parecido não são api/src/repositories | nenhuma linha nova da regra; estado não piora | código 1; G4 FAIL; novas: nenhuma | APROVADO |
| G4-NEG-001 | Negativo | middleware novo importa valor do @prisma/client | código 1; G4 api/src/http/middlewares/transacao.ts | código 1; G4 FAIL; novas: G4 api/src/http/middlewares/transacao.ts | APROVADO |
| G4-NEG-002 | Negativo | rota em subpasta profunda importa um repositório por caminho relativo | código 1; G4 api/src/http/routes/admin/relatorios/usuarios.ts | código 1; G4 FAIL; novas: G4 api/src/http/routes/admin/relatorios/usuarios.ts | APROVADO |
| G4-GEN-001 | Generalização | import só de tipo do @prisma/client (import type) | código 1; G4 api/src/http/dto.ts | código 1; G4 FAIL; novas: G4 api/src/http/dto.ts | APROVADO |
| G4-GEN-002 | Generalização | modificador de tipo inline (import { type X }) de um repositório | código 1; G4 api/src/http/tipos-repo.ts | código 1; G4 FAIL; novas: G4 api/src/http/tipos-repo.ts | APROVADO |
| G4-GEN-003 | Generalização | import dinâmico de um repositório | código 1; G4 api/src/http/carregador.ts | código 1; G4 FAIL; novas: G4 api/src/http/carregador.ts | APROVADO |
| G4-GEN-004 | Generalização | barrel: http/index.ts reexporta um repositório (export * from) | código 1; G4 api/src/http/index.ts | código 1; G4 FAIL; novas: G4 api/src/http/index.ts | APROVADO |
| G4-GEN-005 | Generalização | require() CommonJS do @prisma/client | código 1; G4 api/src/http/legado.ts | código 1; G4 FAIL; novas: G4 api/src/http/legado.ts | APROVADO |
| G4-GEN-006 | Generalização | subcaminho do pacote (@prisma/client/runtime/library) | código 1; G4 api/src/http/erros-prisma.ts | código 1; G4 FAIL; novas: G4 api/src/http/erros-prisma.ts | APROVADO |
| G4-GEN-007 | Generalização | tipo por import() em posição de tipo (import('@prisma/client').User) | código 1; G4 api/src/http/resposta.ts | código 1; G4 FAIL; novas: G4 api/src/http/resposta.ts | APROVADO |
| G4-GEN-008 | Generalização | repositório NOVO em subpasta nova, importado só por efeito colateral | código 1; G4 api/src/http/auditoria.ts | código 1; G4 FAIL; novas: G4 api/src/http/auditoria.ts | APROVADO |
| G4-ERR-001 | Erro operacional | tsPreCompilationDeps desligado (imports de tipo sumiriam) → ERROR | código 2; G4 em ERROR | código 2; G4 ERROR | APROVADO |
| G4-ERR-002 | Erro operacional | options.exclude de node_modules (apaga as arestas para @prisma/client, OC-P8-04) → ERROR | código 2; G4 em ERROR | código 2; G4 ERROR | APROVADO |
| G4-ERR-003 | Erro operacional | regra g4 rebaixada para "warn" → ERROR | código 2; G4 em ERROR | código 2; G4 ERROR | APROVADO |
| G4-ERR-004 | Erro operacional | destino da regra g4 trocado (não casa mais repositories/@prisma) → canário acusa → ERROR | código 2; G4 em ERROR | código 2; G4 ERROR | APROVADO |
| G4-ERR-005 | Erro operacional | dependency-cruiser ausente do node_modules da cópia → não verificada | código 2; G4 em ERROR/BLOCKED | código 2; G4 ERROR | APROVADO |

### G5

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G5-POS-001 | Positivo | exceção da regra: arquivo NOVO em api/src/config lendo process.env | nenhuma linha nova da regra; estado não piora | código 1; G5 FAIL; novas: nenhuma | APROVADO |
| G5-POS-002 | Positivo | exceção da regra: web/src/config (pasta nova) lendo import.meta.env | nenhuma linha nova da regra; estado não piora | código 1; G5 FAIL; novas: nenhuma | APROVADO |
| G5-POS-003 | Positivo | parecido mas permitido: comentário/string citando process.env, process.cwd(), objeto.env, import.meta.url | nenhuma linha nova da regra; estado não piora | código 1; G5 FAIL; novas: nenhuma | APROVADO |
| G5-NEG-001 | Negativo | repositório novo lendo process.env com colchetes | código 1; G5 api/src/repositories/conexao.ts | código 1; G5 FAIL; novas: G5 api/src/repositories/conexao.ts | APROVADO |
| G5-NEG-002 | Negativo | página .tsx lendo import.meta.env.MODE | código 1; G5 web/src/pages/Rodape.tsx | código 1; G5 FAIL; novas: G5 web/src/pages/Rodape.tsx | APROVADO |
| G5-GEN-001 | Generalização | desestruturação: const { env } = process | código 1; G5 api/src/services/porta.ts | código 1; G5 FAIL; novas: G5 api/src/services/porta.ts | APROVADO |
| G5-GEN-002 | Generalização | apelido: const p = process; p.env.X | código 1; G5 api/src/jobs/apelido.ts | código 1; G5 FAIL; novas: G5 api/src/jobs/apelido.ts | APROVADO |
| G5-GEN-003 | Generalização | globalThis.process.env | código 1; G5 api/src/integrations/chave.ts | código 1; G5 FAIL; novas: G5 api/src/integrations/chave.ts | APROVADO |
| G5-GEN-004 | Generalização | import { env } from 'node:process' | código 1; G5 api/src/domain/ambiente.ts | código 1; G5 FAIL; novas: G5 api/src/domain/ambiente.ts | APROVADO |
| G5-GEN-005 | Generalização | import padrão de 'process' com outro nome (proc.env) | código 1; G5 api/src/http/proc.ts | código 1; G5 FAIL; novas: G5 api/src/http/proc.ts | APROVADO |
| G5-GEN-006 | Generalização | conversão de tipo + encadeamento opcional: (process as NodeJS.Process)?.env | código 1; G5 api/src/services/opcional.ts | código 1; G5 FAIL; novas: G5 api/src/services/opcional.ts | APROVADO |
| G5-GEN-007 | Generalização | front: desestruturação com renomeação const { env: ambiente } = import.meta | código 1; G5 web/src/components/Versao.tsx | código 1; G5 FAIL; novas: G5 web/src/components/Versao.tsx | APROVADO |
| G5-GEN-008 | Generalização | front: apelido de import.meta com colchetes (meta['env']) | código 1; G5 web/src/utils/meta.ts | código 1; G5 FAIL; novas: G5 web/src/utils/meta.ts | APROVADO |
| G5-GEN-009 | Generalização | arquivo de teste dentro de api/src também está no escopo | código 1; G5 api/src/services/ambiente.test.ts | código 1; G5 FAIL; novas: G5 api/src/services/ambiente.test.ts | APROVADO |
| G5-GEN-010 | Generalização | pastas com nome parecido NÃO são a exceção: api/src/configuracao e api/src/http/config | código 1; G5 api/src/configuracao/ler.ts · G5 api/src/http/config/cors.ts | código 1; G5 FAIL; novas: G5 api/src/configuracao/ler.ts · G5 api/src/http/config/cors.ts | APROVADO |
| G5-GEN-011 | Generalização | tipo: typeof process.env | código 1; G5 api/src/domain/tipos-ambiente.ts | código 1; G5 FAIL; novas: G5 api/src/domain/tipos-ambiente.ts | APROVADO |
| G5-GEN-012 | Generalização | require('process').env | código 1; G5 api/src/utils/requer.ts | código 1; G5 FAIL; novas: G5 api/src/utils/requer.ts | APROVADO |
| G5-ERR-001 | Erro operacional | regra balcao/g5-env-access desligada para a API → canário acusa → ERROR | código 2; G5 em ERROR | código 2; G5 ERROR | APROVADO |
| G5-ERR-002 | Erro operacional | exceção alargada (allow: api/src em vez de api/src/config) → canário acusa → ERROR | código 2; G5 em ERROR | código 2; G5 ERROR | APROVADO |

### G6

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G6-POS-001 | Positivo | serviço novo que usa domínio, repositório e zod (dependências permitidas) | nenhuma linha nova da regra; estado não piora | código 1; G6 FAIL; novas: nenhuma | APROVADO |
| G6-POS-002 | Positivo | limite: nomes parecidos (services/http-util.ts e a pasta services/http-cliente) não são api/src/http | nenhuma linha nova da regra; estado não piora | código 1; G6 FAIL; novas: nenhuma | APROVADO |
| G6-NEG-001 | Negativo | serviço importa valor do express (Router) | código 1; G6 api/src/services/roteador.ts | código 1; G6 FAIL; novas: G6 api/src/services/roteador.ts | APROVADO |
| G6-NEG-002 | Negativo | serviço importa um middleware de api/src/http | código 1; G6 api/src/services/sessao.ts | código 1; G6 FAIL; novas: G6 api/src/services/sessao.ts | APROVADO |
| G6-GEN-001 | Generalização | import só de tipo do multer (import type) em subpasta nova de services | código 1; G6 api/src/services/anexos/arquivo.ts | código 1; G6 FAIL; novas: G6 api/src/services/anexos/arquivo.ts | APROVADO |
| G6-GEN-002 | Generalização | modificador inline de tipo: import { type Response } from 'express' | código 1; G6 api/src/services/resposta.ts | código 1; G6 FAIL; novas: G6 api/src/services/resposta.ts | APROVADO |
| G6-GEN-003 | Generalização | tipo por import() em posição de tipo: typeof import('express') | código 1; G6 api/src/services/fabrica.ts | código 1; G6 FAIL; novas: G6 api/src/services/fabrica.ts | APROVADO |
| G6-GEN-004 | Generalização | pacote de tipos direto (@types/express) e subcaminho do express | código 1; G6 api/src/services/tipos-diretos.ts · G6 api/src/services/subcaminho.ts | código 1; G6 FAIL; novas: G6 api/src/services/subcaminho.ts · G6 api/src/services/tipos-diretos.ts | APROVADO |
| G6-GEN-005 | Generalização | import dinâmico e reexportação de api/src/http a partir de services | código 1; G6 api/src/services/preguicoso.ts · G6 api/src/services/index.ts | código 1; G6 FAIL; novas: G6 api/src/services/index.ts · G6 api/src/services/preguicoso.ts | APROVADO |
| G6-GEN-006 | Generalização | arquivo NOVO em api/src/http importado só por tipo por um serviço | código 1; G6 api/src/services/com-contexto.ts | código 1; G6 FAIL; novas: G6 api/src/services/com-contexto.ts | APROVADO |
| G6-ERR-001 | Erro operacional | filtro dependencyTypesNot: [type-only] na regra g6 (imports de tipo deixariam de contar) → ERROR | código 2; G6 em ERROR | código 2; G6 ERROR | APROVADO |
| G6-ERR-002 | Erro operacional | regra g6 apagada da configuração → ERROR (regra obrigatória ausente) | código 2; G6 em ERROR | código 2; G6 ERROR | APROVADO |

### G7

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G7-POS-001 | Positivo | exceção da regra: subpasta nova de integrations importando openai (valor e tipo) | nenhuma linha nova da regra; estado não piora | código 1; G7 FAIL; novas: nenhuma | APROVADO |
| G7-POS-002 | Positivo | limite: serviço usando a integração (não o pacote) e pacote de nome parecido "openai-helpers" | nenhuma linha nova da regra; estado não piora | código 1; G7 FAIL; novas: nenhuma | APROVADO |
| G7-NEG-001 | Negativo | job novo cria o cliente OpenAI direto | código 1; G7 api/src/jobs/resumo-ia.ts | código 1; G7 FAIL; novas: G7 api/src/jobs/resumo-ia.ts | APROVADO |
| G7-NEG-002 | Negativo | front importa openai (pacote nem instalado em web/: nome não resolvido também conta) | código 1; G7 web/src/utils/ia.ts | código 1; G7 FAIL; novas: G7 web/src/utils/ia.ts | APROVADO |
| G7-GEN-001 | Generalização | import só de tipo de subcaminho (openai/resources/...) num repositório | código 1; G7 api/src/repositories/historico-ia.ts | código 1; G7 FAIL; novas: G7 api/src/repositories/historico-ia.ts | APROVADO |
| G7-GEN-002 | Generalização | import dinâmico de openai numa rota | código 1; G7 api/src/http/routes/ia-preguicosa.ts | código 1; G7 FAIL; novas: G7 api/src/http/routes/ia-preguicosa.ts | APROVADO |
| G7-GEN-003 | Generalização | pasta de nome parecido (api/src/integrations-legado) não é a exceção | código 1; G7 api/src/integrations-legado/ia.ts | código 1; G7 FAIL; novas: G7 api/src/integrations-legado/ia.ts | APROVADO |
| G7-GEN-004 | Generalização | fora de src mas em api/: teste de integração importando openai | código 1; G7 api/test/integration/ia.test.ts | código 1; G7 FAIL; novas: G7 api/test/integration/ia.test.ts | APROVADO |
| G7-ERR-001 | Erro operacional | exceção da g7 alargada para todo api/src → canário acusa → ERROR | código 2; G7 em ERROR | código 2; G7 ERROR | APROVADO |

### G8

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G8-POS-001 | Positivo | limite: web/src/api (pasta do próprio front com nome "api") e tipos duplicados no front | nenhuma linha nova da regra; estado não piora | código 1; G8 FAIL; novas: nenhuma | APROVADO |
| G8-NEG-001 | Negativo | front importa VALOR de um utilitário da API | código 1; G8 web/src/utils/reaproveita.ts | código 1; G8 FAIL; novas: G8 web/src/utils/reaproveita.ts | APROVADO |
| G8-GEN-001 | Generalização | import { type X } inline num componente .tsx em pasta profunda | código 1; G8 web/src/components/chamados/detalhe/Cabecalho.tsx | código 1; G8 FAIL; novas: G8 web/src/components/chamados/detalhe/Cabecalho.tsx | APROVADO |
| G8-GEN-002 | Generalização | barrel do front reexportando tipo da API (export type ... from) | código 1; G8 web/src/tipos/index.ts | código 1; G8 FAIL; novas: G8 web/src/tipos/index.ts | APROVADO |
| G8-GEN-003 | Generalização | import dinâmico de arquivo da API | código 1; G8 web/src/utils/carrega-api.ts | código 1; G8 FAIL; novas: G8 web/src/utils/carrega-api.ts | APROVADO |
| G8-GEN-004 | Generalização | arquivo de api/ FORA de api/src (api/prisma) e origem fora de web/src (web/vite.config.ts) | código 1; G8 web/src/utils/seed-tipos.ts · G8 web/vite.config.ts | código 1; G8 FAIL; novas: G8 web/src/utils/seed-tipos.ts · G8 web/vite.config.ts | APROVADO |
| G8-ERR-001 | Erro operacional | origem da g8 restrita a web/src/pages (escopo encolhido) → canário acusa → ERROR | código 2; G8 em ERROR | código 2; G8 ERROR | APROVADO |

### G9

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G9-POS-001 | Positivo | cadeia sem ciclo entre pastas (services → domain → utils) | nenhuma linha nova da regra; estado não piora | código 1; G9 FAIL; novas: nenhuma | APROVADO |
| G9-POS-002 | Positivo | limite do escopo: ciclo em api/test (fora de api/src) não é da G9 | nenhuma linha nova da regra; estado não piora | código 1; G9 FAIL; novas: nenhuma | APROVADO |
| G9-NEG-001 | Negativo | ciclo de três arquivos atravessando pastas da API | código 1; G9 api/src/services/volta-a.ts · G9 api/src/domain/volta-b.ts · G9 api/src/utils/volta-c.ts | código 1; G9 FAIL; novas: G9 api/src/domain/volta-b.ts · G9 api/src/services/volta-a.ts · G9 api/src/utils/volta-c.ts | APROVADO |
| G9-NEG-002 | Negativo | ciclo entre dois componentes .tsx do front | código 1; G9 web/src/components/Lista.tsx · G9 web/src/components/Item.tsx | código 1; G9 FAIL; novas: G9 web/src/components/Item.tsx · G9 web/src/components/Lista.tsx | APROVADO |
| G9-GEN-001 | Generalização | ciclo só por imports de tipo | código 1; G9 api/src/domain/no-pai.ts · G9 api/src/domain/no-filho.ts | código 1; G9 FAIL; novas: G9 api/src/domain/no-filho.ts · G9 api/src/domain/no-pai.ts | APROVADO |
| G9-GEN-002 | Generalização | ciclo através de barrel (index.ts reexporta; o módulo importa do index) | código 1; G9 web/src/utils/formatos/index.ts · G9 web/src/utils/formatos/moeda.ts | código 1; G9 FAIL; novas: G9 web/src/utils/formatos/index.ts · G9 web/src/utils/formatos/moeda.ts | APROVADO |
| G9-GEN-003 | Generalização | ciclo entre arquivos órfãos (nenhuma entrada os alcança) em pasta nova | código 1; G9 api/src/jobs/orfaos/p.ts · G9 api/src/jobs/orfaos/q.ts | código 1; G9 FAIL; novas: G9 api/src/jobs/orfaos/p.ts · G9 api/src/jobs/orfaos/q.ts | APROVADO |
| G9-GEN-004 | Generalização | ciclo com uma aresta por import dinâmico | código 1; G9 api/src/integrations/plug-a.ts · G9 api/src/integrations/plug-b.ts | código 1; G9 FAIL; novas: G9 api/src/integrations/plug-a.ts · G9 api/src/integrations/plug-b.ts | APROVADO |
| G9-ERR-001 | Erro operacional | g9 restrita a api/src (o front deixaria de ser verificado) → canário acusa → ERROR | código 2; G9 em ERROR | código 2; G9 ERROR | APROVADO |

### G10

| ID | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|
| G10-POS-001 | Positivo | módulo novo usado por um teste novo (testes são entradas); todos os exports usados | nenhuma linha nova da regra; estado não piora | código 1; G10 FAIL; novas: nenhuma | APROVADO |
| G10-POS-002 | Positivo | limite: tipo exportado usado só via import type em outro módulo usado | nenhuma linha nova da regra; estado não piora | código 1; G10 FAIL; novas: nenhuma | APROVADO |
| G10-NEG-001 | Negativo | componente .tsx novo que ninguém importa (arquivo sem uso no front) | código 1; G10 web/src/components/Aviso.tsx | código 1; G10 FAIL; novas: G10 web/src/components/Aviso.tsx | APROVADO |
| G10-NEG-002 | Negativo | interface exportada sem uso num módulo usado (export de TIPO sem uso) | código 1; G10 api/src/domain/prazo.ts PrazoLegado | código 1; G10 FAIL; novas: G10 api/src/domain/prazo.ts PrazoLegado | APROVADO |
| G10-GEN-001 | Generalização | devDependency declarada só no web/package.json, sem instalar | código 1; G10 web/package.json is-number | código 1; G10 FAIL; novas: G10 web/package.json is-number | APROVADO |
| G10-GEN-002 | Generalização | dependência com escopo (@scope/pacote) declarada na API e não usada | código 1; G10 api/package.json @sindresorhus/slugify | código 1; G10 FAIL; novas: G10 api/package.json @sindresorhus/slugify | APROVADO |
| G10-GEN-003 | Generalização | par de arquivos órfãos que se importam (nenhuma entrada os alcança) | código 1; G10 api/src/services/legado/a.ts · G10 api/src/services/legado/b.ts | código 1; G10 FAIL; novas: G10 api/src/services/legado/a.ts · G10 api/src/services/legado/b.ts | APROVADO |
| G10-GEN-004 | Generalização | export default sem uso num módulo usado por nome | código 1; G10 web/src/utils/cores.ts default | código 1; G10 FAIL; novas: G10 web/src/utils/cores.ts default | APROVADO |
| G10-GEN-005 | Generalização | arquivo sem uso fora de src mas dentro de api/ (api/prisma) | código 1; G10 api/prisma/seed-antiga.ts | código 1; G10 FAIL; novas: G10 api/prisma/seed-antiga.ts | APROVADO |
| G10-GEN-006 | Generalização | arquivo sem uso listado no .gitignore continua analisado (--no-gitignore) | código 1; G10 api/src/services/oculto.ts | código 1; G10 FAIL; novas: G10 api/src/services/oculto.ts | APROVADO |
| G10-ERR-001 | Erro operacional | knip.json com "ignore" de pasta de src → ERROR | código 2; G10 em ERROR | código 2; G10 ERROR | APROVADO |
| G10-ERR-002 | Erro operacional | entry abrangente (src/**/*.ts torna tudo "usado") → canário acusa → ERROR | código 2; G10 em ERROR | código 2; G10 ERROR | APROVADO |
| G10-ERR-003 | Erro operacional | knip.json com "rules": { exports: "off" } → ERROR | código 2; G10 em ERROR | código 2; G10 ERROR | APROVADO |
| G10-ERR-004 | Erro operacional | knip ausente do node_modules da cópia → não verificada | código 2; G10 em ERROR/BLOCKED | código 2; G10 ERROR | APROVADO |

## 5. Falsos positivos e falsos negativos encontrados

Somente problemas reais (ver [10 §4](10-mandatory-gates-summary.md)):

| Gate | Tipo | Causa | Correção | Resultado após correção |
|---|---|---|---|---|
| G1 | Erro operacional lido como violação | `tsc` reporta erro de tsconfig com nome de arquivo (OC-P8-01) | TS5000–6999 → ERROR | G1-ERR-001 aprovado |
| G2 (controle) | Falso positivo do controle de integridade | Regex por sufixo `IgnorePattern` (OC-P8-02) | Lista explícita | G2-ERR-004 e execução integral sem ERROR |
| G3 | Resultado incoerente | Skip tratado como achado com código 0 (OC-P8-03) | Skip fora da G3 (L-G3-01) | G3-POS-003 aprovado |
| G4 | **Falso negativo** | `exclude` de `node_modules` apagava arestas para `@prisma/client` (OC-P8-04) | `exclude` removido e proibido | G4-NEG-001, G4-GEN-001/005/006/007 aprovados; G4-ERR-002 |
| G4–G9 | Código incoerente | Reporter JSON sai 0 (OC-P8-05) | Invólucro | Todos os negativos com código 1 |
| (suíte) | Cenário inócuo | Edição caiu num comentário (OC-P8-06) | Regex ancorada + guarda no `apply()` | G4-ERR-001 aprovado |

Nenhum comportamento válido foi rejeitado nos 21 cenários positivos da rodada final.
