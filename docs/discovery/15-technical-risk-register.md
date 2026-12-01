# 15 — Registro de Riscos Técnicos (Technical Risk Register)

> Commit `349a859`. Base: [registro de riscos do Passo 1](../requirements/07-risk-register.md) (R-01..R-23). Esta etapa **não duplica** riscos: quando uma descoberta só reforça um risco existente, ela aparece na seção 1 como evidência e, se for o caso, com probabilidade/impacto revisados. Riscos novos continuam a numeração (R-24 em diante). Escala Baixa/Média/Alta; exposição qualitativa como no Passo 1. Mitigações são estratégias preliminares, não decisões.

## 1. Riscos do Passo 1 atualizados com evidência

| ID | Risco (resumo) | Evidência do Passo 2 | Prob. (antes → agora) | Impacto | Exposição | Etapa responsável |
|---|---|---|---|---|---|---|
| R-01 | Isolamento insuficiente | 26 recursos mapeados; 12 com risco Alto de colisão, 7 Médio ([08](08-isolation-assessment.md)); endereços fixos nos dois lados (API: porta, CORS, anexos, banco; front: porta `strictPort`, URL da API em 3 arquivos) | Alta → **Alta (confirmada)** | Alto | **Crítica** | Ambiente / isolamento |
| R-02 | Dependência de configuração local | `.env` obrigatório por `--env-file` (`api/package.json:9-12`); sem `node_modules`; `postinstall` do Prisma baixa engines; imagem `postgres:16` sem digest; `.env` do front inexistente | Média → **Alta** | Alto | **Crítica** | Ambiente; Passo 19 |
| R-03 | Gates só detectam o kit | O kit não cobre `import type` em G4/G7/G9, `process['env']`, `import()` dinâmico, `.tsx`, subcaminhos `openai/*` ([09 §2.2](09-quality-and-kit-gates-assessment.md#22-violações-modelo)) | Alta | Alto | **Crítica** | Gates (bateria adversarial) |
| R-04 | Regra desligada silenciosamente | Hoje não há ferramenta; tsconfig já deixam `vite.config.ts` e `vitest*.mts` fora do `include` | Média | Alto | Alta | Gates |
| R-05 | Falsos positivos (G10) | Usos implícitos: devDependency `prisma` sem script, `@types/*`, `tsx`, `@vitejs/plugin-react`; exports usados só no próprio arquivo (VIO-029) | Média → **Alta** | Médio | Alta | Gates |
| R-06 | Falsos negativos em imports só de tipo | Violações reais por `import type` (G6 `attachment-service.ts:4`, G8 em 2 arquivos) e por `import()` dinâmico (`attachment-service.test.ts:9`) | Alta (confirmada) | Alto | **Crítica** | Gates |
| R-07 | Ciclos/arquivos órfãos não analisados | Todas as 19 violações-modelo do kit são arquivos órfãos | Média | Alto | Alta | Gates |
| R-08 | Regressão funcional na refatoração | 30 violações confirmadas; G4/G5/G6/G7 tocam 5 rotas, 2 serviços, 2 testes, middleware, worker, integrations, main; `HttpError` é o veículo de status 403/404/409/413/415/422 dos serviços | Alta | Alto | **Crítica** | Passo 9 |
| R-09 | Interpretação do brief | Pendências Q-01, aprovação dos derivados e Q-27 ainda abertas | Média | Alto | Alta | Igor / Passo 3 |
| R-10 | Instruções para agentes erradas | `CLAUDE.md`: 7 instruções falsas, 5 nocivas, 4 contraditórias ([12](12-agent-governance-assessment.md)) | Média → **Alta (confirmada)** | Médio | Alta | Documentação |
| R-11 | Hashes de incidentes inválidos | Sem registro de incidentes ainda | Média | Alto | Alta | Incidentes |
| R-12 | Falta de evidência | G1 e G3 NÃO VERIFICADOS; nenhum serviço executado | Média | Médio | Média | Passo 4 |
| R-13 | Incompatibilidade com critérios oficiais | Commit base `e515681` é do autor do repositório base e não foi alterado (PR-01 INFERIDA, não confirmada no upstream) | Baixa | Alto | Média | Passo 4 |
| R-14 | Seed não idempotente | `seed.ts:7-32` com `create` sobre índice único; `README.md:96`; `CLAUDE.md:62` normaliza o defeito | Alta (confirmada) | Alto | **Crítica** | Ambiente |
| R-15 | CRLF / Windows | 124 arquivos `w/crlf`, sem `.gitattributes`; `kit-gates/verificar.sh` em CRLF | Alta (confirmada) | Alto | **Crítica** | Decisão Q-27 / DP-09 |
| R-16 | Derrubada afeta outra cópia | Compose sem `name:` (projeto = nome da pasta); docs recomendam `docker compose down -v` e `kill -9` por porta | Média → **Alta** | Alto | **Crítica** | Ambiente |
| R-17 | Lockfile reescrito | Locks v3 íntegros e coerentes (favorável a `npm ci`); README e `CLAUDE.md:37,100` mandam `npm install` | Alta | Médio | Alta | Ambiente |
| R-18 | Artefatos gerados não ignorados | `.gitignore` só cobre `node_modules`, `.env`, `dist` | Média | Médio | Média | Ambiente + Gates |
| R-19 | Hook inativo | Nenhum hook hoje; `.git/hooks` é comum às worktrees (INFERIDO), o que facilita cobrir `copia-b` | Média | Alto | Alta | Hook |
| R-20 | Esforço acima do previsto | 49 registros no catálogo de violações, 22 gaps de harness | Média → **Alta** | Médio | Alta | Planejamento (Passo 3) |
| R-21 | Processos órfãos/duplicados | API e worker sem tratamento de sinais nem `$disconnect`; sem PIDs; Vite `strictPort` | Média | Alto | Alta | Ambiente |
| R-22 | Conflito com serviços da máquina do avaliador | Porta 5432 publicada no host; 4000/5173 fixas | Média | Médio | Média | Ambiente |
| R-23 | Triagem acima de 15 s | Intervalo de 2 s + polling de 3 s (INFERIDO dentro do limite) | Baixa | Médio | Baixa | Passo 4 |

## 2. Riscos novos

| ID | Descrição | Evidência | Prob. | Impacto | Exposição | Requisitos afetados | Mitigação preliminar | Etapa |
|---|---|---|---|---|---|---|---|---|
| R-24 | **Testes unitários dependem da elisão de imports de tipo.** Se um teste ou serviço passar a importar um repositório como valor, `config/env.ts` roda `schema.parse(process.env)` no carregamento e o G3 falha sem `DATABASE_URL` | `repositories/prisma.ts:2-5`, `config/env.ts:8`; testes importam repositórios só como tipo | Média | Médio | Média | RT-03, RF-14 | Garantir que a suíte unitária rode sem banco e sem `.env` em todo ciclo de gates | Passo 9 / Gates |
| R-25 | **Caixa-preta frágil a dados compartilhados.** Asserções assumem exclusividade do banco (primeiro item da lista, deltas exatos de estatísticas); isolamento incompleto produz falhas que parecem regressão | `blackbox/tests/tickets.test.ts:98`, `stats.test.ts:47-51` | Média | Alto | Alta | RN-01, CA-AMB-05 | Validar sempre com bancos separados e execuções sequenciais | Ambiente / validação |
| R-26 | **CORS por cópia × contrato HTTP.** Tornar a origem configurável muda cabeçalhos; a caixa-preta não envia `Origin` (nenhuma ocorrência em `blackbox/`), mas o comportamento do front depende disso | `api/src/http/app.ts:12`; [Q-30](../requirements/06-open-questions.md#q-30) | Baixa | Médio | Baixa | RN-01, RF-17 | Manter o mesmo comportamento para a origem padrão; documentar a decisão | Passo 3 |
| R-27 | **Remover dependências mortas altera o lockfile.** Corrigir G10 (`lodash`, `axios`) exige atualizar `package-lock.json`; versões diferentes do npm podem reescrever outros metadados | `api/package.json:22`, `web/package.json:15`; `ENUNCIADO.md:273` | Alta | Médio | Alta | RT-04, RO-08 | Fixar a forma de atualização do lock e revisar o diff do lock em toda mudança | Passo 9 |
| R-28 | **Testes de integração apagam o banco configurado.** `cleanDatabase()` remove todas as tabelas do banco de `DATABASE_URL_TEST`; configuração por cópia errada pode apontar para o banco principal | `api/test/integration/helpers.ts:3-8`, `vitest.integration.config.mts:12` | Baixa | Médio | Baixa | RE-09, RO-02 | Separar explicitamente os bancos de teste por cópia | Ambiente |
| R-29 | **Unificar a sugestão de resposta pode mudar o texto fake.** A caixa-preta exige o texto exato `Olá, <nome>! Recebemos o seu chamado "<título>" e a nossa equipe já está analisando.` | `blackbox/tests/suggest.test.ts:14-16`, `routes/tickets.ts:133-135`, `ai-client.ts:46-48` | Média | Alto | Alta | RN-01, RN-03, DP-10 | Reaproveitar exatamente o texto atual ao mover para `integrations/` | Passo 9 |
| R-30 | **Escopo dos verificadores menor que o escopo das regras.** G1/G2/G10 valem para `api/` e `web/`, mas os tsconfig não incluem `vite.config.ts` nem `vitest*.mts`; o blackbox não tem tsconfig | `api/tsconfig.json:12`, `web/tsconfig.json:14` | Média | Médio | Média | RT-01, RT-02, RT-06, Q-03 | Definir o escopo de cada gate a partir das pastas da regra | Passo 3 / Gates |
| R-31 | **Node mínimo efetivo maior que o declarado.** `engines` diz `>=22`; `vitest@5.0.3` exige `^22.12.0`, `vite@8.3.2` `>=22.12` | lockfiles | Baixa | Médio | Baixa | RT-08, PR-03 | Verificar a versão do Node na subida e informar claramente | Ambiente |
| R-32 | **Front sem testes automatizados.** Refatorações de G5/G8 no front podem quebrar telas sem detecção; o avaliador verifica a UI manualmente (`ENUNCIADO.md:198,210`) | `web/` sem testes ([13](13-test-strategy-assessment.md)) | Média | Alto | Alta | RN-04, RN-05, RF-17, Q-36 | Roteiro manual reprodutível ou verificação mínima do front | Passo 3 (decisão) |

## 3. Resumo

| Exposição | Quantidade | Riscos |
|---|---|---|
| Crítica | 8 | R-01, R-02, R-03, R-06, R-08, R-14, R-15, R-16 |
| Alta | 14 | R-04, R-05, R-07, R-09, R-10, R-11, R-17, R-19, R-20, R-21, R-25, R-27, R-29, R-32 |
| Média | 6 | R-12, R-13, R-18, R-22, R-24, R-30 |
| Baixa | 4 | R-23, R-26, R-28, R-31 |
| **Total** | **32** | 23 do Passo 1 (atualizados) + 9 novos |

Mudanças em relação ao Passo 1: R-02 e R-16 subiram para Crítica; R-05, R-10 e R-20 tiveram probabilidade elevada; 9 riscos novos (R-24..R-32). Nenhum risco do Passo 1 foi descartado.
