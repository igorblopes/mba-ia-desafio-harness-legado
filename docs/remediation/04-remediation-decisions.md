# 04 — Decisões de Remediação

> Estratégias por violação, alternativas, justificativas e trade-offs. Decisões tomadas **sem determinação direta** no brief ou nos documentos anteriores estão marcadas com ⚑ e listadas no §3 para aprovação do Igor. A decisão arquitetural relevante está em [ADR-015](../architecture/adr/ADR-015-camadas-da-api-composicao-e-erros-de-dominio.md).

## 1. Matriz (6.9)

| Violação | Alternativas | Estratégia selecionada | Justificativa | Validação |
|---|---|---|---|---|
| VIO-001..005 (G4) | (a) rotas importam um "container" global; (b) `main.ts` monta os serviços e passa para `createApp` (raiz de composição); (c) repositórios atrás de um reexport em `services/` | (b): `api/src/composition.ts` + rotas como fábricas | (a) manteria http dependendo, ainda que indiretamente, da escolha das implementações; (c) é o wrapper proibido em 6.14. Em (b), `http/` não alcança `repositories/` nem por caminho transitivo (`main → composition → repositories`; `main → http`) | G4 sem linhas; caixa-preta 51/51; contrato idêntico |
| VIO-002 (stats) | (a) método novo em `TicketRepository`; (b) `StatsRepository` separado | (b) | (a) obrigaria os repositórios falsos dos testes a implementar três métodos sem relação; leitura agregada é outra responsabilidade | `stats-service.test.ts` (ordem das chaves e `untriaged`); delta de stats igual no contrato |
| VIO-001 (health) | serviço com repositório × rota chamando função de `repositories/` | `HealthService` + `HealthRepository.ping()` | É o único jeito de a rota não conhecer o banco; serviço fino, mas é o padrão das demais rotas | `health-service.test.ts`; caixa-preta `health` |
| VIO-003 (`/me`) | `UserService` novo × método no `AuthService` | `AuthService.getProfile` | Já é o serviço que serializa usuário; evita classe nova | teste novo em `auth-service.test.ts`; caixa-preta `auth` |
| VIO-015..018 (G6) | (a) mover `HttpError` para `domain/` sem mudar; (b) classes por erro (`ForbiddenError`…); (c) `DomainError(code)` + mapa código→status em `http/` | (c) ⚑ | (a) manteria status HTTP no domínio (só muda o endereço — 6.14); (b) seis classes para o mesmo formato; (c) o código já é o campo `error` do contrato | `http/errors.test.ts` (6 pares código/status + HttpError, multer, JSON, 500); caracterização do tratador antigo (EVD-P9-005) |
| VIO-015 (upload com `Request`) | serviço recebe `Express.Multer.File` × tipo próprio | tipo próprio, não exportado, convertido na rota | `Express.Multer.File` é tipo do multer (G6 também conta tipos) | testes de anexo; FE-05/FE-06 no navegador |
| VIO-006..014 (G5) | (a) ampliar o schema zod de `env.ts`; (b) arquivo novo `config/runtime.ts` sem validação na carga | (b) ⚑ | (a) quebraria os unitários (sem `DATABASE_URL`) e mudaria a tolerância do worker a configuração faltando; (b) preserva padrões e momento de leitura | unitários sem `.env`; `test:env`/`test:isolation` |
| VIO-019, 025, 042 (G7, DP-10) | (a) manter o prompt da integração; (b) adotar o prompt da rota | (b) ⚑ | A API responde hoje com o prompt da rota; o brief proíbe mudar resposta. Também o retorno: sem `|| ''` (a rota devolvia `null` se a OpenAI devolvesse) | modo fake: texto idêntico (unitário e contrato); modo `openai` não exercitado (sem chave) |
| VIO-022 (G9) | `domain/` × `utils/` | `domain/ticket.ts` | Referência do chamado é conceito de domínio; `utils/` seria depósito genérico (6.15) | teste existente de `formatTicketRef` |
| VIO-020/021 (G8) | pacote compartilhado de tipos × tipos no front | tipos no front (só os 3 usados fora do arquivo são exportados) | Pacote compartilhado criaria dependência nova entre apps | `tsc` web; build |
| VIO-023..030, 043, 051 (G10) | remover × usar artificialmente | remover; retirar `export` | Usar só para calar o knip seria correção artificial (6.22) | G10 sem linhas; caixa-preta |
| VIO-027/028 (lockfiles) | `npm uninstall` × edição mínima do lock | `axios`: `npm uninstall` (só remoções no lock); `lodash`: remoção cirúrgica das 2 entradas ⚑ | `npm uninstall lodash` com o npm 10.9.9 acrescentou 35 anotações `"peer": true` sem relação com a remoção (37 linhas a mais, 14 a menos — EVD-P9-030; regeneração indevida, 6.40) | `npm ci` aceita os dois lockfiles sem alterá-los; diff só com remoções |
| VIO-050 (`_next`) | `_next` com supressão × usar `next` | `if (res.headersSent) return next(err)` ⚑ | Prática documentada do Express; mantém aridade 4. Diferença observável só se a resposta já começou: antes o handler lançava `ERR_HTTP_HEADERS_SENT` e o Express fechava a conexão; agora o Express fecha direto (sem o log "erro inesperado") | `http/errors.test.ts`; contrato |
| VIO-031 (`req.user`) | aumento de módulo `express-serve-static-core` × `declare global namespace Express` × função `currentUser(req)` | `currentUser(req)` em `middlewares/auth.ts` | Aumento de módulo usa pacote não declarado (knip) e toca Q-P8-03; `namespace` é barrado pelo preset do lint; a função é explícita e local | caixa-preta (todas as rotas autenticadas) |
| VIO-031 (`list(query)`) | tipar `req.query` com cast × serviço aceitar `unknown` | serviço aceita `{ status?: unknown; page?: unknown }` | O cast esconderia `?status=a&status=b` (lista); com `unknown` o comportamento antigo (422; `parseInt` de lista) fica explícito | contrato: `status` repetido/objeto, `page` lixo/negativa/lista/decimal idênticos |
| `getDetails` nulo | 404 novo × erro inesperado | erro inesperado (500), como antes | Só ocorre se o chamado sumir entre duas leituras; antes era `TypeError` na rota → 500 | revisão; unitários |

## 2. Execução × planejamento do Passo 3

| Estratégia do Passo 3 ([architecture/11](../architecture/11-violation-remediation-strategy.md)) | Resultado |
|---|---|
| Config tipada em `config/` (todas as chaves no `env.ts`) | **Ajustada**: arquivo separado `runtime.ts` (o `env.ts` valida banco na carga) |
| `http/errors` → `domain/errors` | **Ajustada**: `HttpError` ficou em `http/` (usado pelas rotas de auth para 401/409/422 de validação); o domínio ganhou `DomainError` |
| Composição em `api/src/composition` | Executada (`composition.ts`, chamada por `main.ts`) |
| `HealthService`, `StatsService`, `AuthService.me` | Executada (`getProfile`) |
| Ciclo: `NotificationService` recebe dado ou interface em `domain/` | **Ajustada**: a função foi para `domain/` (mais simples; nenhum dado novo) |
| IA atrás de `integrations` com prompt da rota (DP-10) | Executada |
| Tipos do front em `web/src/api/types.ts` | **Ajustada**: ficaram em `web/src/api/tickets.ts`, onde já estavam os tipos do front |
| `catch (e: unknown)` + `instanceof ApiError` | **Ajustada**: `errorMessage(err)` (qualquer `Error`); `ApiError` não precisa sair do arquivo |
| G10 por último | Executada (antes da G2, que reescreveu trechos já corrigidos) |
| Worker usa `TicketRepository` (VIO-041) | **Não executada**: fora de G1–G10; registrada como oportunidade (doc 11) |

Hipótese invalidada: "G4 e G6 mexem em boa parte da API" — confirmado (15 arquivos na REM-05), mas a caixa-preta não acusou nenhuma diferença em nenhuma unidade.

## 3. Decisões sem determinação direta (para o Igor)

| ID | Decisão | Alternativa recusada | Reversível? |
|---|---|---|---|
| DEC-P9-01 | `config/runtime.ts` separado de `config/env.ts` | Um só schema zod | Sim |
| DEC-P9-02 | `DomainError` com código + mapa no `http/` (seis códigos) | Classes por erro | Sim |
| DEC-P9-03 | DP-10 resolvida: prompt e retorno da **rota** na integração | Prompt da integração | Sim |
| DEC-P9-04 | `errorHandler` delega com `next(err)` quando `res.headersSent` | Manter `_next` sem uso | Sim |
| DEC-P9-05 | Remoção cirúrgica do `lodash` no `api/package-lock.json` | `npm uninstall` (reescreve metadados) | Sim |
| DEC-P9-06 | Dois cenários do `test:mandatory` atualizados por dependerem de código removido (G2-POS-002 usava `axios`; G8-NEG-001 importava `legacy-sla.ts`) — asserções preservadas | Restaurar o código morto | Sim |
