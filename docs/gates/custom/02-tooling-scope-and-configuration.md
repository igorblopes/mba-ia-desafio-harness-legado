# 02 — Ferramentas, configuração e escopo dos gates próprios

> Passo 11. Cobre os temas "Tooling and Configuration" e "Enforcement Scope". Visão geral: [01](01-custom-gates-overview.md).

## 1. Ferramentas

Nenhuma ferramenta nova. As três regras reutilizam as ferramentas e as execuções que já rodam G2/G5 e G4/G6–G9.

| Regra | Ferramenta | Versão | Instalação | Execução (unidade do catálogo) |
|---|---|---|---|---|
| B1 | ESLint + parser do typescript-eslint + plugin local `balcao` | 10.16.0 / 8.74.0 / plugin 1.1.0 (no repositório) | devDependencies da raiz, já existentes | `eslint` (a mesma execução de G2 e G5) e `config-eslint` (integridade) |
| B2 | dependency-cruiser | 18.9.0 | devDependency da raiz, já existente | `depcruise` (a mesma de G4, G6–G9) e `config-depcruise` |
| B3 | ESLint + plugin local `balcao` | idem B1 | idem | `eslint` e `config-eslint` |

**Manifests e lockfiles: nenhuma alteração de dependência.** O `package.json` da raiz ganhou só dois scripts (`test:custom`, `gates:exemplos`); `package-lock.json`, `api/` e `web/` estão intactos (hashes em EVD-P11-000).

Custo: as regras novas rodam dentro das execuções existentes; não há processo novo. `npm run gates` integral levou 9,3 s antes e 9,2 a 10,8 s (3 execuções: 10,8; 9,2; 10,0) depois (mesma máquina, medição por relógio; [04 §4](04-remediation-and-regression.md)).

## 2. Configuração

### B1 — `eslint.config.mjs`, bloco `balcao/b1`

```js
{
  name: 'balcao/b1',
  files: ['api/src/**/*.{ts,tsx,mts,cts}', 'web/src/**/*.{ts,tsx,mts,cts}'],
  rules: { 'balcao/b1-valor-de-instancia-fixo': ['error', { scope: ['api/src', 'web/src'], allow: ['api/src/config', 'web/src/config'] }] },
}
```

O que a regra acusa (análise da AST, nunca de comentários):

| Construção | Exemplo acusado |
|---|---|
| Texto com host local e porta | `'localhost:4000'`, `'http://127.0.0.1:4000'`, `'0.0.0.0:8080'`, `'ws://[::1]:4001'` |
| Qualquer URL com porta explícita | `'http://api:4000/x'` |
| URL de banco | `'postgres://…'`, `'postgresql://…'` (com ou sem porta) |
| Pasta de dados absoluta | `'/tmp/…'`, `'/var/…'` |
| Template literal | `` `http://localhost:${5173}` ``, `` `http://localhost:4000/${p}` `` (partes variáveis viram marcador; números e textos literais entram no valor) |
| Porta numérica | `listen(4000)`, `{ port: 5173 }`, `{ PORT: '4000' }`, `x.port = 4000` |

Não acusa: URL relativa (`/api/tickets`), `localhost` sem porta, URL sem porta (`https://exemplo.com/x`), versões e horários (`'1.2.3'`, `'12:30'`), caminhos relativos (`'tmp/arquivo'`), comentários, `listen(serverConfig.port)`.

### B2 — `.dependency-cruiser.cjs`

- `options.tsPreCompilationDeps: 'specify'` (antes `true`). Com `'specify'` o dependency-cruiser marca as dependências que só existem em tempo de compilação (`import type`, import usado só como tipo), e a regra pode ignorá-las com `preCompilationOnly: false`. Validado isoladamente: `test:mandatory` 131/131 e kit 19/19 com a opção nova antes de qualquer regra B2 (EVD-P11-B2-020/021).
- Três regras (texto integral no arquivo):

| Regra | Origem | Destino | Por quê |
|---|---|---|---|
| `b2-prisma-fora-dos-repositorios` | `^api/src/` exceto `repositories/` e `http/` | `@prisma/client`, `.prisma/client` e subcaminhos, em runtime | Só `repositories/` usa o cliente do banco |
| `b2-repositorio-concreto-fora-da-composicao` | idem, exceto também `composition.ts` e `jobs/*.ts` | `^api/src/repositories/`, em runtime | Implementação concreta só nas raízes de composição |
| `b2-conexao-fora-dos-repositorios` | idem B2-a | `^api/src/repositories/prisma\.ts$` | O módulo de conexão é interno de `repositories/`, inclusive para as raízes |

Cada regra tem `comment` com a orientação; o adaptador acrescenta esse texto ao detalhe da violação.

### B3 — `eslint.config.mjs`, bloco `balcao/b3`

```js
{
  name: 'balcao/b3',
  files: ['web/src/**/*.{ts,tsx,mts,cts}'],
  rules: { 'balcao/b3-rede-fora-da-camada-api': ['error', { scope: 'web/src', allow: ['web/src/api', 'web/src/config'] }] },
}
```

| Construção acusada fora de `web/src/api/` | Exemplo |
|---|---|
| Global de rede ou sessão (referência de valor) | `fetch(…)`, `new XMLHttpRequest()`, `new WebSocket(…)`, `new EventSource(…)`, `localStorage`, `sessionStorage` |
| O mesmo via objeto global | `window.localStorage`, `globalThis.fetch`, `self['fetch']` |
| Desestruturação do objeto global | `const { fetch: f } = window` |
| Pacote cliente HTTP | `import axios from 'axios'`, `import('ky')`, `require('got')`, reexportação; lista: axios, ky, got, superagent, node-fetch, cross-fetch, isomorphic-fetch, whatwg-fetch, undici, ofetch, redaxios, wretch, socket.io-client |
| URL base da API | `import { API_URL } from '../config/env'`, `import * as env from '../config/env'`, `export … from '../config/env'` |

Não acusa: referência só de tipo (`WebSocket | null`, `Storage`), parâmetro local chamado `fetch`, a palavra em texto ou comentário, `URL.createObjectURL`, `window.location`, outros exports de `config/`.

## 3. Escopo e exceções

| Regra | Inclui | Exceções (fazem parte da definição) | Fora do escopo (justificativa) |
|---|---|---|---|
| B1 | Todo `api/src/**` e `web/src/**` com extensão TypeScript, inclusive testes e pastas novas | `api/src/config/`, `web/src/config/` (é onde os valores devem estar) | `api/prisma/seed.ts`, `vite.config.ts`, `harness/`, `blackbox/` (ferramentas e testes externos, não o código da cópia); `.js` fora de `src` |
| B2 | Origem: todo `api/src/**` | Origem `repositories/` (a camada permitida); `composition.ts` e `jobs/*.ts` para a regra do repositório concreto (raízes) | Origem `api/src/http/`: já coberta pela G4 para Prisma e `repositories/` (evita linha duplicada; não é exclusão da verificação) |
| B3 | Todo `web/src/**` com extensão TypeScript | `web/src/api/` (a camada), `web/src/config/` (define `API_URL`) | `api/` (não é front) |

Não há nenhuma supressão por comentário (`eslint-disable` continua sem efeito: `noInlineConfig` e `reportUnusedDisableDirectives` já valiam para G2), nenhum `ignores` novo e nenhum arquivo excluído individualmente.

## 4. Integridade e fail-closed

`config-eslint` e `config-depcruise` rodam a cada execução e transformam em **ERROR (código 2)** qualquer enfraquecimento:

| Verificação | B1 | B2 | B3 |
|---|---|---|---|
| Regra presente e em `error` | sim | sim (cada uma das três) | sim |
| Opções exatas (`scope`, `allow`) | sim | — | sim |
| Escopo de arquivos: sonda em cada pasta do escopo (`api/src`, `web/src`, `web/src/api/__sonda__.ts`) recebe a regra | sim | — | sim |
| `tsPreCompilationDeps === 'specify'`, `from.pathNot` e `to.preCompilationOnly` exatos | — | sim | — |
| Canário: código que **deve** ser acusado é acusado; código que **não deve** não é | sim | sim (incluindo `import type` e `composition.ts` como "não deve") | sim |

Ferramenta ausente do `node_modules` da cópia → `BLOCKED`, código 2 (cenários B1-ERR-005, B2-ERR-006).

## 5. Integração com o executor

- O adaptador converte o nome da regra na ferramenta em ID por prefixo (`balcao/b1-…` → B1, `b2-…` → B2). Um nome do plugin sem prefixo de gate, ou com prefixo `g` diferente de G5, lança erro (fail-closed; testes em `custom-rules.test.mjs`).
- O executor exige B1–B3 além de G1–G10 (`REQUIRED_RULES`). O resumo mostra "Regras próprias exigidas ..... 3 (B1, B2, B3)".
- Decisão DEC-P11-01: numa unidade compartilhada que reprova, a regra **sem** achados próprios passa a aparecer `PASS` (antes aparecia `FAIL` com 0 violações, OC-P9-03/GAP-018). `ERROR`, `BLOCKED` e `NOT RUN` continuam se propagando para todas as regras da unidade. Teste EXEC-032. Era um item do Passo 15, antecipado porque com três regras por unidade o resumo ficaria enganoso (R-77).
- Execução parcial: `npm run gates -- --only B1,B2,B3` funciona como para G1–G10 e é rotulada `PARCIAL`.
