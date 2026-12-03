# Balcão

Central de chamados. Clientes abrem chamados, uma IA faz a triagem (categoria e prioridade) em segundo plano, atendentes assumem, respondem e resolvem, e o admin acompanha as estatísticas.

- `api/`: API em Express + Prisma e o worker de triagem.
- `web/`: front em React + Vite.
- `blackbox/`: testes caixa-preta da API.

## Pré-requisitos

- Linux ou macOS (no Windows, use WSL 2 com o clone dentro do Linux; Windows nativo não foi validado)
- Node.js 22.12 ou superior (há um `.nvmrc` na raiz) e o npm que vem com ele
- Git
- Docker com `docker compose` (v2), com o daemon acessível sem `sudo`

A subida confere tudo isso antes de criar qualquer coisa e diz o que falta.

## Como subir

Na raiz do clone:

```bash
npm run up
```

Esse único comando, sem nenhum passo antes:

1. confere os pré-requisitos e a configuração;
2. cria `api/.env` a partir de `api/.env.example` (ou só corrige as chaves que ele gerencia, preservando as suas);
3. instala as dependências de `api/` e `web/` com `npm ci` (nunca `npm install`; os lockfiles não mudam), só quando necessário, e ativa o hook de pre-commit do repositório ([Hook de pre-commit](#hook-de-pre-commit));
4. sobe o Postgres 16 (`docker compose`, publicado só em `127.0.0.1`) e espera ele ficar saudável;
5. aplica as migrations, cria e migra o banco de testes (`<banco>_test`) e roda a seed (que pode rodar quantas vezes for preciso);
6. sobe a API, o worker de triagem e o front em segundo plano e só diz `READY` depois que cada um responde e o front é aceito pela API (CORS);
7. imprime a instância, os endereços, o banco, a pasta de anexos, os recursos Docker, os PIDs e as contas, e devolve o terminal.

Rodar `npm run up` de novo com tudo no ar não duplica nada: os serviços saudáveis são mantidos e só o que caiu é reiniciado. Os logs ficam em `.balcao/logs/` (`api.log`, `worker.log`, `web.log`, `up.log`).

Os endereços **são os que a subida imprime**: cada cópia recebe portas próprias (faixa 20000–32767), um banco próprio (`balcao_<pasta>_<hash>`, usuário e senha públicos `balcao`) e uma pasta de anexos própria (`.balcao/uploads` dentro da cópia). As portas ficam gravadas em `.balcao/instance.json` e se repetem nas próximas subidas. Abra o front por `localhost`, não por `127.0.0.1` (CORS).

### Várias cópias ao mesmo tempo

Cada clone ou worktree é uma instância independente, identificada pelo caminho da pasta (`<pasta>-<hash>`), sem nenhuma configuração:

```bash
cd copia-a && npm run up                       # 1ª cópia
git worktree add ../copia-b && cd ../copia-b
npm run up                                     # 2ª cópia: portas, banco (outro Postgres), anexos e worker próprios
```

`npm run down` numa cópia encerra só o que a subida dela iniciou; as outras continuam funcionando. Detalhes, limites e diagnóstico: [docs/isolation/](docs/isolation/10-isolation-summary.md).

| Comando | O que faz | Códigos de saída |
|---|---|---|
| `npm run up` | Sobe ou reconcilia o ambiente | 0 pronto · 1 falha (etapa indicada) · 2 pré-requisito/configuração · 130 interrompido |
| `npm run status` | Mostra o estado real de cada componente (`npm run status -- --json` para scripts) | 0 pronto · 1 degradado · 3 parado |
| `npm run down` | Encerra API, worker, front e o container do banco, **mantendo os dados** | 0 encerrado · 1 algo não pôde ser encerrado |
| `npm run down -- --purge` | Igual, e apaga o volume do banco e a pasta de anexos desta cópia | idem |
| `npm run test:env` | Testes operacionais do ciclo de vida numa cópia descartável | 0 todos aprovados |
| `npm run test:isolation` | Testes de isolamento com várias cópias descartáveis ao mesmo tempo | 0 todos aprovados |

Variáveis opcionais (uso avançado): `BALCAO_API_PORT`, `BALCAO_WEB_PORT`, `BALCAO_DB_PORT` fixam portas; `BALCAO_INSTANCE` troca o identificador da cópia.

Detalhes: [docs/infrastructure/](docs/infrastructure/03-operational-lifecycle.md).

### Subida manual (alternativa)

Os comandos individuais continuam funcionando, com os valores padrão (portas 4000/5173/5432, banco `balcao`, anexos em `/tmp/balcao/uploads`; servem para **uma** cópia só): `docker compose up -d` na raiz; em `api/`, `npm ci`, `cp .env.example .env`, `npm run db:migrate`, `npm run seed`, `npm run dev` e, em outro terminal, `npm run worker`; em `web/`, `npm ci` e `npm run dev`. Processos iniciados assim não são gerenciados por `npm run down`, e `npm run up` se recusa a subir enquanto eles estiverem no ar.

## Contas da seed

| Papel | E-mail | Senha |
|---|---|---|
| admin | `admin@balcao.dev` | `Admin@123` |
| atendente | `agente@balcao.dev` | `Agente@123` |
| cliente | `cliente@balcao.dev` | `Cliente@123` |

## IA

Por padrão a API usa o modo fake (`AI_MODE=fake` no `.env`), que classifica os chamados por palavras-chave e não precisa de chave nenhuma. Para usar a OpenAI, coloque `AI_MODE=openai` e preencha `OPENAI_API_KEY`.

## Testes

**Unitários**, dentro de `api/` (não precisam de banco):

```bash
npm test
```

**Integração**, dentro de `api/`, com o ambiente no ar (`npm run up` já cria e migra o banco `balcao_test`):

```bash
npm run test:integration
```

**Caixa-preta**, com o ambiente no ar, a partir da raiz. A suíte usa `http://localhost:4000` se `API_URL` não for informado, e essa não é a porta da sua cópia: passe o endereço da API que `npm run up` (ou `npm run status`) imprime:

```bash
cd blackbox && npm ci && API_URL=http://localhost:<porta da API> npm test
```

## Gates

Um único comando, a partir da raiz, roda todas as verificações e termina com uma linha por violação (`<regra> <arquivo>`):

```bash
npm run gates                    # execução integral (a que vale)
npm run gates -- --list          # catálogo: regras, estado e ferramentas
npm run gates -- --only G1,G2    # execução parcial, sempre rotulada como tal
npm run test:gates               # testes do próprio executor
npm run test:mandatory           # efetividade de G1–G10 (131 cenários numa cópia descartável)
npm run test:custom              # efetividade de B1–B3 (59 cenários + duas cópias concorrentes)
npm run gates:exemplos           # os seis exemplos de violação de B1–B3, julgados pelo kit-gates/verificar.sh
npm run test:adversarial         # validação adversarial (72 cenários: formas equivalentes, JS, .d.ts, tags, catálogo, ambiente)
```

Códigos: `0` aprovado, `1` violações, `2` incompleto ou erro operacional (ferramenta ausente, configuração inválida, regra não implementada), `130`/`143` interrompido. O comando não instala nada, não altera arquivos e não precisa do ambiente no ar.

| Regra | O que verifica | Ferramenta (versão) | Configuração |
|---|---|---|---|
| G1 | Zero erro de tipo em `api/` e `web/` | `tsc` de cada app (5.9.3) | `api/tsconfig.json`, `web/tsconfig.json` |
| G2 | Lint sem erro e sem warning | ESLint 10.16.0 + typescript-eslint 8.74.0 | `eslint.config.mjs` |
| G3 | Unitários da API passam | Vitest 5.0.3 | `api/vitest.config.mts` |
| G4 | `api/src/http` não importa Prisma nem `repositories` | dependency-cruiser 18.9.0 | `.dependency-cruiser.cjs` |
| G5 | `process.env` só em `api/src/config`, `import.meta.env` só em `web/src/config` | ESLint, regra local `balcao/g5-env-access` | `eslint.config.mjs` |
| G6 | `api/src/services` não importa express, multer nem `api/src/http` | dependency-cruiser | `.dependency-cruiser.cjs` |
| G7 | `openai` só em `api/src/integrations` | dependency-cruiser | `.dependency-cruiser.cjs` |
| G8 | `web/` não importa `api/` | dependency-cruiser | `.dependency-cruiser.cjs` |
| G9 | Nenhum import circular em `api/src` e `web/src` | dependency-cruiser | `.dependency-cruiser.cjs` |
| G10 | Nenhum arquivo, export ou dependência sem uso | knip 6.50.0 | `api/knip.json`, `web/knip.json` |
| B1 | Nenhum endereço, porta, URL de banco ou pasta de dados fixo fora de `api/src/config/` e `web/src/config/` | ESLint, regra local `balcao/b1-valor-de-instancia-fixo` | `eslint.config.mjs` |
| B2 | Só `api/src/repositories/` acessa o banco; repositórios concretos só em `api/src/composition.ts` e nas entradas de `api/src/jobs/` | dependency-cruiser, regras `b2-*` | `.dependency-cruiser.cjs` |
| B3 | Rede (`fetch`, clientes HTTP, WebSocket…), sessão (`localStorage`) e `API_URL` do front só em `web/src/api/` | ESLint, regra local `balcao/b3-rede-fora-da-camada-api` | `eslint.config.mjs` |

As ferramentas novas são devDependencies da raiz e entram com `npm run up` (ou `npm ci` na raiz). Comentários `eslint-disable` e `@ts-ignore` não têm efeito, e a cada execução o comando confere que nenhuma configuração foi desligada ou enfraquecida: se foi, o resultado é erro (código 2), nunca aprovação.

**Estado atual:** as dez regras obrigatórias e as três próprias (B1–B3) estão implementadas e validadas, e o código as respeita: `npm run gates` termina `APROVADO`, com código 0, e o `kit-gates/` barra as 19 violações com a linha de base verde. As violações antigas foram corrigidas no código, sem mexer nas regras ([`docs/remediation/`](docs/remediation/12-remediation-summary.md); as das regras próprias em [`docs/gates/custom/04`](docs/gates/custom/04-remediation-and-regression.md)). Detalhes: [`docs/gates/mandatory/`](docs/gates/mandatory/01-mandatory-gates-overview.md) e [`docs/gates/custom/`](docs/gates/custom/01-custom-gates-overview.md).

### Gates próprios

Além de G1–G10, o comando oficial exige três regras do Balcão (B1, B2, B3), escolhidas a partir de problemas reais deste repositório ([por quê](docs/gates/custom/01-custom-gates-overview.md)). Elas rodam nas mesmas execuções do ESLint e do dependency-cruiser e aparecem na lista final como `B1 <arquivo>`, `B2 <arquivo>`, `B3 <arquivo>`. Se uma delas for desligada, enfraquecida ou removida do catálogo, o resultado é erro (código 2), nunca aprovação.

**Como demonstrar uma violação** (cada exemplo está versionado em [`harness/violacoes/`](harness/violacoes/); passo a passo completo e saídas esperadas em [`docs/gates/custom/06`](docs/gates/custom/06-violation-demonstrations.md)). Com o `git status` limpo e `npm run gates` aprovado:

| Regra | Introduzir a violação | Resultado de `npm run gates` | Restaurar |
|---|---|---|---|
| B1 | `cp harness/violacoes/B1-a-url-fixa-no-front/arquivos/web/src/api/relatorio-url.ts.modelo web/src/api/relatorio-url.ts` (uma URL `http://localhost:4000/...` fixa no front) | código 1, linha `B1 web/src/api/relatorio-url.ts` | `rm web/src/api/relatorio-url.ts` |
| B2 | `cp harness/violacoes/B2-a-job-com-prisma/arquivos/api/src/jobs/contagem-falhas.ts.modelo api/src/jobs/contagem-falhas.ts` (um job que abre o próprio `PrismaClient`) | código 1, linha `B2 api/src/jobs/contagem-falhas.ts` | `rm api/src/jobs/contagem-falhas.ts` |
| B3 | `cp harness/violacoes/B3-a-fetch-na-pagina/arquivos/web/src/pages/ExportarPage.tsx.modelo web/src/pages/ExportarPage.tsx` (uma página com `fetch` e `API_URL`) | código 1, linha `B3 web/src/pages/ExportarPage.tsx` | `rm web/src/pages/ExportarPage.tsx` |

Cada arquivo novo também gera uma linha `G10` (arquivo sem uso); a linha da regra própria é a que demonstra a regra. Depois de restaurar, `npm run gates` volta a `APROVADO`, código 0. Para rodar os seis exemplos de uma vez, com o juiz do próprio kit: `npm run gates:exemplos`.

### Hook de pre-commit

`npm run up` ativa o hook (`git config core.hooksPath .githooks`; vale para o clone e para todas as worktrees). A cada `git commit`, [`.githooks/pre-commit`](.githooks/pre-commit) roda `node harness/gates/run.mjs --only G1,G2,G4,G5,G6,G7,G8,G9,B1,B2,B3` — inclui **G1 (tipo)** e **G2 (lint, que pega variável sem uso)** — e bloqueia o commit se algo falhar. Testes (G3) e código sem uso (G10) ficam para `npm run gates` antes de publicar. O hook analisa a árvore de trabalho inteira. Ele precisa estar versionado como executável: se for adicionado a partir do Windows, rode `git update-index --chmod=+x .githooks/pre-commit`.

## Documentação para agentes

O `CLAUDE.md` original mandava rodar comandos que não existem (`npm run migrate`), usar `any`, matar processos pela porta, rodar `npm install` sempre e fixar as portas 4000/5173/5432. Ele foi substituído (Passo 12):

- [`AGENTS.md`](AGENTS.md) (até 60 linhas) é a porta de entrada de qualquer agente: comandos, contas, regras de camada com o ID de cada gate, proibições e como concluir uma tarefa. O [`CLAUDE.md`](CLAUDE.md) só o importa (`@AGENTS.md`).
- [`docs/context/`](docs/context/README.md) tem o detalhe por assunto (arquitetura, API, front, operação, gates, padrões, governança), aberto só quando a tarefa pede.
- `node harness/validation/check-docs.mjs` confere se os caminhos, links e scripts citados nessas instruções existem.

Diagnóstico, decisões e o que mudou instrução por instrução: [`docs/context-engineering/`](docs/context-engineering/README.md) e [ADR-017](docs/architecture/adr/ADR-017-arquitetura-de-contexto-para-agentes.md). Depois de mudar as instruções, abra uma sessão nova do agente: a sessão aberta continua com a versão antiga.

## Registro de incidentes

**[docs/incidentes.md](docs/incidentes.md)** registra os erros reais dos agentes durante a construção do harness: o que aconteceu, qual mudança no harness (gate, hook, script, teste ou documento para agentes) impede a repetição e o hash do commit dessa mudança (`git show --stat <hash>`). Hoje são 10 incidentes, 8 com a prevenção já commitada; o INC-010 (hook versionado sem bit de execução) está aberto.

- Detalhe de cada incidente (causa, proteções que falharam, evidência, validação): `docs/incidentes/INC-NNN.md`.
- Ações corretivas e preventivas e seu estado: [docs/incidentes/acoes.md](docs/incidentes/acoes.md).
- Como registrar e investigar um incidente novo, quando encerrar e como os aprendizados voltam para o `AGENTS.md`, os gates e os testes: [docs/incidentes/processo.md](docs/incidentes/processo.md) e o [modelo](docs/incidentes/modelo.md).

## Problemas comuns

- **`ERRO [pré-requisitos]`**: a mensagem diz o que era esperado, o que foi encontrado e como resolver. Nada foi criado.
- **`[PORTAS] … -> …`**: a porta gravada estava ocupada por outro programa e a cópia mudou de porta sozinha. Use os endereços novos. O harness nunca encerra processos pela porta.
- **`porta N (definida em BALCAO_…_PORT) ocupada`**: você fixou uma porta que está em uso; escolha outra ou remova a variável.
- **`outra operação … está em andamento nesta cópia`**: já há um `npm run up`/`down` rodando nesta pasta; espere ou interrompa-o.
- **`há processos desta cópia sem registro do harness`**: há uma API, worker ou front desta pasta iniciados à mão (`npm run dev`). Encerre-os (Ctrl+C no terminal deles) e rode `npm run up`.
- **Algum serviço não ficou pronto**: a mensagem mostra o fim do log. Corrija a causa e rode `npm run up` de novo; o banco e os dados são mantidos. `npm run status` mostra o que está de pé.
- **Chamado fica "Em triagem" para sempre**: o worker caiu. `npm run status` mostra `DEGRADED`; `npm run up` reinicia só ele.
- **Erro de CORS no navegador**: abra o front pelo endereço `http://localhost:<porta>` impresso pela subida, e não por `127.0.0.1`.
- **Copiei a pasta inteira (com `.env` e `.balcao/`)**: a cópia nova percebe que o estado é de outra pasta e gera identidade, portas, banco e `.env` próprios; nada da original é reutilizado nem encerrado.
- **Vou mover ou apagar a pasta**: rode `npm run down` nela antes. Se esquecer, as outras cópias avisam "instância órfã" com o comando para remover o container.
- **Quero começar do zero**: `npm run down -- --purge` apaga o banco e os anexos desta cópia; o próximo `npm run up` recria tudo. Não é necessário para repetir a seed.
