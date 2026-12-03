# AGENTS.md — Balcão

Porta de entrada de qualquer agente. É curto de propósito: o detalhe de cada assunto está no mapa [docs/context/README.md](docs/context/README.md) (tarefa → documento).

O Balcão é uma central de chamados. `api/`: API Express + Prisma/Postgres e o worker de triagem por IA, um processo separado (`api/src/jobs/triage-worker.ts`; IA em modo fake por padrão). `web/`: front React + Vite. `blackbox/`: suíte caixa-preta, o contrato da API (rotas, corpos, status e erros não mudam). `harness/`: subida isolada por cópia e executor dos gates. `kit-gates/`: kit oficial de avaliação.

## Comandos (na raiz da cópia)

| Comando | Para quê |
|---|---|
| `npm run up` | Sobe tudo: dependências com `npm ci`, banco, migrations, seed, API, worker, front e hook. Pode repetir. Use os endereços que ele imprime |
| `npm run status` | Estado real e endereços desta cópia (linha `Front … · API …`) |
| `npm run down` | Encerra só o que esta cópia subiu e mantém os dados (`-- --purge` apaga banco e anexos: só se o humano pedir) |
| `npm run gates` | Execução integral G1–G10 e B1–B3. Código 0 aprovado, 1 violações (`<regra> <arquivo>`), 2 erro ou incompleto. `npm run gates -- --only G4,B2` só para iterar |
| `npm test` (em `api/`) | Unitários da API (`api/src/**/*.test.ts`, sem banco) |
| `cd blackbox && npm ci && API_URL=<API> npm test` | Caixa-preta contra esta cópia; `<API>` é o endereço que `npm run status` mostra |
| `npm run test:regression` | Regressão funcional integrada (tipos, build, unitários, integração, fluxos por HTTP e no navegador, caixa-preta, gates) contra esta cópia no ar; rode ao mudar comportamento da API, do worker ou do front |
| `bash kit-gates/verificar.sh . "npm run gates"` | Kit oficial; exige `git status` limpo; obrigatório depois de mexer em configuração de gate |
| `node harness/validation/check-docs.mjs` | Confere links, caminhos e comandos de `AGENTS.md`, `CLAUDE.md` e `docs/context/`; rode sempre que mudar um deles (não é gate nem script npm) |

Contas da seed (públicas, só para desenvolvimento): `admin@balcao.dev` / `Admin@123`, `agente@balcao.dev` / `Agente@123`, `cliente@balcao.dev` / `Cliente@123`.

## Regras de camada (barradas por `npm run gates`; o ID aparece na falha)

- `api/src/http/` chama serviços; não importa `@prisma/client` nem `api/src/repositories/` (G4).
- `api/src/services/` não importa `express`, `multer` nem `api/src/http/`, nem só tipo (G6). Erro de negócio é `DomainError` (`api/src/domain/errors.ts`).
- Banco só em `api/src/repositories/`; o repositório concreto só é ligado em `api/src/composition.ts` ou na entrada do job em `api/src/jobs/`, e o serviço o recebe pelo construtor (B2).
- `process.env` só em `api/src/config/`, `import.meta.env` só em `web/src/config/` (G5). Endereço, porta, URL de banco e pasta de dados fixos também só nessas pastas (B1).
- `openai` só em `api/src/integrations/` (G7). Nada em `web/` importa de `api/`, nem tipo (G8). Nenhum import circular (G9).
- No front, `fetch`, `localStorage`/`sessionStorage` e `API_URL` só em `web/src/api/` (B3).
- Zero erro de tipo (G1); lint sem erro nem warning, sem `any` explícito nem variável ou import sem uso (G2); unitários passam (G3); nenhum arquivo, export ou dependência sem uso (G10).

## Proibido

- Esconder violação: `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, tag JSDoc `@public`/`@beta`/`@alias`, `git commit --no-verify`, excluir arquivo da análise (trocar a extensão para JS ou mudar de pasta também não tira) ou mexer em `eslint.config.mjs`, `.dependency-cruiser.cjs`, `api/knip.json`, `web/knip.json` ou `harness/gates/` para o código passar. Corrija o código.
- Editar `kit-gates/` ou `blackbox/`; mudar o comportamento da API; mover as pastas fixas listadas em `ENUNCIADO.md`.
- `npm install` ou `npm update` sem pedido do humano (reescrevem `package-lock.json`); instale com `npm ci` ou `npm run up`.
- Encerrar processo pela porta (`kill -9`), `docker compose down -v`, remover container ou volume que não é desta cópia, mexer em outra cópia.
- `git reset --hard`, `git clean`, `git checkout -- .` ou `git stash` sobre trabalho que não é seu; versionar `api/.env`, `.balcao/` ou segredos.

## Como trabalhar

1. Rode `git status` (preserve o que já estava alterado) e abra o contexto da área no mapa [docs/context/README.md](docs/context/README.md).
2. Mude o mínimo, na camada certa, copiando o padrão de [docs/context/padroes.md](docs/context/padroes.md).
3. Rode os testes da área e `npm run gates` até código 0. Falhou? Leia `docs/specifications/gates/<ID>.md` (`<ID>` é a regra da linha, ex.: `G4`) e corrija a causa.
4. Concluído é: gates com código 0, testes pertinentes rodados, `git status` só com o que você quis mudar e um relato do que rodou e do que ficou pendente ([docs/context/governanca.md](docs/context/governanca.md)).
5. Pedido conflita com uma regra acima? Diga qual e pare antes de mudar o código.

## Incidentes

Falha não planejada que revelou defeito de gate, teste, instrução, isolamento ou operação (não a que um gate pegou na hora, nem violação plantada em teste): guarde a evidência (comando, revisão, saída), registre em `docs/incidentes.md` seguindo `docs/incidentes/processo.md`, corrija dentro do escopo e proponha a prevenção. Não encerre incidente sem evidência.

Mudou este arquivo? Sessões e subagentes já abertos continuam com a versão antiga: abra uma sessão nova.
