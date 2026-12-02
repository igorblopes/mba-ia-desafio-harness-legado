# 01 — Implementação do Isolamento entre Cópias

> Passo 6 · 2026-12-02. Parte da infraestrutura do [Passo 5](../infrastructure/01-infrastructure-implementation.md) e do desenho do [Passo 3](../architecture/07-isolation-design.md). Validação: [07](07-isolation-validation.md). Evidências: [09](09-isolation-evidence.md).

## 1. Compatibilidade do desenho do Passo 3 com o que o Passo 5 construiu

Antes de implementar, cada decisão do Passo 3 foi conferida contra o código do Passo 5 (`harness/env/`, commit `083e407`).

| Decisão (Passo 3) | O que o Passo 5 entregou | Compatível? | Ajuste no Passo 6 |
|---|---|---|---|
| ID = `slug(pasta)-hash8(realpath)` (ADR-002) | `context.mjs` já resolve a raiz pelo caminho do script e confere com `git rev-parse`; projeto Compose provisório = nome da pasta | Sim | Implementado em `lib/instance.mjs`; projeto passa a `balcao-<id>` |
| Porta livre do SO, persistida (ADR-003) | Portas centralizadas em `resolveConfig()`, sobrescrevíveis por `BALCAO_*_PORT`; falha se ocupada | Sim | **Ajustado**: sequência determinística por cópia na faixa 20000–32767, não porta 0 (ver [04 §2](04-network-and-port-management.md) e ADR-003) |
| Um Postgres por cópia (ADR-004) | Compose parametrizado por `BALCAO_DB_PORT`/`BALCAO_DB_NAME`, sem nomes fixos | Sim | Rótulo `dev.balcao.instance` no container e no volume |
| Processos com grupo próprio e registro validado (ADR-005) | `processes.mjs` já valida PID + grupo + linha de comando | Sim | Propriedade endurecida: binário precisa estar **dentro** de `<raiz>/` (não só começar com o texto da raiz) |
| `.env` gerado, `CORS_ORIGIN` nova, `VITE_API_URL` injetada (ADR-006) | `envfile.mjs` com chaves gerenciadas e merge; `VITE_API_URL` já injetada | Sim | + `UPLOAD_DIR`, `CORS_ORIGIN`, `JWT_SECRET` gerenciadas com política; `CORS_ORIGIN` lida em `api/src/config/env.ts` |
| Segredo JWT compartilhado (I-17) | `dev-secret` do `.env.example` | **Hipótese invalidada** | O middleware não confere se o usuário existe: um token de admin de A era aceito em B. Passa a ser por cópia (`dev-secret-<id>`), ver [05 §5](05-data-and-worker-isolation.md) |

Nenhuma decisão foi revertida; duas foram ajustadas (porta e JWT), com evidência e registro nos ADRs ([ADR-003](../architecture/adr/ADR-003-gerenciamento-de-portas.md), [ADR-006](../architecture/adr/ADR-006-configuracao-gerada-e-ligacao-front-api.md)).

## 2. Arquitetura implementada

```mermaid
flowchart TB
    subgraph HOST[Máquina de desenvolvimento]
      subgraph A[Cópia A · id copia-a-xxxxxxxx · pasta copia-a/]
        aW[Front Vite<br/>localhost:Pw_A] -->|VITE_API_URL| aA[API Express<br/>:Pa_A · CORS_ORIGIN=localhost:Pw_A]
        aK[Worker de triagem]
        aU[(.balcao/uploads de A)]
        aS[(.balcao/ estado, logs, trava)]
        aA --> aU
      end
      subgraph B[Cópia B · id copia-b-yyyyyyyy · worktree copia-b/]
        bW[Front Vite<br/>localhost:Pw_B] -->|VITE_API_URL| bA[API Express<br/>:Pa_B · CORS_ORIGIN=localhost:Pw_B]
        bK[Worker de triagem]
        bU[(.balcao/uploads de B)]
        bS[(.balcao/ estado, logs, trava)]
        bA --> bU
      end
      subgraph DK[Docker Engine — compartilhado intencionalmente]
        subgraph PA[projeto balcao-copia-a-xxxxxxxx · rede ..._default]
          aP[(Postgres 16<br/>127.0.0.1:Pd_A<br/>balcao_copia_a_xxxxxxxx + _test<br/>volume ..._pgdata)]
        end
        subgraph PB[projeto balcao-copia-b-yyyyyyyy · rede ..._default]
          bP[(Postgres 16<br/>127.0.0.1:Pd_B<br/>balcao_copia_b_yyyyyyyy + _test<br/>volume ..._pgdata)]
        end
      end
      SH[[Compartilhados intencionalmente:<br/>imagem postgres:16, caches npm/Prisma,<br/>.git comum das worktrees, credencial pública de dev]]
    end
    aA & aK --> aP
    bA & bK --> bP
```

**Isolamento físico** (recurso próprio por cópia): processos (API, worker, front), container Postgres, rede Compose, volume, pasta de anexos, `.balcao/`, `api/.env`, `node_modules`. **Isolamento lógico**: nenhum (não há serviço compartilhado com namespaces). **Compartilhamento intencional**: Docker Engine, imagem `postgres:16`, caches de download, objetos Git das worktrees, usuário/senha públicos do Postgres. **Mensageria**: não existe; a "fila" de triagem é a tabela `Ticket` do banco de cada cópia ([05 §3](05-data-and-worker-isolation.md)).

## 3. Componentes

| Arquivo | Responsabilidade | Novo/alterado |
|---|---|---|
| `harness/env/lib/instance.mjs` | Identidade da cópia (único ponto); classificação do estado gravado (`none`, `current`, `renamed`, `legacy`, `foreign`, `corrupt`) | Novo |
| `harness/env/lib/ports.mjs` | Teste de porta livre (conexão + bind), sequência determinística por cópia, alocação com precedência | Novo |
| `harness/env/lib/lock.mjs` | Trava local da cópia (`.balcao/lock`), criação atômica, abandono detectado | Novo |
| `harness/env/lib/context.mjs` | `resolveConfig()` passa a derivar projeto, banco e anexos da identidade; portas saem de `instance.json` | Alterado |
| `harness/env/lib/compose.mjs` | Propriedade de projetos pelo rótulo `working_dir`; projetos anteriores da mesma raiz; órfãos; conflito de porta no `up --wait` | Alterado |
| `harness/env/lib/envfile.mjs` | Chaves gerenciadas por instância com política (UPLOAD_DIR, CORS_ORIGIN, JWT_SECRET) | Alterado |
| `harness/env/lib/processes.mjs` | Propriedade "dentro de `<raiz>/`"; detecção de `EADDRINUSE` na readiness | Alterado |
| `harness/env/up.mjs` | Fluxo de 15 etapas com identidade, colisões, alocação, realocação limitada e verificação front→API | Alterado |
| `harness/env/down.mjs` | Trava; encerra só processos validados e projetos com `working_dir` = esta raiz; `--purge` também apaga anexos | Alterado |
| `harness/env/status.mjs` | Identidade, portas, recursos Docker, anexos, avisos de estado copiado/anterior/órfão | Alterado |
| `docker-compose.yml` | Rótulo `dev.balcao.instance` no serviço e no volume | Alterado |
| `api/src/config/env.ts`, `api/src/http/app.ts`, `api/.env.example` | `CORS_ORIGIN` configurável (padrão = valor fixo histórico) | Alterado (mínimo) |
| `harness/env/tests/isolation.mjs` | 26 cenários ISO com quatro cópias descartáveis | Novo |
| `harness/env/tests/candidate.mjs` | Cópia descartável = HEAD + alterações não commitadas | Novo |
| `harness/env/tests/lifecycle.mjs` | Adaptado às portas por cópia (sem pré-condição de portas padrão livres) | Alterado |

## 4. Política das chaves de `api/.env`

| Chave | Classe | Política |
|---|---|---|
| `DATABASE_URL`, `DATABASE_URL_TEST`, `PORT` | Específica da instância, derivada | Sempre regravada a partir de `instance.json` |
| `CORS_ORIGIN` *(nova)* | Específica da instância, derivada | Sempre `http://localhost:<porta do front>` |
| `UPLOAD_DIR` | Específica da instância, derivada **ou** do usuário | Derivada (`<raiz>/.balcao/uploads`) se ausente, igual ao modelo (`/tmp/balcao/uploads`) ou apontando para a pasta gerenciada de qualquer cópia (`…/.balcao/uploads`, caso do `.env` copiado); outro caminho é do usuário: mantido, com aviso |
| `JWT_SECRET` | Segredo de dev, derivado **ou** do usuário | Derivado (`dev-secret-<id>`) se ausente, igual ao modelo (`dev-secret`) ou no formato gerado de qualquer cópia; outro valor é do usuário: mantido, com aviso de que cópias com o mesmo segredo aceitam tokens umas das outras |
| `AI_MODE`, `OPENAI_API_KEY`, `TRIAGE_INTERVAL_MS` | Do usuário (compartilháveis) | Preservadas; ausentes vêm do `.env.example` |

Segredos nunca são impressos: a saída mostra `***` para `JWT_SECRET`/`OPENAI_API_KEY`. A senha do Postgres é a credencial pública de desenvolvimento do `docker-compose.yml` e aparece na saída (o brief pede "o banco" da cópia).

## 5. O que não foi feito (fora do escopo)

Executor de gates, G1–G10, gates próprios, hook, `AGENTS.md`, refatoração das violações (ex.: `process.env` fora de `config/`, `VITE_API_URL || 'http://localhost:4000'` em `web/src/api/`), alteração do `kit-gates/`. O fallback `localhost:4000` do front continua no código (violação G5 do Passo 9); com o harness ele nunca é usado porque `VITE_API_URL` é sempre injetada (ISO-011).
