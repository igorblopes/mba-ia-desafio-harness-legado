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
3. instala as dependências de `api/` e `web/` com `npm ci` (nunca `npm install`; os lockfiles não mudam), só quando necessário;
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

**Caixa-preta**, com o ambiente no ar, a partir da raiz:

```bash
cd blackbox && npm ci && npm test
```

## Gates

Um único comando, a partir da raiz, roda todas as verificações e termina com uma linha por violação (`<regra> <arquivo>`):

```bash
npm run gates                    # execução integral (a que vale)
npm run gates -- --list          # catálogo: regras, estado e ferramentas
npm run gates -- --only G1,G2    # execução parcial, sempre rotulada como tal
npm run test:gates               # testes do próprio executor
npm run test:mandatory           # efetividade de G1–G10 (131 cenários numa cópia descartável)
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

As ferramentas novas são devDependencies da raiz e entram com `npm run up` (ou `npm ci` na raiz). Comentários `eslint-disable` e `@ts-ignore` não têm efeito, e a cada execução o comando confere que nenhuma configuração foi desligada ou enfraquecida: se foi, o resultado é erro (código 2), nunca aprovação.

**Estado atual:** as dez regras estão implementadas e validadas, e o código as respeita: `npm run gates` termina `APROVADO`, com código 0, e o `kit-gates/` barra as 19 violações com a linha de base verde. As violações antigas foram corrigidas no código, sem mexer nas regras; o que mudou e por quê está em [`docs/remediation/`](docs/remediation/12-remediation-summary.md). Detalhes dos gates em [`docs/gates/mandatory/`](docs/gates/mandatory/01-mandatory-gates-overview.md).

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
