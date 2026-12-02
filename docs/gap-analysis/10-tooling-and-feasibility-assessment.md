# 10 — Ferramentas, Viabilidade, Generalização, Falsos Positivos e Negativos (6.26–6.30)

> Nenhuma ferramenta foi instalada. As **sondas** abaixo usaram as ferramentas já instaladas (`dependency-cruiser` 18.9.0, `eslint` 10.16.0, `typescript-eslint` 8.74.0) com configurações **temporárias**, numa cópia `git archive` de `b4a85c6` fora do repositório, apagadas depois; arquivos de violação plantados só nessa cópia e removidos. Servem como prova de viabilidade e de conformidade atual — **não** são a implementação, que é do Passo 11. Evidências: EVD-P10-010..012.

## 1. Capacidades verificadas

| Capacidade | Fonte | Resultado |
|---|---|---|
| depcruise distingue dependência que só existe antes da compilação (import de interface/tipo) | `node_modules/dependency-cruiser/types/restrictions.d.mts` (`preCompilationOnly`, "Only returned when the tsPreCompilationDeps is set to 'specify'"), `options.d.mts:203` (`tsPreCompilationDeps?: boolean \| "specify"`) | **Confirmado por sonda**: com `'specify'`, `import type { TicketRepository }` e `import { TicketRepository }` usado só como tipo **não** casam `preCompilationOnly: false`; `import { ticketRepository }` (valor) e `await import('../repositories/prisma')` casam (EVD-P10-010) |
| Com `'specify'`, as regras G4/G6–G9 continuam vendo imports só de tipo | sonda: `import type { Request } from 'express'` num serviço → `g6-servicos-sem-http` | **Confirmado** (mesma sonda; nenhuma regra obrigatória mudou de resultado no código atual) |
| `@prisma/client` em runtime (`import`, `require`) × só tipo | sonda | `import { Prisma }` (valor) e `require('@prisma/client')` casam; `import type { User }` não casa |
| ESLint seleciona literais por regex (`Literal[value=/…/]`, `TemplateElement[value.raw=/…/]`), `listen(<número>)`, `{ port: <número> }` | sonda com `no-restricted-syntax` | **Confirmado**: 6 formas barradas (EVD-P10-012) |
| ESLint `no-restricted-globals` cobre `window.fetch`/`globalThis.localStorage` | sonda | **Não**: só o identificador global nu (`fetch(...)`) — exige regra própria com AST (FN encontrado) |
| Adaptadores do executor reconhecem regra própria | `harness/gates/adapters/eslint.mjs:18-19` (tudo que não é `balcao/g5-*` vira **G2**); `adapters/depcruise.mjs:16-19` (exige prefixo `g<n>-`) | **Exigem ajuste** no Passo 11: mapear `balcao/b<n>-*` → `B<n>` e `b<n>-*` → `B<n>`. Regras core (`no-restricted-syntax`) seriam classificadas como G2 — por isso B1 e B3 devem ser regras **do plugin local**, com nome próprio |
| Catálogo aceita `B<n>` | `harness/gates/lib/catalog.mjs:19` (`OWN_RULE_RE`) | Pronto desde o Passo 7 |
| Integridade da config do depcruise | `harness/gates/checks/config-integrity.mjs:166` exige `tsPreCompilationDeps === true` | **Precisa mudar** para aceitar `'specify'` (mesmo efeito para as regras obrigatórias) e conferir as regras `b2-*`; exige reexecução do kit (brief §Dicas) |

## 2. Seleção preliminar das ferramentas (6.27)

| Candidato | Alternativas | Ferramenta recomendada | Justificativa | Limitação |
|---|---|---|---|---|
| CAND-01 → B1 | `no-restricted-syntax` (core); Semgrep (ferramenta nova); script com regex sobre o texto | **Regra `balcao/b1-valor-de-instancia-fixo` no plugin ESLint local** (`harness/gates/eslint-plugin-balcao`), na mesma execução da unidade `eslint` | Reaproveita parser TS, escopo e execução já existentes; nome próprio permite o adaptador separar B1 de G2; trata literais e *template literals* pela AST (sem falso positivo em comentário); opção `allow` idêntica à da G5 (exceção definida pela regra, não `ignores`) | Valor montado em partes (`'localhost' + ':' + 4000`) ou vindo de outro módulo não é visto |
| CAND-02 → B2 | ESLint `no-restricted-imports` (não distingue valor de tipo usado só como tipo sem `import type`; não segue `require`/`import()` com a mesma resolução); script; regra de lint com tipos | **dependency-cruiser**, regras `b2-*` em `.dependency-cruiser.cjs`, com `tsPreCompilationDeps: 'specify'` | Já resolve módulos (aliases, reexport, `import()`, `require`) para G4/G6–G9; `preCompilationOnly` separa tipo de valor sem lint com tipos; a mesma unidade `depcruise` roda tudo de uma vez | Opção global compartilhada com G4/G6–G9 (validar com `test:mandatory` + kit) |
| CAND-03 → B3 | `no-restricted-globals` + `no-restricted-imports` (FN com `window.fetch`); depcruise (só imports) | **Regra `balcao/b3-rede-fora-da-camada-api` no plugin ESLint local** | Uma regra cobre chamadas globais diretas e via `window`/`globalThis`/`self`, e o import de `API_URL`; mesma execução do ESLint | Acesso por alias de variável (`const f = window['fe' + 'tch']`) |

**Ferramentas consideradas:** 6 (ESLint core, plugin ESLint local, dependency-cruiser, Semgrep, script Node/regex, lint com tipos do typescript-eslint). **Recomendadas:** 2, ambas já instaladas (plugin ESLint local sobre ESLint 10.16.0; dependency-cruiser 18.9.0). **Nenhuma dependência nova**, nenhum manifesto ou lockfile alterado pelo Passo 11 por causa das regras próprias.

## 3. Generalização (6.28)

| Regra | Propriedade (não ocorrência) | Variações planejadas que não dependem dos arquivos atuais |
|---|---|---|
| B1 | Qualquer valor de instância literal fora de `config/` | arquivo **novo** em qualquer pasta de `api/src`/`web/src` (inclusive pasta nova); `'localhost:NNNN'`, `127.0.0.1`, `0.0.0.0`, `[::1]`; outros hosts com porta fixa (`http://api:4000`); *template literal* com porta fixa; `postgres://`/`postgresql://`; `listen(NNNN)`; `{ port: NNNN }`; `/tmp/...` e `/var/...` |
| B2 | Persistência encapsulada, qualquer camada fora de `repositories/` | `@prisma/client` via `import`, `require`, `import()` e reexport (`export * from '@prisma/client'`); subcaminho `@prisma/client/runtime/...`; repositório concreto em `services/`, `integrations/`, `domain/`, `config/`, `utils/` ou pasta nova; import do módulo de conexão a partir de `jobs/`; arquivo novo em `jobs/` |
| B3 | Rede e sessão do front pela camada `api/` | `fetch`, `window.fetch`, `globalThis.fetch`, `self.fetch`, `new XMLHttpRequest`, `new WebSocket`, `new EventSource`, `localStorage`/`sessionStorage` (diretos e via `window`), `import { API_URL }` e `import * as env from '../config/env'`, em páginas, componentes, `utils/` e pastas novas, `.ts` e `.tsx` |

Nenhuma regra depende de nome de arquivo atual, hash ou lista de ocorrências. As únicas referências a caminhos são as **fronteiras semânticas** (`config/`, `repositories/`, `composition.ts` + `jobs/` como raízes de composição, `web/src/api/`), justificadas em cada spec.

## 4. Falsos positivos (6.29)

| Candidato | Possível falso positivo | Causa | Prevenção |
|---|---|---|---|
| B1 | Log `http://localhost:${port}` em `main.ts` | Host com porta interpolada | Padrão exige **porta numérica literal** após `:` — sonda: `main.ts` não acusado |
| B1 | URL de documentação/exemplo em texto de erro | Literal com porta | Aceito como violação (raro); mensagem diz para mover para `config/` |
| B1 | Testes unitários com URL fixa (ex.: CORS) | Teste precisa de valor | Teste usa valor de `config/` ou constante sem porta; hoje nenhum teste tem literal (busca EVD-P10-013) |
| B1 | Rota da API `'/api/tickets'` | Caminho começa com `/` | Só `/tmp` e `/var` contam como pasta de dados |
| B1 | Comentário com `localhost:4000` | Texto | Regra AST ignora comentários |
| B2 | Interface de repositório importada por serviço | Import sem `type` | `preCompilationOnly` (sonda: não acusado) |
| B2 | `import type { User } from '@prisma/client'` em teste (`auth-service.test.ts:3`) | Tipo do modelo | Só runtime conta (`preCompilationOnly: false`) |
| B2 | `prisma/seed.ts` usando `PrismaClient` | Fora de `api/src` | Escopo `api/src` (seed é script de infraestrutura, fora da camada da aplicação; brief não fixa a seed como camada) |
| B2 | Worker novo em `jobs/` precisando de repositório | Raiz de composição | `jobs/` é raiz permitida (só o módulo de conexão fica restrito a `repositories/`) |
| B3 | `URL.createObjectURL`, `document.createElement('a')` na página de download | APIs do navegador que não são rede | Só `fetch`/`XMLHttpRequest`/`WebSocket`/`EventSource`/storage contam |
| B3 | `web/src/config/env.ts` | Define `API_URL` | Fora do escopo (exceção que define a regra) |

## 5. Falsos negativos (6.30)

| Candidato | Possível falso negativo | Causa | Mitigação |
|---|---|---|---|
| B1 | `'localhost' + ':' + 4000`, `[host, port].join(':')` | Valor montado | Aceito; documentado; revisão (B1 cobre as formas observadas no histórico) |
| B1 | `` `http://127.0.0.1:${5173}` `` | Porta literal dentro da interpolação (sonda: **não** acusado) | Passo 11: tratar `TemplateLiteral` cujas expressões são literais numéricos — validar |
| B1 | Constante fixa importada de pasta não-`config` | Valor fora de literal local | O literal da constante é acusado onde estiver |
| B1 | Pasta de dados em `os.tmpdir()` | Chamada, não literal | Aceito; ISO de anexos cobre o fluxo atual |
| B2 | `require(variavel)` | Dinâmico | Aceito (limite da análise estática) |
| B2 | Objeto Prisma recebido por injeção sem import | Sem aresta (L-DC-01) | Aceito |
| B2 | Raiz de composição que repassa `prisma` para um serviço | Valor injetado | Só a `repositories/` exporta repositórios; o módulo de conexão fica restrito |
| B3 | `const f = window['fe' + 'tch']` | Acesso computado | Aceito |
| B3 | Biblioteca HTTP nova (ex.: `ky`) importada numa página | Não é global | Passo 11: incluir **import de pacote HTTP** fora de `web/src/api/` como forma proibida — validar lista mínima (`axios`, `ky`, `ofetch`, `superagent`) ou critério por uso |
| Todas | Regra desligada na config | Configuração | Estender `config-eslint` e `config-depcruise` com canário de B1–B3 (GAP-027) |

## 6. Viabilidade (6.26)

| Regra | Viabilidade | Depende de comprovação no Passo 11 |
|---|---|---|
| B1 | **Alta** — regra AST no plugin que já implementa a G5 | FN de *template literal* com porta interpolada literal; mapeamento no adaptador |
| B2 | **Alta com restrição** — sonda confirmou detecção, tipo × valor e conformidade atual | Troca de `true` para `'specify'` sem efeito colateral nas 131 + 19 verificações; ajuste da `config-depcruise`; mapeamento `b2-` no adaptador |
| B3 | **Alta** — sonda confirmou detecção no código atual; formas via `window` exigem a regra própria | Implementar a regra AST; decidir a lista de pacotes HTTP |
