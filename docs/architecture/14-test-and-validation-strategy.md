# 14 — Estratégia de Testes e Validação

> Critérios oficiais: [requirements/04](../requirements/04-acceptance-criteria.md) (CA-AMB, CA-GAT, CA-DOC, CA-V1..V11, CA-X). Situação atual dos testes: [discovery/13](../discovery/13-test-strategy-assessment.md). Decisão: [ADR-012](adr/ADR-012-validacao-dos-gates.md).
> **Nenhum teste foi executado nesta etapa.** Este documento define o que será executado, quando, e o que conta como evidência.

## 1. Categorias

| Categoria | Objetivo | Escopo | Pré-condições | Cenários (ref.) | Procedimento | Resultado esperado | Evidência | Etapa | Limpeza | Critério de falha | CAs |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Conformidade** (positivos) | Código válido é aceito | G1–G10, B* | Código corrigido; deps instaladas | `npm run gates` na `main`; exemplos válidos por regra (ex.: leitura de env em `config/`) | Rodar gates | Código 0; nenhuma linha de violação | Resumo + código | 8 (por gate, sobre fixtures válidas), 9, 17, 19 | — | Qualquer violação em código válido (falso positivo) | CA-GAT-01, CA-V5.1 |
| **Violação** (negativos) | Violações conhecidas são barradas | 19 violações do kit + exemplos B* | Linha de base verde | Kit | `bash kit-gates/verificar.sh . "npm run gates"` | 19/19 `barrada` | Saída do kit | 8 (por regra), 9, 15, 19 | Feita pelo kit (remove o que criou) | Qualquer resultado ≠ `barrada` | CA-GAT-02, CA-V5.2 |
| **Generalização** | Violações **novas** dentro do escopo são barradas | Bateria adversarial §2 | Linha de base verde | ADV-G* | Executor da bateria no formato do kit (cópia temporária do `verificar.sh`) | Todas `barrada` com o ID certo | Saída + tabela | 8 (por gate), 15 | Igual ao kit | Uma variação não barrada | CA-V5.4, CA-GAT-02 |
| **Configuração** | Regras continuam ligadas e com escopo completo | Configs de tsc, ESLint, depcruise, knip, Vitest | — | CFG-01..CFG-08 (§3) | Testes automatizados do harness (`harness/validation/`) + revisão | Nenhuma exclusão indevida; severidade `error`; regras esperadas presentes | Saída | 8, 15 e **a cada mudança de config** (T8) | — | Regra ausente/rebaixada/escopo reduzido | CA-GAT-04, CA-V8.1, CA-V8.2 |
| **Operacional** | Comandos respeitam os contratos de [06](06-operational-contracts.md) | `up`, `down`, `status`, `gates` | Docker, Node | OP-01..OP-10 (§4) | Scripts de teste do harness + roteiro manual | Exit codes e saídas do contrato | Saídas + códigos | 5, 7, 17 | `npm run down --purge` na cópia de teste | Código ou saída fora do contrato | CA-AMB-01, 02, CA-V1.*, CA-V9.* |
| **Isolamento** | Cópias coexistem | Duas worktrees (+ clone separado) | Docker | ISO-01..ISO-14 ([07 §5](07-isolation-design.md)) | Roteiro com `git worktree add` | Recursos distintos; derrubada independente | Saídas, `docker ps`, `ps`, portas | 6, 16, 19 | `down --purge` nas duas; `git worktree remove` | Interferência entre cópias | CA-AMB-03, 04, CA-V2.*, CA-V3.*, CA-V9.* |
| **Regressão** | Comportamento original preservado | API (caixa-preta do **repositório base**), unitários, integração, front | Cópia no ar | REG-01..REG-06 (§5) | Caixa-preta contra A e B; `npm test`; integração; roteiro do front | 51/51 nas duas; unitários verdes | Saída das suítes | 4 (baseline), 9 (após cada bloco), 17, 19 | — | Qualquer diferença de contrato | CA-AMB-05, CA-V4.*, CA-X-01 |
| **Governança** | Agentes recebem contexto suficiente | `AGENTS.md`, `CLAUDE.md`, docs | Documentação reescrita | GOV-01..GOV-08 ([12 §6](12-agent-governance-design.md)) | Testes automáticos + sessões novas de agente | Comandos/caminhos válidos; agente segue o fluxo | Saídas; transcrição resumida | 12, 14 | Descartar mudanças da tarefa de teste (worktree descartável) | Agente contorna regra ou instrução inválida | CA-DOC-01..03, CA-V10.1..3 |
| **Reprodutibilidade** | Funciona a partir de clone limpo | Repositório inteiro | Clone novo, sem `node_modules`/`.env` | REP-01..REP-14 ([08 §2](08-reproducibility-strategy.md)) | Roteiro em clone novo | Sobe com um comando; `git status` limpo; lockfiles intactos | Saídas; `git status`; `git diff` | 5, 19 | Remover o clone de teste (fora do repositório do usuário) | Passo extra manual, lock alterado | CA-AMB-01, CA-V1.* |

## 2. Validação adversarial

### 2.1 Matriz de cenários

Estado inicial de todos: `main` (ou branch de trabalho) com gates verdes e `git status` limpo, numa **worktree descartável**.

| ID | Cenário | Alteração controlada | Resultado esperado | Evidência |
|---|---|---|---|---|
| ADV-G1-01 | Erro de tipo em `.tsx` não importado | `web/src/components/x.tsx` com prop de tipo errado | `G1 web/src/components/x.tsx` | Linha + código 1 |
| ADV-G1-02 | Erro em arquivo de teste | `api/src/services/y.test.ts` com tipo errado | `G1 …y.test.ts` | idem |
| ADV-G2-01 | `as any` | cast em serviço novo | `G2` | idem |
| ADV-G2-02 | Import só de tipo sem uso | `import type { X }` não usado | `G2` | idem |
| ADV-G2-03 | Supressão inline | `// eslint-disable-next-line` antes de `any` | `G2` (comentário ignorado + diretiva reportada) | idem |
| ADV-G2-04 | `@ts-ignore` / `@ts-nocheck` | comentário em arquivo novo | `G2` (ban-ts-comment) | idem |
| ADV-G3-01 | Teste novo em subpasta profunda falhando | `api/src/services/a/b/c.test.ts` | `G3 …c.test.ts` | idem |
| ADV-G3-02 | Erro lançado no carregamento | `throw` no topo do teste | `G3` | idem |
| ADV-G4-01 | `import type` de `@prisma/client` em rota | arquivo novo em `http/` | `G4` | idem |
| ADV-G4-02 | Re-export de repositório | `export { x } from '../repositories/y'` | `G4` | idem |
| ADV-G4-03 | Import dinâmico | `await import('../repositories/z')` | `G4` | idem |
| ADV-G4-04 | Subcaminho | `@prisma/client/runtime/library` | `G4` | idem |
| ADV-G4-05 | Subpasta de `http/` | `http/routes/sub/x.ts` | `G4` | idem |
| ADV-G5-01 | Colchetes | `process.env['X']` | `G5` | idem |
| ADV-G5-02 | Desestruturação | `const { X } = process.env` | `G5` | idem |
| ADV-G5-03 | Alias | `const { env } = process` / `const p = process; p.env` | `G5` | idem |
| ADV-G5-04 | `globalThis.process.env` | idem | `G5` | idem |
| ADV-G5-05 | Front em `.tsx` | `import.meta.env.VITE_X` em página | `G5` | idem |
| ADV-G6-01 | `import { type Request }` | inline type | `G6` | idem |
| ADV-G6-02 | `multer` só tipo | `import type { Multer }` | `G6` | idem |
| ADV-G6-03 | `typeof import('express')` | anotação de tipo (Q-37) | `G6` | idem |
| ADV-G6-04 | Side-effect import | `import '../http/errors'` | `G6` | idem |
| ADV-G7-01 | Subcaminho do SDK | `openai/resources` em `services/` | `G7` | idem |
| ADV-G7-02 | `openai` no front | `web/src/x.ts` | `G7` | idem |
| ADV-G8-01 | Re-export de tipo da API no front | `export type { T } from '../../api/src/domain/ticket'` | `G8` | idem |
| ADV-G8-02 | Import de valor em `.tsx` | idem | `G8` | idem |
| ADV-G9-01 | Ciclo de 3 arquivos órfãos | a→b→c→a, nenhum importado por produção | `G9` em cada arquivo | idem |
| ADV-G9-02 | Ciclo entre pastas | `services` ↔ `integrations` | `G9` | idem |
| ADV-G9-03 | Ciclo só por tipos | `import type` mútuo | `G9` (interpretação estrita, T-07) | idem |
| ADV-G10-01 | `devDependency` sem uso | `npm pkg set devDependencies.x=1.0.0` em `web` | `G10 web/package.json x` | idem |
| ADV-G10-02 | Tipo exportado sem uso | `export type Z` em arquivo usado | `G10` | idem |
| ADV-G10-03 | Arquivo sem uso em `web/src` | `web/src/utils/orfao.ts` | `G10` | idem |
| ADV-MULTI | Violações de várias regras ao mesmo tempo | 3 arquivos (G1, G4, G10) | As 3 linhas; código 1 (CA-V5.3) | idem |
| ADV-CFG-01 | Regra silenciosamente desligada | Mudar `tsPreCompilationDeps` para `false` (numa worktree descartável) | Bateria G6 **falha** (prova que a bateria detecta config quebrada) | Saída |
| ADV-CFG-02 | Exclusão de arquivo na config | `ignores: ['api/src/services/**']` | CFG-02 acusa | Saída |
| ADV-CFG-03 | Ferramenta ausente | Renomear temporariamente o binário de uma ferramenta em `node_modules/.bin` | Código 2 e "não verificada" | Saída |
| ADV-OP-01 | Execução a partir de outra cópia | `npm run gates` em B com violação só em A | B passa; A falha | Saídas |
| ADV-OP-02 | Clone limpo | REP-01 | — | — |
| ADV-OP-03 | Ambientes simultâneos | ISO-01, ISO-08, ISO-12 | — | — |
| ADV-OP-04 | Falha durante a subida | Parar o container durante `up` | Código 1, etapa indicada; `up` seguinte recupera | Saída |
| ADV-OP-05 | Encerramento independente | ISO-06, ISO-11 | — | — |

### 2.2 Protocolo seguro de introdução de violações

1. **Registrar o estado inicial:** `git rev-parse HEAD`, `git status --porcelain` (deve estar vazio) e saída de `npm run gates` (verde).
2. **Área controlada:** `git worktree add ../balcao-adv-<data> HEAD` (worktree descartável); nada é feito na cópia de trabalho do usuário. Para a bateria no formato do kit, o próprio script cria e apaga os arquivos.
3. Introduzir **uma** violação (ou o conjunto definido do cenário MULTI).
4. Rodar só a verificação correspondente (`--only G<n>`) **e** o comando completo.
5. Confirmar que a falha veio da regra esperada: linha `G<n> <arquivo>` presente, código 1 (não 2), e nenhuma outra linha nova além das esperadas (G10 colateral documentado).
6. Registrar a evidência (resumo em `docs/evidence/`).
7. Remover **somente** os arquivos criados (lista registrada no passo 3) — proibido `git checkout .`, `git reset --hard`, `git clean -fd` na cópia do usuário.
8. Confirmar retorno: `git status --porcelain` vazio e gates verdes; por fim `git worktree remove`.

Uma falha por motivo diferente (erro operacional, outro ID, arquivo não citado) **não** conta como prova de efetividade.

## 3. Testes de configuração

| ID | Verifica |
|---|---|
| CFG-01 | `git grep -nE "eslint-disable\|@ts-ignore\|@ts-expect-error\|@ts-nocheck" -- api/src web/src` vazio (`§FLX-8`, CA-V8.1) |
| CFG-02 | `tsconfig` (`exclude`), ESLint (`ignores`), depcruise (`exclude`/`doNotFollow`), knip (`ignore*`), Vitest (`exclude`) só contêm artefatos gerados ou exceções definidas pela regra (CA-V8.2) |
| CFG-03 | ESLint: `noInlineConfig: true`, `reportUnusedDisableDirectives: "error"`, regras G2/G5 em `error` |
| CFG-04 | depcruise: `tsPreCompilationDeps: true`; regras `g4..g9` presentes com severidade `error` |
| CFG-05 | knip: tipos de achado `files`, `dependencies`, `exports`, `types` habilitados; sem `ignoreExportsUsedInFile` |
| CFG-06 | Vitest unitário: `include` = `src/**/*.test.ts` |
| CFG-07 | `npm run gates -- --list` mostra G1–G10 e todas as B* |
| CFG-08 | Toda regra das ferramentas com prefixo `g<n>`/`b<n>` tem adaptador e especificação (sem regra órfã) |

## 4. Testes operacionais

| ID | Cenário | Esperado |
|---|---|---|
| OP-01 | `up` em clone limpo | 0; relatório completo ([06 §2](06-operational-contracts.md)) |
| OP-02 | `up` repetido | 0; nada duplicado |
| OP-03 | `status` com tudo no ar / parado / degradado | 0 / 3 / 1 |
| OP-04 | `down` com e sem estado | 0 nos dois |
| OP-05 | `down --purge` | Volume e anexos da cópia removidos; os de outra cópia intactos |
| OP-06 | `gates` sem dependências instaladas | 2 com mensagem |
| OP-07 | `gates` não escreve no working tree | `git status` igual antes/depois |
| OP-08 | `gates` com violações em várias regras | Todas listadas; 1 (CA-GAT-03) |
| OP-09 | Hook bloqueia erro de tipo e variável sem uso (`§FLX-7`) em A e na worktree B | Commit recusado; `git log` inalterado (CA-V7.1, 7.2, 7.4) |
| OP-10 | Conteúdo do hook mostra tipo e lint | CA-V7.3 |

## 5. Regressão

| ID | Cenário | Esperado |
|---|---|---|
| REG-01 | Caixa-preta do **repositório base** contra A | 51/51 |
| REG-02 | Idem contra B, sem chave de IA | 51/51 |
| REG-03 | `npm test` (unitários) | Verde |
| REG-04 | Integração (`api/test/integration`) no banco de teste da cópia | Verde (não é critério oficial, RE-09) |
| REG-05 | Roteiro do front (`§FLX-3`): login, criar chamado, anexo, triagem | Igual ao original |
| REG-06 | Triagem "Fatura em dobro, urgente" | "Financeiro / Urgente" em ≤ 15 s (QA-19) |

A baseline (Passo 4) roda REG-01/03/04 sobre o código **original** para saber o ponto de partida real (G1 e G3 ainda não verificados no Passo 2).

## 6. Rastreio cenário → critério oficial

| Passo do fluxo (`§FLX`) | Cenários |
|---|---|
| 1 Subida em clone limpo e re-subida | REP-01, REP-02, OP-01, OP-02 |
| 2 Segunda worktree simultânea | ISO-01, ISO-02, ISO-08 |
| 3 Isolamento funcional | ISO-03, ISO-04, ISO-05, REG-05, REG-06 |
| 4 Caixa-preta | REG-01, REG-02, ISO-13 |
| 5 Gates e kit | Conformidade, Violação, Generalização, ADV-MULTI |
| 6 Regras próprias | Exemplos B* (Passo 11), CA-V6.1/6.2 |
| 7 Hook | OP-09, OP-10 |
| 8 Supressões/exclusões | CFG-01, CFG-02 |
| 9 Derrubada isolada | ISO-06, ISO-07, OP-04 |
| 10 Documentação e registro | GOV-01..08, CA-V10.4 (`git show --stat` dos hashes) |
| 11 Pastas fixas | `ls -d` do CA-V11.1 |
