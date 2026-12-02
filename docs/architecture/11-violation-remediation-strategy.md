# 11 — Estratégia de Correção das Violações

> Inventário: [discovery/11](../discovery/11-existing-violations.md) (VIO-001..VIO-049). Comportamento protegido: [discovery/05](../discovery/05-business-flows.md), RN-01..RN-04. Execução: Passos 8 (gates sobre o código atual, falhando) e 9 (correções).
> Princípio (T2): **corrigir, não esconder**. Nenhuma correção muda o que a API responde (a suíte caixa-preta de 51 testes é o juiz, CA-X-01).

## 1. Ordem de correção

```mermaid
flowchart TD
    A[1. Configuração tipada<br/>api/src/config, web/src/config<br/>G5 + CORS_ORIGIN] --> B[2. Erros de domínio<br/>mover http/errors para domain<br/>G6 parte]
    B --> C[3. Composição<br/>api/src/composition<br/>instâncias de serviços]
    C --> D[4. Rotas sem Prisma/repositórios<br/>G4 + serviços novos de health/stats/me]
    D --> E[5. Ciclo ticket ↔ notification<br/>G9]
    E --> F[6. IA atrás de integrations<br/>G7 + DP-10]
    F --> G[7. Front sem tipos da API<br/>G8]
    G --> H[8. any e lint<br/>G2]
    H --> I[9. Código e dependências mortos<br/>G10 - por último]
    I --> J[10. Seed idempotente e encerramento gracioso<br/>RO-06, RF-04]
```

Justificativa: config e erros de domínio são pré-requisitos das demais refatorações; G10 vai por último porque cada refatoração cria ou elimina usos (VIO-029/030 mudam conforme o resto). As correções operacionais (VIO-035..039, 044) são feitas **antes**, nos Passos 5–6 (infraestrutura e isolamento), porque o ambiente por cópia depende delas; estão listadas aqui para completar o mapa.

## 2. Matriz de correção

| VIO | Gate/Req. | Estratégia | Comportamento a preservar | Risco | Validação |
|---|---|---|---|---|---|
| 001 | G4 | `HealthService.check()` (usa repositório/`$queryRaw` atrás de `repositories/`) | `GET /api/health` mesmo corpo e status | Baixo | Caixa-preta `health` |
| 002 | G4 | `StatsService` com as mesmas agregações movidas para repositório | Mesmo JSON de `/api/stats` (formato e números) | Médio (agregações) | Caixa-preta `stats`; teste unitário novo com repositório falso |
| 003 | G4 | `AuthService.me(userId)` | `/api/auth/me` mesmo formato e 401/404 | Baixo | Caixa-preta `auth` |
| 004 | G4 | Rotas de tickets usam só `TicketService`/`ReplyService`; instâncias vêm de `composition` | Todas as respostas de `/api/tickets*` | Médio | Caixa-preta `tickets` |
| 005 | G4 | `AttachmentService` recebe repositórios pela composição | Upload/download/lista | Médio | Caixa-preta `attachments` |
| 006..011 | G5 | Módulo `api/src/config/env.ts` (já existe) passa a expor **todas** as chaves; consumidores importam | Mesmos padrões (`dev-secret`, `fake`, `4000`, `/tmp/balcao/uploads`, intervalo) | Baixo | Testes unitários; caixa-preta |
| 012..014, 047 (parte) | G5 | `web/src/config/index.ts` exporta `API_URL`; cliente, upload e download importam | Mesmo padrão `http://localhost:4000` | Baixo | Teste manual do front (CA-V2/V3) |
| 015 | G6 | `AttachmentService` recebe `{ originalName, mimeType, size, buffer/path }` (tipo de domínio) em vez de `Express.Multer.File`; erros vêm de `domain/errors` | Mesmo arquivo gravado, mesmo registro | Médio | Testes unitários atualizados; caixa-preta |
| 016..018 | G6 | `http/errors.ts` passa para `domain/errors.ts`; o mapeamento erro → status fica no middleware de erro em `http/` | Mesmos status e corpos de erro | Médio (instanceof entre módulos) | Testes unitários; caixa-preta de erros |
| 019, 042, 025 | G7 / DP-10 | Rota de sugestão chama uma função de `integrations/` | **Prompt e formato da resposta atuais da rota** (o que a API responde hoje) | Médio; DP-10 pendente | Caixa-preta `suggest` (modo fake) |
| 020, 021 | G8 | Tipos do front declarados em `web/src/api/types.ts` (cópia estrutural, sem import) | Nenhum (só tipos) | Baixo | `tsc` web |
| 022 | G9 | `NotificationService` deixa de importar `TicketService`: recebe o dado necessário por parâmetro ou por interface em `domain/` | Mesmas notificações | Médio | Testes unitários; caixa-preta |
| 031, 032 | G2 | Substituir `any` por tipos concretos ou `unknown` + narrowing | Nenhum | Médio (quantidade: 17 + 5) | `tsc` + lint |
| 033 | G2 | Se a regra acusar: `catch {}` sem variável (ES2019) | Nenhum | Baixo | Lint |
| 034 | G2 | Só se `react-hooks` for adotado: corrigir dependências **sem** mudar quando a busca dispara | Mesma sequência de requisições | Médio | Manual |
| 023, 024, 043 | G10 | Remover `legacy-sla.ts` e `calculateSlaDeadline` | Nenhum (código morto) | Baixo | knip; caixa-preta |
| 026 | G10 | Remover `formatCurrency` | Nenhum | Baixo | knip |
| 027, 028 | G10 / RO-08 | `npm uninstall lodash` (api), `npm uninstall axios` (web); revisar diff do lockfile | Nenhum | Médio (lockfile, R-27) | `git diff` do lock só com remoções; `npm ci` |
| 029 | G10 | Tirar `export` de símbolos usados só no arquivo (ou configurar knip conforme decisão do Passo 8) | Nenhum | Baixo | knip |
| 030 | G10 | Reavaliar no fim: `TriageStatus` (tipo usado só pelo front após G8) e devDependency `prisma` (usada por scripts novos `db:*`) | Nenhum | Baixo | knip |
| 035 | RO-06 | Seed com `upsert` por e-mail; chamados de exemplo só se ausentes | Mesmas contas e senhas | Baixo | Seed duas vezes |
| 036 | RO-01 | Portas vindas da config da cópia (já lidas de env na API; front por `--port`) | Padrões atuais mantidos sem harness | Baixo | ISO-01 |
| 037 | RO-05 | `CORS_ORIGIN` em `config/`, padrão `http://localhost:5173` | Origem atual | Baixo | ISO-05 |
| 038 | RO-03 | `UPLOAD_DIR` gerado por cópia | Padrão atual | Baixo | ISO-04 |
| 039 | RO-02 | Compose parametrizado por variáveis com padrões atuais; projeto pelo `-p` | `docker compose up` manual continua igual | Baixo | ISO-01 |
| 040 | RG-04/05 | `AGENTS.md` novo (≤ 60 linhas) e `CLAUDE.md` apontando para ele, no Passo 12 ([12](12-agent-governance-design.md)) | — | Baixo | Revisão; agente segue o fluxo |
| 041 | B-candidato | Worker usa `TicketRepository` e `config` (corrige VIO-009 junto) | Mesma triagem | Baixo | CA-V1.5 |
| 044 | RF-04 | `SIGTERM`/`SIGINT`: fechar servidor HTTP, `prisma.$disconnect()`, parar o intervalo do worker | Nenhum | Baixo | REP-03, CA-V9.4 |
| 045 | RT-08 | [ADR-008](adr/ADR-008-politica-de-fim-de-linha.md), **após Q-27** | — | — | REP-01 |
| 046 | — | **Não corrigir** (comportamento protegido) | Respostas com `storedName`, `uploaderId` | — | Caixa-preta |
| 048, 049 | — | Fora de escopo | — | — | — |

## 3. Falhas esperadas durante o Passo 8

No Passo 8 os gates são implementados **sobre o código ainda não corrigido**. Logo, `npm run gates` deve falhar com as violações do inventário. Isso é o comportamento correto e serve como prova de que a regra funciona (sem falso negativo sobre o código real).

| Gate | Violações esperadas na primeira execução | Mínimo de linhas esperadas |
|---|---|---|
| G1 | Nenhuma conhecida (Passo 2 não executou `tsc`) | 0 (a confirmar) |
| G2 | VIO-031, 032, (033, 034) | ≥ 13 arquivos |
| G3 | Nenhuma conhecida (testes não executados) | 0 (a confirmar) |
| G4 | VIO-001..005 | 5 arquivos |
| G5 | VIO-006..014 | 9 arquivos |
| G6 | VIO-015..018 | 4 arquivos |
| G7 | VIO-019 | 1 arquivo |
| G8 | VIO-020, 021 | 2 arquivos |
| G9 | VIO-022 | 2 arquivos |
| G10 | VIO-023..028 (+029/030 conforme configuração) | ≥ 6 |

Registro: cada falha observada é anotada em `docs/evidence/` com a referência VIO. Uma falha **não** listada aqui é investigada antes de prosseguir (pode ser falso positivo da configuração ou violação que o Passo 2 não viu — nesse caso, entra no inventário com novo ID).

## 4. Seed idempotente (detalhe)

- Usuários: `upsert` por `email` (índice único existente), atualizando nome e papel, mantendo o hash da senha **se a senha conferir** (evita trocar hash a cada subida).
- Chamados de exemplo: criados apenas se o cliente da seed não possuir nenhum chamado.
- Sem `deleteMany`: dados criados pelo usuário nunca são apagados pela subida.

## 5. Riscos da correção

| Risco | Mitigação |
|---|---|
| Mudar resposta HTTP sem perceber | Caixa-preta (51) após cada bloco; diff de contrato documentado em `docs/evidence` |
| `instanceof` de erros quebrar após mover arquivo | Um único módulo `domain/errors.ts`; testes de erro |
| DP-10 decidir manter outro prompt | Bloco 6 isolado; reversível |
| Remoção de dependências mudar lockfile além do previsto | R-27; revisão do diff |
| Corrigir por supressão | Proibido (T3); `noInlineConfig`; revisão |

## 6. Execução no Passo 9

> 2026-12-02. Estratégias executadas, ajustadas e descartadas: [remediation/04 §2](../remediation/04-remediation-decisions.md#2-execução--planejamento-do-passo-3). Arquitetura resultante: [remediation/06](../remediation/06-architecture-after-remediation.md). Decisão: [ADR-015](adr/ADR-015-camadas-da-api-composicao-e-erros-de-dominio.md).
