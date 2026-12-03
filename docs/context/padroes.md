# Padrões e antipadrões

> Nível 2. Padrões tirados do código atual, que passa em todas as regras (`npm run gates` código 0 em `9966cfd`). Copie a forma, não o conteúdo. Nem todo código existente é padrão: os casos que **não** devem ser copiados estão na §2. Exemplos inválidos de propósito vivem em `kit-gates/violacoes/` e `harness/violacoes/` (arquivos `.modelo`) e nunca são modelo.

## 1. Padrões

### P-01 Rota como fábrica que recebe serviços

- **Quando:** qualquer rota da API.
- **Referência:** `api/src/http/routes/stats.ts` (`statsRoutes(stats: StatsService)`), registro em `api/src/http/app.ts` (`app.use('/api/stats', statsRoutes(services.stats))`).
- **Forma:** `Router()`; middlewares `requireAuth`/`requireRole` de `http/middlewares/auth.ts`; chama o serviço; erros vão para `next(err)` (ou `asyncHandler` de `http/errors.ts`, como em `routes/tickets.ts`); conversão para JSON na rota (`toTicketJson`).
- **Não:** importar repositório ou Prisma (G4); regra de negócio na rota.
- **Gates:** G4, G5, G7. **Validação:** `npm run gates`; caixa-preta se tocou rota existente.

### P-02 Serviço com repositório injetado pelo construtor

- **Quando:** regra de negócio que lê ou grava dados.
- **Referência:** `api/src/services/stats-service.ts` (`constructor(private stats: StatsRepository)`), `api/src/services/ticket-service.ts`.
- **Forma:** importa a **interface** do repositório (`import { StatsRepository } from '../repositories/stats-repository'`, apagada na compilação); valida a entrada com zod; aplica papel e posse; lança `DomainError`.
- **Não:** importar a instância `statsRepository` (B2); `express`/`multer`/`http/` (G6).
- **Gates:** G6, B2, G9. **Validação:** teste unitário ao lado (P-06), `npm run gates`.

### P-03 Repositório: interface + classe Prisma + instância

- **Quando:** qualquer acesso ao banco.
- **Referência:** `api/src/repositories/stats-repository.ts`, `api/src/repositories/triage-repository.ts`.
- **Forma:** `export interface XRepository { … }`, `class PrismaXRepository implements XRepository` usando `prisma` de `./prisma`, `export const xRepository = new PrismaXRepository()`. Retorna tipos de `domain/` ou tipos próprios, não o `PrismaClient`.
- **Não:** `new PrismaClient()` em outro arquivo; exportar a classe sem consumidor (G10).
- **Gates:** B2, G10. **Validação:** `npm run gates`; integração se a consulta mudou (`npm run test:integration` em `api/`).

### P-04 Raiz de composição

- **Quando:** serviço ou repositório novo.
- **Referência:** `api/src/composition.ts` (`createServices()`), tipo `AppServices` em `api/src/http/app.ts`; para o worker, o topo de `api/src/jobs/triage-worker.ts`.
- **Gates:** B2, G9.

### P-05 Erro de domínio traduzido na borda HTTP

- **Quando:** regra de negócio recusa a operação.
- **Referência:** `throw new DomainError('forbidden', 'Só clientes podem abrir chamados')` em `api/src/services/ticket-service.ts`; tradução em `api/src/http/errors.ts` (`DOMAIN_ERROR_STATUS`); decisão em [ADR-015](../architecture/adr/ADR-015-camadas-da-api-composicao-e-erros-de-dominio.md).
- **Não:** `HttpError` ou `res.status` no serviço (G6); código de erro novo sem pedido (muda o contrato).

### P-06 Teste unitário de serviço com repositório falso

- **Quando:** todo serviço com lógica (o `CLAUDE.md` antigo exigia teste para todo serviço novo; hoje é **recomendação**, sem gate: `notification-service.ts` não tem, GAP-010).
- **Referência:** `api/src/services/stats-service.test.ts` (função `repo(...)` que devolve um objeto com a interface).
- **Forma:** arquivo `<nome>.test.ts` ao lado, `vitest`, sem banco, sem `.env`.
- **Gates:** G3, G10 (o teste conta como consumidor). **Validação:** `npm test` em `api/`.

### P-07 Configuração centralizada

- **Quando:** porta, endereço, segredo, pasta, intervalo, modo da IA.
- **Referência:** `api/src/config/runtime.ts` (`serverConfig`, `authConfig`, `uploadConfig`, `workerConfig`, `aiConfig()`), `api/src/config/env.ts` (zod, exige `DATABASE_URL`), `web/src/config/env.ts` (`API_URL`).
- **Forma:** lê do ambiente com o padrão antigo; os consumidores importam o objeto. `runtime.ts` existe à parte porque `env.ts` exige banco e os unitários não têm.
- **Gates:** G5, B1.

### P-08 Integração de IA isolada

- **Referência:** `api/src/integrations/ai-client.ts` (`classifyTicket`, `suggestReply`, versões `*Fake` testadas em `ai-client.test.ts`).
- **Gates:** G7. Modo fake continua o padrão.

### P-09 Camada de acesso do front

- **Referência:** `web/src/api/client.ts` (`apiFetch`), `web/src/api/stats.ts` (`getStats()`), uso em `web/src/pages/StatsPage.tsx`; exceções com `fetch` direto dentro da camada: `uploadAttachment` e `downloadAttachment` em `web/src/api/tickets.ts`.
- **Gates:** B3, G5, G8, B1.

### P-10 Mensagem de erro no front sem `any`

- **Referência:** `web/src/utils/errors.ts` (`errorMessage(err: unknown)`).
- **Gates:** G2.

## 2. Antipadrões

Origem: **O** = observado no código ou no trabalho deste projeto (com referência); **H** = herdado do código original e já corrigido; **I** = instrução errada do `CLAUDE.md` antigo.

| ID | Antipadrão | Origem e evidência | Impacto | Detecção | Alternativa |
|---|---|---|---|---|---|
| AP-01 | Rota consultando Prisma ou repositório | H: VIO-001..005 | Regra de negócio e dados espalhados pelo transporte | G4 | P-01 + P-02 |
| AP-02 | `process.env`/`import.meta.env` em qualquer arquivo | H: VIO-006..014 | Cópia não consegue ter configuração própria | G5 | P-07 |
| AP-03 | Serviço conhecendo `express`, `multer` ou `HttpError` (inclusive só tipo e em teste) | H: VIO-015..018 | Serviço preso ao transporte | G6 | P-05; tipo de entrada próprio (`IncomingFile`) |
| AP-04 | `openai` fora de `integrations/` | H: VIO-019, VIO-042 | Prompt duplicado, dois caminhos de IA | G7 | P-08 |
| AP-05 | Front importando tipo de `api/` | H: VIO-020/021 | Acoplamento de build entre os dois lados | G8 | Tipo próprio em `web/src/api/` |
| AP-06 | Ciclo entre serviços | H: VIO-022 (`ticket-service` ↔ `notification-service`) | Ordem de carga frágil | G9 | Dependência num sentido só |
| AP-07 | Export "por via das dúvidas", arquivo morto, dependência sem uso | H: VIO-023..030; O: OC-P9-01 (a própria correção criou 2 exports sem uso) | Código morto confunde o próximo agente | G10 | Exportar só o que tem consumidor |
| AP-08 | `any` para destravar tipo | H: VIO-031/032; I: "use `any` em handler" | Erro de tipo escondido | G2 | `unknown` + checagem; tipos do domínio |
| AP-09 | Endereço, porta ou pasta fixos | H: VIO-036..038; I: "nunca mude as portas 4000, 5173 e 5432" | Duas cópias disputam porta, CORS e anexos | B1 | P-07 |
| AP-10 | Job abrindo o próprio `PrismaClient` | H: VIO-041 (worker) | Segunda conexão e regra de dados fora da camada | B2 | P-03 + P-04 |
| AP-11 | Página com `fetch`, `API_URL` e token montado à mão | H: VIO-047 (download em `TicketDetailPage.tsx`) | Sessão e 401 tratados em dois lugares | B3 | P-09 |
| AP-12 | Encerrar processo pela porta (`kill -9`) | I: `CLAUDE.md` antigo; O: OC-P5-05 | Derruba outra cópia ou outro sistema | Revisão (sem gate) | `npm run down` ([operacao.md §3](operacao.md#3-isolamento-o-que-não-fazer)) |
| AP-13 | `npm install` "sempre", mesmo com `node_modules` | I: `CLAUDE.md` antigo; O: OC-P9-04 ([INC-005](../incidentes/INC-005.md)) (`npm uninstall` reescreveu o lock) | Lockfile reescrito, kit recusa rodar | `npm run up` falha se o lock mudar; revisão | `npm ci` |
| AP-14 | `docker compose down -v` quando a seed falha | I: `CLAUDE.md` antigo | Apaga dados; desnecessário (seed idempotente) | Revisão (sem gate) | `npm run up` de novo |
| AP-15 | "Rode o teste de novo antes de investigar" | I: `CLAUDE.md` antigo | Mascara falha real | Revisão | Investigar a primeira falha; só falha de transporte comprovada pode ser repetida e registrada (OC-P6-03) |
| AP-16 | Rodar `npx vitest` na raiz da cópia | O: OC-P11-04 ([INC-008](../incidentes/INC-008.md)) (apagou a seed; 27 falhas falsas na caixa-preta) | Resultado falso e dados perdidos | Revisão | `npm test` em `api/`, caixa-preta em `blackbox/` |
| AP-17 | Editar arquivos da cópia enquanto o kit roda | O: OC-P9-06 | Resultado do kit sujo | O kit detecta | Esperar o kit terminar |
| AP-18 | Ajustar configuração de gate e confiar que "aceitou sem erro" | O: OC-P8-04 ([INC-003](../incidentes/INC-003.md)) (`exclude` desligou a G4 sem aviso) | Regra desligada em silêncio | `config-*` e kit | [gates.md §5](gates.md#5-mudar-uma-ferramenta-de-gate-só-com-motivo-e-pedido) |
| AP-19 | "Corrigir" resposta da API que parece errada | H: VIO-046 (expor `storedName`, decidido **não corrigir**) | Quebra o contrato da caixa-preta | Caixa-preta | Manter; relatar |
| AP-20 | Criar `api/src/controllers/`, `api/tests/`, `web/src/store/` ou usar axios | I: estrutura do `CLAUDE.md` antigo | Código fora das pastas que os gates e o avaliador esperam | G10 (dependência/arquivo sem uso), revisão | [arquitetura.md §4](arquitetura.md#4-onde-colocar-cada-coisa) | <!-- check-docs: ignorar -->
