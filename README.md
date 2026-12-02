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
5. aplica as migrations, cria e migra o banco de testes `balcao_test` e roda a seed (que pode rodar quantas vezes for preciso);
6. sobe a API, o worker de triagem e o front em segundo plano e só diz `READY` depois que cada um responde;
7. imprime os endereços, o banco, a pasta de anexos, os PIDs e as contas, e devolve o terminal.

Rodar `npm run up` de novo com tudo no ar não duplica nada: os serviços saudáveis são mantidos e só o que caiu é reiniciado. Os logs ficam em `.balcao/logs/` (`api.log`, `worker.log`, `web.log`, `up.log`).

Endereços padrão: front em http://localhost:5173, API em http://localhost:4000, banco em `127.0.0.1:5432` (banco `balcao`, usuário e senha `balcao`). Abra o front por `localhost`, não por `127.0.0.1` (CORS).

| Comando | O que faz | Códigos de saída |
|---|---|---|
| `npm run up` | Sobe ou reconcilia o ambiente | 0 pronto · 1 falha (etapa indicada) · 2 pré-requisito/configuração · 130 interrompido |
| `npm run status` | Mostra o estado real de cada componente (`npm run status -- --json` para scripts) | 0 pronto · 1 degradado · 3 parado |
| `npm run down` | Encerra API, worker, front e o container do banco, **mantendo os dados** | 0 encerrado · 1 algo não pôde ser encerrado |
| `npm run down -- --purge` | Igual, e apaga o volume do banco (os dados) | idem |
| `npm run test:env` | Testes operacionais do ciclo de vida numa cópia descartável (o ambiente precisa estar parado) | 0 todos aprovados |

Detalhes: [docs/infrastructure/](docs/infrastructure/03-operational-lifecycle.md).

### Subida manual (alternativa)

Os comandos individuais continuam funcionando, com os valores padrão: `docker compose up -d` na raiz; em `api/`, `npm ci`, `cp .env.example .env`, `npm run db:migrate`, `npm run seed`, `npm run dev` e, em outro terminal, `npm run worker`; em `web/`, `npm ci` e `npm run dev`. Processos iniciados assim não são gerenciados por `npm run down`, e `npm run up` se recusa a subir enquanto eles estiverem no ar.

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

## Problemas comuns

- **`ERRO [pré-requisitos]`**: a mensagem diz o que era esperado, o que foi encontrado e como resolver. Nada foi criado.
- **`porta N ocupada por um processo que não pertence a este ambiente`**: outro programa (ou outra cópia) está na porta. Descubra o dono com `lsof -i :N` (ou `ss -ltnp`) e encerre-o se for seguro, ou rode `npm run down` na outra cópia. O harness nunca encerra processos pela porta.
- **`há processos desta cópia sem registro do harness`**: há uma API, worker ou front desta pasta iniciados à mão (`npm run dev`). Encerre-os (Ctrl+C no terminal deles) e rode `npm run up`.
- **Algum serviço não ficou pronto**: a mensagem mostra o fim do log. Corrija a causa e rode `npm run up` de novo; o banco e os dados são mantidos. `npm run status` mostra o que está de pé.
- **Chamado fica "Em triagem" para sempre**: o worker caiu. `npm run status` mostra `DEGRADED`; `npm run up` reinicia só ele.
- **Erro de CORS no navegador**: abra o front em `http://localhost:5173`, e não em `127.0.0.1`.
- **Os anexos sumiram**: eles ficam em `/tmp/balcao/uploads`, que é apagado quando a máquina reinicia.
- **Quero começar do zero**: `npm run down -- --purge` apaga o banco desta cópia; o próximo `npm run up` recria tudo. Não é necessário para repetir a seed.
