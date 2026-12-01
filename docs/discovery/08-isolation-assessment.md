# 08 — Avaliação de Isolamento entre Cópias (Isolation Assessment)

> Commit `349a859`. Análise **conceitual**: nenhuma cópia foi iniciada. Requisitos relacionados: RO-01..RO-05, RF-04, RF-05, RF-17, RF-18 ([02](../requirements/02-requirements-catalog.md)); riscos R-01, R-16, R-21, R-22 ([07](../requirements/07-risk-register.md)). Pista do brief: "quando a segunda worktree subir, tudo que tem endereço fixo vira conflito. Procure endereço fixo dos dois lados, API e front, e não só nas portas" (`ENUNCIADO.md:71`).

**Não se declara que o isolamento funciona em nenhum cenário.** Validação operacional: etapas posteriores.

## 1. Matriz de recursos

Escopos: **Cópia** = específico da cópia · **Intencional** = compartilhado intencionalmente · **Involuntário** = compartilhado involuntariamente · **Config** = dependente de configuração · **Indet.** = indeterminado.

| # | Recurso | Configuração atual | Escopo | Risco de colisão | Evidência | Impacto |
|---|---|---|---|---|---|---|
| I-01 | Porta da API | `PORT=4000` no `.env.example`; fallback `4000` no código | Involuntário | **Alto** | `api/.env.example:7`, `api/src/main.ts:3` | 2ª API falha com `EADDRINUSE` |
| I-02 | Porta do front | `5173` com `strictPort: true` | Involuntário | **Alto** | `web/vite.config.ts:6-9` | 2º Vite aborta |
| I-03 | Porta do Postgres no host | `"5432:5432"` | Involuntário | **Alto** | `docker-compose.yml:9` | 2º `compose up` (projeto diferente) falha ao publicar a porta |
| I-04 | Origem CORS | `http://localhost:5173` fixa | Involuntário | **Alto** | `api/src/http/app.ts:12` | Front em outra porta é bloqueado pelo navegador; login falha |
| I-05 | URL da API no front | `VITE_API_URL \|\| 'http://localhost:4000'` em 3 lugares; nenhuma `.env` do front | Config (padrão fixo) | **Alto** | `web/src/api/client.ts:1`, `web/src/api/tickets.ts:79`, `web/src/pages/TicketDetailPage.tsx:89` | Front da cópia B fala com a API da cópia A |
| I-06 | Instância Postgres | uma por projeto Compose | Config | Médio | `docker-compose.yml` | Ver I-07/I-08 |
| I-07 | Nome do projeto Compose | ausente → nome da pasta | Config / Indet. | Médio | `docker-compose.yml:1-14` | Pastas com o mesmo nome em lugares diferentes viram o **mesmo** projeto: mesmo container e volume |
| I-08 | Volume de dados | `pgdata` → `<projeto>_pgdata` | Config | Médio | `docker-compose.yml:10-14` | Compartilhado se o projeto colidir; `down -v` apaga |
| I-09 | Container / rede Docker | gerados pelo projeto | Config | Médio | idem | Idem I-07 |
| I-10 | Nome do banco | `balcao` | Involuntário (se Postgres compartilhado) | **Alto** | `api/.env.example:1`, `docker-compose.yml:7` | Dados misturados; seed falha na 2ª cópia |
| I-11 | Banco de testes | `balcao_test` | Involuntário | Médio | `api/.env.example:2` | `cleanDatabase()` de uma cópia apaga dados da outra (`test/integration/helpers.ts:3-8`) |
| I-12 | Credenciais do banco | `balcao/balcao` | Intencional (dev) | Baixo | `docker-compose.yml:5-6` | — |
| I-13 | Dados da seed | e-mails fixos | Cópia (se banco separado) / Involuntário (se compartilhado) | **Alto** se compartilhado | `seed.ts:7-32` | Falha de unicidade |
| I-14 | "Fila" de triagem | tabela `Ticket` (`pending`) | Involuntário (se banco compartilhado) | **Alto** | `triage-worker.ts:11-15` | Worker de A tria chamados de B |
| I-15 | Worker | 1 processo por cópia, sem identidade | Config | **Alto** (junto com I-14) | `api/package.json:11` | Encerrar o worker de uma cópia não para a triagem da outra só se os bancos forem distintos |
| I-16 | Pasta de anexos | `/tmp/balcao/uploads` (caminho absoluto) | Involuntário | **Alto** | `api/.env.example:6`, `attachment-service.ts:10` | Anexo de A aparece na pasta de B (falha do `ENUNCIADO.md:210`) |
| I-17 | Segredo JWT | `dev-secret` | Intencional (dev) | Baixo | `api/.env.example:3`, `middlewares/auth.ts:4` | Token de A aceito por B se o `sub` existir em B |
| I-18 | Sessão no navegador | `localStorage` por origem | Cópia (portas diferentes ⇒ origens diferentes) | Baixo | `web/src/api/auth.ts:20-21` | Mesma porta ⇒ sessão compartilhada |
| I-19 | `.env` da API | arquivo ignorado por cópia | Cópia | Médio | `.gitignore:2` | `git worktree add` não copia o `.env`; 2ª cópia nasce sem configuração |
| I-20 | `node_modules` | por pacote e por cópia | Cópia | Médio | `.gitignore:1` | Worktree nova nasce sem dependências |
| I-21 | Processos | sem PID registrado | Indet. | **Alto** | ausência de scripts | Não há como derrubar "só o que a cópia iniciou" |
| I-22 | Procedimento de encerramento | `kill -9` por porta; `docker compose down -v` | Involuntário | **Alto** | `README.md:93-96`, `CLAUDE.md:42,63,70,111` | Encerrar A pode matar processos ou dados de B |
| I-23 | Hooks Git | `.git/hooks` comum a todas as worktrees | Intencional | Baixo | comportamento padrão do Git (INFERIDO) | Hook instalado numa cópia vale para todas |
| I-24 | Logs do kit | `mktemp -d ${TMPDIR:-/tmp}/kit-gates.XXXXXX` | Cópia | Baixo | `kit-gates/verificar.sh:31` | — |
| I-25 | Cache do Prisma / npm | diretórios globais do usuário | Intencional | Baixo | INFERIDO | — |
| I-26 | Recursos externos | OpenAI só com `AI_MODE=openai` | Intencional | Baixo | `api/.env.example:4` | — |

Contagem (medida nesta tabela): **26 recursos** analisados; risco **Alto: 12** (I-01, I-02, I-03, I-04, I-05, I-10, I-13, I-14, I-15, I-16, I-21, I-22); **Médio: 7** (I-06, I-07, I-08, I-09, I-11, I-19, I-20); **Baixo: 7** (I-12, I-17, I-18, I-23, I-24, I-25, I-26). Indicador usado no relatório: **19 recursos com risco de colisão** (Alto + Médio). Os médios I-07/I-08/I-09 passam a Alto quando duas pastas têm o mesmo nome.

## 2. Cenários (análise conceitual)

Premissa: duas worktrees (`copia-a`, `copia-b`) da mesma `main`, cada uma com `.env` copiado do `.env.example` sem alteração, seguindo o README.

| # | Cenário | Comportamento esperado hoje | Classif. |
|---|---|---|---|
| 1 | Subir A | Funciona como no README (6 passos). Projeto Compose `copia-a` em 5432; API 4000; front 5173 | INFERIDO |
| 2 | Subir B na mesma máquina | `docker compose up -d` em `copia-b` cria outro projeto e **falha ao publicar 5432** (porta ocupada). Se B pular o banco e usar o de A (mesma `DATABASE_URL`), `prisma migrate deploy` não aplica nada e `npm run seed` **falha** por unicidade. `npm run dev` da API B falha com `EADDRINUSE` na 4000; o Vite de B aborta na 5173 | INFERIDO |
| 3 | Operações independentes | Impossível com a configuração padrão. Mesmo trocando portas manualmente: o front de B continua chamando `localhost:4000` (API de A) se `VITE_API_URL` não for definida; se for, a API de B rejeita a origem de B por CORS; se os bancos forem os mesmos, os chamados aparecem nas duas; os anexos vão para a mesma pasta | INFERIDO |
| 4 | Gates nas duas | Não existe comando de gates. O kit roda por repositório e usa `mktemp` (não colide), mas exige `git status` limpo em cada worktree | CONFIRMADO (estático) |
| 5 | Encerrar A | Sem comando; Ctrl+C nos terminais de A. `kill -9` por porta mataria qualquer processo da porta. `docker compose down -v` em A apaga o volume de A; se B estiver usando o Postgres de A, B perde o banco | INFERIDO |
| 6 | Disponibilidade de B | Depende de B não usar nada de A (impossível com o padrão) | INFERIDO |
| 7 | Reinicializar A | Postgres sobe; `npm run seed` falha (seed já aplicada) a menos que o volume tenha sido apagado | INFERIDO |

## 3. Origem dos conflitos por lado

| Lado | Endereços fixos encontrados |
|---|---|
| API | porta 4000 (I-01), origem CORS (I-04), pasta de anexos (I-16), banco `balcao`/`balcao_test` (I-10, I-11), `localhost:5432` na URL (I-03) |
| Worker | herda `DATABASE_URL` (I-14) |
| Front | porta 5173 `strictPort` (I-02), URL da API em 3 lugares (I-05) |
| Infra | porta 5432, nome de projeto/volume implícito (I-03, I-07, I-08) |
| Operação | `kill -9` por porta, `down -v` (I-22) |
| Testes | `blackbox` padrão `localhost:4000` (`blackbox/tests/helpers.ts:1`) — parametrizável por `API_URL` |

## 4. Interferência nos testes

- A caixa-preta assume que a API não recebe tráfego concorrente: `tickets.test.ts:98` espera que o chamado recém-criado seja o **primeiro** da lista do atendente, e `stats.test.ts:47-51` compara deltas exatos de contagem. Rodar a suíte contra duas cópias que compartilham banco, ou em paralelo contra o mesmo banco, tende a falhar (INFERIDO).
- `test/integration/helpers.ts:3-8` apaga todas as tabelas do banco de testes; com `balcao_test` comum, uma cópia apaga os dados de teste da outra.

## 5. Insumos para as próximas etapas (sem decidir)

Recursos que precisarão de valor por cópia: I-01, I-02, I-03 (ou estratégia de Postgres único — [DP-01](../requirements/06-open-questions.md#dp-01)), I-04, I-05, I-07/I-08/I-09, I-10, I-11, I-16, I-19, I-21. Decisões dependentes: DP-01 (banco), DP-02 (portas), DP-04 (processos), Q-02 (quem derruba um Postgres compartilhado), Q-21 (pasta de anexos no host).
