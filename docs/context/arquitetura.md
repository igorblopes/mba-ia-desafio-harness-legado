# Arquitetura para agentes

> Nível 1. Descreve o código **como está** (conferido em 2026-12-02 sobre `9966cfd`, imports levantados por busca em `api/src` e `web/src`). O que é barrado por máquina leva o ID do gate; o que não é, está marcado como **convenção**. A arquitetura original (AS-IS) está em [discovery/04](../discovery/04-architecture-as-is.md) e o plano (TO-BE) em [architecture/03](../architecture/03-architecture-to-be.md): ambos são histórico.

## 1. Componentes e processos

| Componente | Entrada | O que faz | Processo |
|---|---|---|---|
| API | `api/src/main.ts` | HTTP em `/api/*`: login e cadastro (JWT), chamados, respostas, anexos, sugestão de resposta por IA, estatísticas, health | `tsx` (via `npm run up`) |
| Worker de triagem | `api/src/jobs/triage-worker.ts` | A cada `TRIAGE_INTERVAL_MS` (padrão 2000 ms) pega chamados pendentes, classifica com a IA (categoria e prioridade) e grava | Processo separado da API; fala com ela só pelo banco |
| Front | `web/src/main.tsx` | Telas de login, cadastro, lista, novo chamado, detalhe e estatísticas | Vite |
| Banco | `docker-compose.yml` | Postgres 16, um por cópia (`balcao-<id da cópia>`) | Container |
| IA | `api/src/integrations/ai-client.ts` | Modo `fake` (palavras-chave, sem chave) por padrão; `openai` só com `AI_MODE=openai` | Dentro da API e do worker |

Fluxos de negócio (estados do chamado, papéis, regras): [discovery/05](../discovery/05-business-flows.md) — descreve o comportamento, que não mudou; os caminhos de arquivo citados lá são do código antigo.

```mermaid
flowchart LR
    subgraph web["web/src"]
        pages["pages/, components/"] --> wapi["api/ (apiFetch, sessão)"]
        pages --> utils["utils/"]
        wapi --> wcfg["config/env.ts (API_URL)"]
    end
    subgraph api["api/src"]
        main["main.ts"] --> comp["composition.ts"]
        main --> app["http/app.ts + routes/ + middlewares/"]
        comp --> svc["services/"]
        comp --> repo["repositories/ (Prisma)"]
        app --> svc
        svc --> dom["domain/ (tipos, DomainError)"]
        svc -. "só tipo (interface)" .-> repo
        svc --> integ["integrations/ (IA)"]
        svc --> cfg["config/"]
        app --> cfg
        repo --> cfg
        job["jobs/triage-worker.ts"] --> repo
        job --> integ
        job --> cfg
    end
    wapi -- "HTTP /api/*" --> app
    repo --> db[("Postgres da cópia")]
    integ --> openai[["openai (só modo openai)"]]
```

## 2. Mapa do repositório

| Caminho | Responsabilidade | Restrições principais | Testes | Contexto |
|---|---|---|---|---|
| `api/src/main.ts` | Sobe a API e encerra com SIGTERM/SIGINT | Pasta/entrada fixa (não mover) | — | [api.md](api.md) |
| `api/src/composition.ts` | Raiz de composição: liga serviços aos repositórios Prisma | Único lugar da API que importa repositório concreto (B2) | — | [api.md](api.md) |
| `api/src/config/` | Única leitura de `process.env` (`env.ts` valida com zod; `runtime.ts` sem banco) | G5, B1 (exceção da própria regra) | — | [api.md](api.md) |
| `api/src/domain/` | Tipos do chamado e `DomainError` | Sem dependências de outras camadas (**convenção**, GAP-015) | — | [api.md](api.md) |
| `api/src/http/` | `app.ts`, `routes/` (fábricas que recebem serviços), `middlewares/auth.ts`, `errors.ts` (DomainError → status) | G4; sem `openai` (G7) | `http/errors.test.ts` | [api.md](api.md) |
| `api/src/services/` | Regras de negócio | G6 (nem só tipo); B2 (só tipo de repositório) | `*.test.ts` ao lado | [api.md](api.md) |
| `api/src/repositories/` | Acesso ao banco (Prisma); `prisma.ts` é o cliente compartilhado; `lifecycle.ts` fecha a conexão | Única camada com `@prisma/client` em runtime (B2) | `api/test/integration/` | [api.md](api.md) |
| `api/src/integrations/` | Cliente de IA (fake e openai) | Único lugar do `openai` (G7) | `ai-client.test.ts` | [api.md](api.md) |
| `api/src/jobs/triage-worker.ts` | Entrada e composição do worker | Processo separado; não mover | — | [api.md](api.md) |
| `api/prisma/` | `schema.prisma`, migrations, `seed.ts` (idempotente) | Não editar migration aplicada (**convenção**) | — | [api.md](api.md) |
| `api/test/integration/` | Testes com banco (`<banco>_test`) | Fora dos critérios do brief | — | [api.md](api.md) |
| `web/src/main.tsx` | Rotas do front | Pasta/entrada fixa | — | [web.md](web.md) |
| `web/src/api/` | Única camada de rede e sessão do front | B3 | — | [web.md](web.md) |
| `web/src/config/env.ts` | Única leitura de `import.meta.env` (`API_URL`) | G5, B1 | — | [web.md](web.md) |
| `web/src/pages/`, `components/`, `utils/` | Telas, componentes, formatação e mensagens | B3, G8 | — | [web.md](web.md) |
| `blackbox/` | Suíte caixa-preta: o contrato da API | **Não editar** (o avaliador usa a do repositório base) | 51 testes | [operacao.md](operacao.md) |
| `harness/env/` | `up`, `down`, `status` e testes de ciclo de vida e isolamento | Mudança exige `npm run test:env` e `npm run test:isolation` | `harness/env/tests/` | [operacao.md](operacao.md) |
| `harness/gates/` | Executor de gates, adaptadores, plugin ESLint `balcao`, checagem de integridade | Mudança semântica exige revisão fundamentada + kit | `harness/gates/tests/` | [gates.md](gates.md) |
| `harness/violacoes/` | Exemplos versionados de violação de B1–B3 (`.modelo`) | Exemplos **inválidos de propósito**: não copiar como padrão | `npm run gates:exemplos` | [gates.md](gates.md) |
| `kit-gates/` | Kit oficial de avaliação | **Nunca editar** | — | [operacao.md](operacao.md) |
| `eslint.config.mjs`, `.dependency-cruiser.cjs`, `api/knip.json`, `web/knip.json` | Configuração dos gates | Não mexer para o código passar; mudança exige kit | `npm run test:mandatory`, `npm run test:custom` | [gates.md](gates.md) |
| `.githooks/pre-commit` | Hook (G1, G2, G4–G9, B1–B3) | Ativado por `npm run up` | — | [operacao.md](operacao.md) |
| `package.json` e `package-lock.json` (raiz, `api/`, `web/`, `blackbox/`) | Manifests e lockfiles | Só mudam com pedido; instalar com `npm ci` | — | [operacao.md](operacao.md) |
| `AGENTS.md`, `CLAUDE.md`, `docs/context/` | Instruções dos agentes | Mudança exige sessão nova para valer | — | [governanca.md](governanca.md) |
| `docs/` (demais pastas) | Requisitos, diagnóstico, planos, evidências por passo | Histórico não é instrução | — | [README.md](README.md) |

Pastas e entradas fixas do brief (o avaliador planta violações nelas; não renomear nem mover): `api/src/main.ts`, `api/src/config/`, `api/src/domain/`, `api/src/http/`, `api/src/services/`, `api/src/repositories/`, `api/src/integrations/`, `api/src/jobs/triage-worker.ts`, `web/src/`, `web/src/main.tsx` e o padrão `api/src/**/*.test.ts`.

## 3. Fronteiras (quem pode importar quem)

As regras valem para imports **diretos**; dependência transitiva (ex.: `main.ts → composition.ts → repositories/`) é permitida. "Só tipo" = `import type` ou import de interface que o TypeScript apaga.

| Origem | Destino | Relação | Restrição | Gate |
|---|---|---|---|---|
| `api/src/http/` | `services/`, `domain/`, `config/` | Permitida (é o que existe hoje) | — | — |
| `api/src/http/` | `repositories/`, `@prisma/client` | **Proibida**, inclusive só tipo | Rota chama serviço | G4 |
| `api/src/services/` | `domain/`, `integrations/`, `config/`, outros serviços | Permitida | — | — |
| `api/src/services/` | `repositories/` | **Só tipo** (a interface); a instância chega pelo construtor | Valor (instância concreta) proibido | B2 |
| `api/src/services/` | `express`, `multer`, `api/src/http/` | **Proibida**, inclusive só tipo | Serviço não conhece transporte | G6 |
| `api/src/repositories/` | `@prisma/client`, `./prisma`, `domain/`, `config/env` | Permitida (única camada com o banco) | — | B2 |
| `api/src/composition.ts` | `repositories/` (concretos), `services/`, `http/app` (tipo) | Permitida (raiz de composição) | Não importa `repositories/prisma.ts` | B2 |
| `api/src/jobs/*.ts` | `repositories/` (concretos, menos `prisma.ts`), `integrations/`, `config/` | Permitida (entrada e composição do worker) | Sem `@prisma/client` direto | B2 |
| `api/src/jobs/` | `api/src/http/`, `express` | Não usado hoje | **Convenção** (worker é processo separado; GAP-014) | — |
| qualquer arquivo fora de `api/src/integrations/` | `openai` | **Proibida** | — | G7 |
| `api/src/domain/` | qualquer camada | Não usado hoje | **Convenção** (GAP-015) | G9 se gerar ciclo |
| qualquer arquivo em `api/src` (fora de `config/`) | `process.env` | **Proibida** | Leia de `config/` | G5 |
| `web/src/pages/`, `components/`, `utils/` | `web/src/api/`, `utils/`, `components/` | Permitida | — | — |
| `web/src` fora de `api/` | `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, pacote HTTP, `localStorage`, `sessionStorage`, `API_URL` | **Proibida** | Crie a função em `web/src/api/` | B3 |
| `web/src/api/` | `web/src/config/env.ts` | Permitida | — | — |
| qualquer arquivo em `web/src` (fora de `config/`) | `import.meta.env` | **Proibida** | — | G5 |
| qualquer arquivo em `web/` | qualquer arquivo de `api/` | **Proibida**, inclusive só tipo | Duplique o tipo no front (`web/src/api/*.ts`) | G8 |
| `api/src`, `web/src` | qualquer ciclo | **Proibido**, inclusive ciclo só de tipo | — | G9 |
| `api/src`, `web/src` fora de `config/` | literal de endereço, porta, URL de banco, pasta de dados | **Proibido** | Acrescente à `config/` | B1 |

## 4. Onde colocar cada coisa

| Preciso de… | Lugar | Não coloque em |
|---|---|---|
| Rota nova | Fábrica em `api/src/http/routes/<recurso>.ts` que recebe o serviço; registrar em `api/src/http/app.ts` | `controllers/` (não existe) | <!-- check-docs: ignorar -->
| Regra de negócio, validação de entrada (zod), permissão por papel/posse | Serviço em `api/src/services/` | Rota |
| Consulta ou escrita no banco | Método num repositório de `api/src/repositories/` (interface + classe Prisma + instância exportada) | Serviço, rota, job |
| Ligar um serviço novo | `api/src/composition.ts` e o tipo `AppServices` em `api/src/http/app.ts` | Dentro do serviço |
| Erro de negócio | `throw new DomainError('<código>', mensagem)`; status novo só em `api/src/http/errors.ts` (mudaria o contrato: precisa de pedido) | `HttpError` em serviço |
| Variável de ambiente, porta, endereço, pasta | `api/src/config/runtime.ts` (sem banco) ou `config/env.ts` (validada) | Qualquer outro arquivo |
| Chamada a IA | `api/src/integrations/ai-client.ts` | Serviço com `openai` |
| Tela ou componente | `web/src/pages/` ou `web/src/components/`, chamando funções de `web/src/api/` | — |
| Chamada nova à API pelo front | Função em `web/src/api/<recurso>.ts` usando `apiFetch` de `client.ts` | Página |
| Tipo compartilhado entre API e front | Uma cópia em cada lado | Import de `api/` no front |
