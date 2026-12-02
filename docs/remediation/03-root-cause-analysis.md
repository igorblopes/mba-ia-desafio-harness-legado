# 03 — Análise de Causa Raiz

> Só causas sustentadas pelo código de `282a4bf`. Onde a origem histórica não pode ser comprovada, isso é dito. As oito perguntas de 6.5 estão respondidas por grupo de causa (uma causa costuma gerar várias linhas).

## RC-01 — Rotas montavam a própria composição (G4: VIO-001..005; parte de G2)

1. **Comportamento:** `http/routes/*.ts` importavam `repositories/*` (e `repositories/prisma`) para instanciar serviços no topo do módulo (`new TicketService(ticketRepository, replyRepository)`) ou consultar o banco direto (`health`, `stats`, `/me`).
2. **Por quê existe:** não havia lugar para ligar serviços a implementações; cada rota fazia isso. Health, stats e `/me` nunca ganharam serviço.
3. **Responsabilidade mal posicionada:** composição (escolher implementações) e acesso a dados (agregações de `stats`, `SELECT 1`, `findById`) estavam na camada HTTP.
4. **Fronteira comprometida:** http → repositories/Prisma (BND da arquitetura TO-BE).
5. **Dependência a reorganizar:** a seta http → repositories deixa de existir; quem liga serviços a repositórios é uma raiz de composição chamada por `main.ts`.
6. **Consumidores:** `http/app.ts` (montava as rotas), `main.ts`, testes de integração (usam os singletons de repositório).
7. **Abstração existente:** os serviços já recebiam repositórios por construtor (interfaces `TicketRepository` etc.); faltavam só `HealthService`, `StatsService` e o método de perfil.
8. **Correção:** rotas viram fábricas que recebem serviços; `createApp(services)`; `api/src/composition.ts` instancia tudo; agregação de stats vai para `StatsRepository` + `StatsService`; `SELECT 1` para `HealthRepository` + `HealthService`; `/me` para `AuthService.getProfile`.

Cinco porquês (stats): a rota importava Prisma → porque fazia `groupBy` → porque não havia serviço de estatística → porque a rota foi escrita como consulta direta → porque o projeto não tinha convenção de onde ficam consultas de leitura. A convenção agora é a regra G4 + a raiz de composição.

## RC-02 — Serviços lançavam erros HTTP (G6: VIO-015..018)

1. **Comportamento:** `ticket-service.ts` e `attachment-service.ts` lançavam `HttpError(status, code, msg)` importado de `http/errors`; `attachment-service.upload` recebia `Request` do express e lia `req.file` (multer) e `req.user`.
2. **Por quê:** o único tipo de erro com status no projeto era `HttpError`, e os serviços o reaproveitaram. O upload foi escrito em cima do objeto da requisição.
3. **Responsabilidade:** escolher status HTTP é da camada http; a regra de negócio só sabe *o que* falhou.
4. **Fronteira:** services → http e services → express (BND).
5. **Dependência:** services → `domain/errors` (novo); http → `domain/errors` para traduzir.
6. **Consumidores:** rotas (via `asyncHandler` → `errorHandler`), testes unitários (que conferiam `status`), `fakeTicketService` do teste de anexos.
7. **Contrato existente:** o campo `code` já era o `error` da resposta; `EmailTakenError`/`InvalidCredentialsError` já mostravam o padrão de erro de domínio traduzido na rota.
8. **Correção:** `DomainError(code, message)` com os seis códigos usados; o `errorHandler` mapeia código → status (mesmos pares); o upload recebe `(user, ticketId, file)` com um tipo de arquivo próprio do serviço; a rota converte o arquivo do multer.

## RC-03 — Leitura de ambiente espalhada (G5: VIO-006..014)

1. **Comportamento:** cada módulo lia `process.env`/`import.meta.env` com o seu padrão.
2. **Por quê:** `config/env.ts` só cobria `DATABASE_URL`, `NODE_ENV` e `CORS_ORIGIN` (este último acrescentado no Passo 6). Não há como saber por que os demais ficaram fora; o efeito é verificável.
3. **Responsabilidade:** resolver configuração (e padrões) é de `config/`.
4. **Fronteira:** qualquer camada → ambiente do processo.
5. **Dependência:** consumidores → `config/`.
6. **Consumidores:** `main.ts`, middleware de auth, upload, IA (por chamada), worker; no front, cliente, upload e download.
7. **Contrato existente:** `config/env.ts` (zod). Não serve para tudo: valida `DATABASE_URL` na carga e os testes unitários não têm banco nem `.env`.
8. **Correção:** `config/runtime.ts` para o que não depende do banco (mesmos padrões; IA lida a cada chamada, como antes); `web/src/config/env.ts` exporta `API_URL`.

## RC-04 — Função utilitária no módulo errado (G9: VIO-022)

`formatTicketRef` morava em `ticket-service.ts`, que importa `notification-service.ts`, que importava `formatTicketRef` de volta. O próprio `ticket-service` não usa a função. A referência curta do chamado é conceito do domínio: foi para `domain/ticket.ts`. Nenhum consumidor além de `notification-service` e do teste.

## RC-05 — Rota reimplementava a integração de IA (G7: VIO-019; G5: VIO-007; G10: VIO-025; VIO-042)

A rota `suggest-reply` criava o cliente `OpenAI` e lia `AI_MODE`/`OPENAI_API_KEY`, enquanto `integrations/ai-client.ts` tinha um `suggestReply` equivalente, sem uso e com **outro prompt**. Causa: duplicação (a origem não é verificável). Correção: `ReplySuggestionService` chama `suggestReply` da integração, e o prompt e o retorno da integração passaram a ser os da rota (o que a API responde hoje). Uma causa, quatro linhas.

## RC-06 — Tipos compartilhados por import entre apps (G8: VIO-020/021; G10: VIO-030)

O front importava tipos de `api/src/domain/ticket`. O contrato real entre front e API é o JSON da HTTP; os tipos do front passaram a ser declarados em `web/src/api/tickets.ts`. Com isso `TriageStatus` deixou de ter uso fora do domínio da API.

## RC-07 — Código e dependências mortos (G10: VIO-023, 024, 026..029, 043, 051)

Duas implementações de SLA sem chamador (`legacy-sla.ts`, `calculateSlaDeadline`), `formatCurrency`, `lodash` e `axios` declarados sem import, e símbolos exportados só para uso interno. Causa: sobras sem verificação automática (a G10 não existia). Correção: remoção ou retirada do `export`; nenhuma funcionalidade usava esses itens (busca por referência e caixa-preta).

## RC-08 — Tipagem frouxa (G2: VIO-031..033, VIO-050)

`any` nas bordas (requisição com `user`, payload do JWT, linhas do Prisma, `catch (e: any)`), variáveis de `catch` sem uso e o parâmetro `_next` exigido pela aridade do tratador de erro do Express. Causa: falta de tipos para o que o middleware anexa à requisição e para os retornos com `include` do Prisma. Correção: `currentUser(req)` tipado a partir do que `requireAuth` anexa; `Prisma.ReplyGetPayload`/`TicketWhereInput` nos repositórios; `unknown` + estreitamento nos `catch`; `next` passou a ter uso real (delegar quando a resposta já começou).

## Impacto (6.6)

| Violação (causa) | Componentes afetados | Impacto atual | Risco da correção | Severidade |
|---|---|---|---|---|
| RC-01 (G4) | 5 rotas, app, main | Rotas acopladas ao banco; impossível testar sem Postgres | Alto: toca todas as rotas | Alta |
| RC-02 (G6) | 2 serviços, 2 testes, tratador de erro | Serviços presos ao HTTP | Médio: `instanceof` e status de erro | Alta |
| RC-03 (G5) | 9 arquivos | Padrões divergentes, isolamento frágil | Baixo | Alta |
| RC-04 (G9) | 2 serviços | Ordem de carga frágil | Baixo | Alta |
| RC-05 (G7) | rota, integração | SDK fora da integração; dois prompts | Médio (DP-10) | Alta |
| RC-06 (G8) | 2 arquivos do front | Front quebra se o domínio da API mudar | Baixo | Alta |
| RC-07 (G10) | 14 arquivos, 2 lockfiles | Ruído, superfície de dependências | Médio (lockfile) | Média |
| RC-08 (G2) | 16 arquivos | Erros de tipo escondidos | Médio (quantidade) | Alta |
