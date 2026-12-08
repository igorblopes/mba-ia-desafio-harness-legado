# 03 — Operação, isolamento, preservação funcional e regressões

> Passo 20, 2026-12-08, sobre `ee01c50`, clone novo, ambiente "avaliador" ([01 §1](01-requisitos-e-fluxo-oficial.md#1-ambiente-da-auditoria)).

## 1. Infraestrutura e subida

| Verificação | Resultado | Evidência |
|---|---|---|
| Pré-requisitos | A subida conferiu Node, npm, Git, `ps`, Docker, Compose e o daemon antes de criar recursos; nada global além de Node/npm/Git/Docker foi preciso | AUD-F1 |
| Instalação | `npm ci` na raiz, em `api/` e em `web/` dentro da própria subida; `git status` limpo depois (lockfiles intactos, nada restaurado à mão) | AUD-F1 |
| Configuração gerada | `api/.env` criado a partir do modelo, com portas, banco e segredo da cópia; nenhum `.env` herdado (clone novo) | AUD-F1 |
| Inicialização | Postgres da cópia, migrations, seed, API, worker e front; `Status: READY (38.8 s)` | AUD-F1 |
| Readiness | `GET /api/health` → `{"status":"ok","db":"ok"}`; CORS front→API conferido pela subida; login pela tela; triagem em 3,3 s | AUD-F1, AUD-F3 |
| Reexecução sem derrubar | código 0, processos mantidos, seed sem duplicar (3 usuários) | AUD-F1 |
| Encerramento | `npm run down`: SIGTERM nos 3 processos, container e rede removidos, volume preservado, `Status: STOPPED` | AUD-F9 |
| Reinicialização | `npm run up` depois do down: código 0, dados preservados | AUD-F9 |
| Hook | ativado pela subida (`core.hooksPath=.githooks`), sem passo extra | AUD-F1, AUD-F7 |

### Informações que a subida exibe (exigidas pelo enunciado)

| Exigida | Observada (cópia A) |
|---|---|
| Endereço da API | `API ........ http://localhost:27028` |
| Endereço do front | `Front ...... http://localhost:29842` |
| Banco | `Banco ...... balcao_copia_a_8e6feb73 em 127.0.0.1:23273` |
| Pasta de anexos | `Anexos ..... <cópia>/.balcao/uploads` |
| (além) | worker e PID, modo da IA (`fake (sem chave)`), recursos Docker, contas da seed, comandos de derrubar e status |

### Contas da seed

As três contas do enunciado, sem invenção: `admin@balcao.dev / Admin@123`, `agente@balcao.dev / Agente@123`, `cliente@balcao.dev / Cliente@123`. Entraram pela API (HTTP 200) e pela tela, em A e em B, num banco recém-criado. São credenciais públicas de desenvolvimento do próprio repositório base.

## 2. Preservação funcional

| Funcionalidade | Comportamento esperado (original `e515681`) | Resultado final | Evidência | Status |
|---|---|---|---|---|
| Contrato HTTP | Suíte caixa-preta **do repositório base** | 51/51 em A e 51/51 em B | AUD-F4 | PASS |
| Autenticação e perfis | Login das 3 contas; telas por perfil | 6/6 logins pela tela (A e B) | AUD-F3 | PASS |
| Abertura e triagem assíncrona | "Em triagem" → "Financeiro / prioridade Urgente" em ≤ 15 s | 3,3 s em A e em B; triagem pela API com a outra cópia derrubada | AUD-F3, AUD-F9 | PASS |
| Anexos | Upload listado e gravado na pasta da cópia | 0→1 em A, 0→0 em B | AUD-F3 | PASS |
| Regressão funcional comparada | Cenários REG-FUNC do Passo 17 | 21/22 PASS + 1 XFAIL (PRE-REG-001, nome de anexo com acento, defeito herdado do original) | REG-A | PASS |
| Front (navegador) | Fluxos de tela do Passo 17 | 5/5 | REG-A | PASS |

Nenhuma funcionalidade foi removida para satisfazer gates: o contrato é a cópia da caixa-preta do repositório base, não a do fork.

## 3. Isolamento entre cópias

A e B: `copia-a` (clone) e `copia-b` (`git worktree add`), mesma revisão `ee01c50`, no ar ao mesmo tempo.

| Recurso | Cópia A | Cópia B | Estratégia | Evidência |
|---|---|---|---|---|
| Identidade | `copia-a-8e6feb73` | `copia-b-f72b212f` | slug + hash do caminho da pasta | AUD-F1/F2 |
| Portas | API 27028, front 29842, PG 23273 | API 32417, front 30667, PG 23016 | portas livres escolhidas e persistidas por cópia | AUD-F2 |
| Banco | `balcao_copia_a_8e6feb73` (container próprio) | `balcao_copia_b_f72b212f` (container próprio) | um Postgres por cópia, projeto Compose por cópia | AUD-F2 |
| Anexos | `copia-a/.balcao/uploads` | `copia-b/.balcao/uploads` | pasta dentro da cópia | AUD-F3 |
| Worker | PID próprio, só no banco de A | PID próprio, só no banco de B | processo por cópia | AUD-F3 (cada um triou os seus) |
| Front → API | front A fala com API A (CORS conferido) | idem B | URL gerada por cópia | AUD-F3 |
| Dados | chamado de A ausente em B (lista e id) | chamado de B ausente em A | bancos separados | AUD-F3 |
| Gates | violação só em A: A=1, B=0 | violação só em B: A=0, B=1 | temporários por instância; gates rodados **ao mesmo tempo** | ISO-MATRIZ |
| Encerramento | down de A não afeta B (B responde, tria e aprova gates) | down de B não afeta A | dono de processo e de container por cópia | AUD-F9 |

Violação localizada (execução concorrente dos gates nas duas cópias):

| Estado | Cópia A | Cópia B |
|---|---|---|
| Inicial | PASS (0) | PASS (0) |
| Violação B2 só em A | FAIL (1): `B2 api/src/jobs/contagem-falhas.ts`, `G10 …` | PASS (0) |
| Restauração de A | PASS (0) | PASS (0) |
| Violação G1 só em B | PASS (0) | FAIL (1): `G1 api/src/services/hom-violacao-b.ts`, `G10 …` |
| Restauração de B | PASS (0) | PASS (0) |

`git status` limpo nas duas no fim. **Isolamento comprovado nos cenários exigidos.** Suítes de isolamento do harness em §4.

## 4. Regressões e suítes do harness

| Suíte | Revisão | Resultado | Observação |
|---|---|---|---|
| `npm run test:regression` (tsc api/web, build web, unit, integration, functional, caixa-preta, front, gates) | `ee01c50` | **10/10 camadas PASS**, 0 BLOCKED, 0 NOT RUN | Playwright resolvido pelo `HOME` do avaliador, como o README §2.1 manda |
| `api`: `npm test` (G3) | `ee01c50` | 52/52 | — |
| `npm run test:gates` | `ee01c50` | 80/80 | — |
| `npm run test:mandatory` | `ee01c50` | 131/131 | — |
| `npm run test:custom` | `ee01c50` | 68/68 | — |
| `npm run test:adversarial` | `ee01c50` | 72/72 | — |
| `npm run test:env` | `ee01c50` | 29/29 cenários | — |
| `npm run test:isolation` | `ee01c50` | 26/26 sem reprovação (1 não aplicável) | — |
| `npm run test:isolation:adversarial` | `ee01c50` | 35 PASS, 0 FAIL, 2 NOT RUN (ISO-ADV-ENV-001/002: Windows e Docker Desktop); 1 nova tentativa automática por `UND_ERR_SOCKET` (R-113) | — |
| `kit-gates` | `ee01c50` | 19/19 | — |
| Violações novas da auditoria | `ee01c50` | 20/20 | — |
| `api`: `npm run test:integration` × 30 | `ee01c50` | 30/30 | Ver §5 |

Comparação com as baselines: Passo 17 (regressão integrada, 0 regressões, 1 XFAIL) e Passo 19 (`ee01c50`: regressão com `integration` e `frontend` FAIL no ambiente sem Playwright e na intermitência abaixo). Nesta auditoria nenhuma camada falhou; nenhum teste foi pulado ou contado como aprovado sem rodar.

## 5. Teste de integração intermitente (candidato a INC-017)

Na homologação do Passo 19, `api/test/integration/ticket-repository.test.ts` ("lista paginado, mais recentes primeiro") falhou 1 vez em 6: 22 chamados criados em sequência podem ter o mesmo `createdAt`, e a ordenação `orderBy: { createdAt: 'desc' }` não desempata. Nesta auditoria: 30/30 PASS.

Triagem pelo [processo](../incidentes/processo.md#1-o-que-é-incidente): **não é incidente**. O teste e a ordenação são idênticos aos do commit inicial `e515681` (`git diff e515681 -- api/test/integration` vazio; mesma linha `orderBy` no repositório), nenhum agente os introduziu, e o enunciado põe os testes de integração fora dos critérios. Corrigir a ordenação mudaria o comportamento da listagem da API (fora de escopo: "o Balcão responde como responde hoje"). Fica registrado como risco residual **R-120** em [requirements/07](../requirements/07-risk-register.md) e como limitação em [05 §3](05-nao-conformidades-seguranca-e-publicacao.md#3-limitações-e-riscos-residuais). O número INC-017 não foi usado.
