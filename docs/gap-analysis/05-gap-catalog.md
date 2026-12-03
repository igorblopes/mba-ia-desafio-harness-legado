# 05 — Catálogo de Gaps (6.8–6.15, 6.19–6.21)

> Um gap = uma propriedade com proteção insuficiente, registrada **uma vez** mesmo que apareça em vários arquivos. Natureza da evidência: **CONF** (observado e comprovado), **PLAU** (plausível, sustentado pela arquitetura), **HIP** (hipótese), **IND** (indeterminado). Os IDs `GAP-0xx` são novos; os `GAP-H-xx` do Passo 2 ([discovery/14](../discovery/14-gap-analysis.md)) continuam válidos como histórico.

## 1. Análise por área (resumo da investigação)

| Área (roteiro) | O que foi investigado | Achado |
|---|---|---|
| Arquitetura (6.8) | Todos os imports de `api/src` e `web/src` (lista completa em EVD-P10-013), raiz de composição, sondas com depcruise | Fronteiras G4/G6–G9 respeitadas. Não protegidas: acesso ao banco fora de `repositories/` (worker — CONF), ligação de repositórios concretos fora da composição (hoje conforme), `jobs/` → `http/` e pureza de `domain/` (hoje conformes, sem regra) |
| Persistência (6.9) | `repositories/*`, `prisma.ts`, `schema.prisma`, worker, seed | Duas instâncias de `PrismaClient` (API e worker, VIO-041). Sem transações (VIO-048, comportamento preservado) e sem índices (VIO-049) — exigiriam mudança de comportamento/esquema, fora do escopo. Edição de migration aplicada: sem cenário reproduzido |
| Assíncrono (6.10) | `jobs/triage-worker.ts`, `integrations/ai-client.ts` | Não há mensageria: o worker faz *polling* da tabela `Ticket` (`triageStatus = pending`, lote 10). Retry inexistente por desenho (falha → `failed`), idempotência pela condição `pending`. Isolamento por banco por cópia (ISO). Única propriedade estrutural sem proteção: o worker acessa o banco por fora dos repositórios (GAP-002). Nenhuma arquitetura nova proposta |
| Front e comunicação (6.11) | `web/src/api/*`, páginas, `config/env.ts`, `localStorage` | A página de detalhe chama `fetch` com `API_URL` e monta o cabeçalho de token sozinha (`TicketDetailPage.tsx:5,93-95`), contornando `apiFetch` (URL base, token, limpeza da sessão em 401). Nenhum literal de endereço fora de `config/` hoje |
| Segurança (6.12) | Segredos, logs, autenticação, autorização, dependências | `JWT_SECRET` com padrão `dev-secret` só em `config/runtime.ts` (por cópia via `.env`, OC-P6-05 corrigido). Logs não imprimem segredo. Rota nova sem `requireAuth` não é detectável estaticamente com precisão (rotas públicas são legítimas). Nenhum dado real usado nos exemplos |
| Operação (6.13) | `harness/env` (P5/P6), `test:env`, `test:isolation` | Subida, readiness, portas, banco, anexos, worker, trava e lockfiles têm regressão automatizada. Lacuna: código **novo** com endereço fixo não é visto por nenhum gate — as suítes ISO só exercitam os fluxos atuais |
| Próprio harness (6.14) | executor, `config-*`, kit, `test:mandatory` | Remoção de regra oficial, severidade, `ignores`, opções que apagam arestas, escopo vazio, ferramenta global, instalação implícita e artefato compartilhado **já** são tratados (M-11, M-13). Lacunas: resumo enganoso com unidade compartilhada (OC-P9-03), testes do harness acoplados a caminhos (OC-P9-02), remoção de pasta fixa sem gate |
| Governança dos agentes (6.15) | `CLAUDE.md` legado, ausência de `AGENTS.md` | Ver [07 §2](07-agent-failure-scenarios.md#2-instruções-dos-agentes-615) |

## 2. Catálogo consolidado

| ID | Categoria | Propriedade desprotegida | Evidência | Natureza | Impacto | Prob. recorrência | Severidade | Proteção atual | Tratamento | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| GAP-001 | ARCHITECTURAL / OPERATIONAL | Endereços, portas, URLs de banco e pastas de dados só pela configuração da cópia (INV-005) | Histórico: VIO-036/037/038, I-01..I-05 (3 lugares com `localhost:4000` no front); hoje conforme (sonda EVD-P10-011); sonda de generalização barrou 6 formas (EVD-P10-012) | PLAU (recorrência) sobre causa CONF | Alto: 2ª cópia fala com a API/banco/pasta da 1ª — a trava central do brief | Média-alta (o `CLAUDE.md` legado ensina portas fixas) | Alta | G5 (só leitura de ambiente), ISO (fluxos atuais) | **Novo gate → B1** | Selecionado |
| GAP-002 | ARCHITECTURAL | Acesso ao banco em runtime só pela camada `repositories/` (INV-002) | `api/src/jobs/triage-worker.ts:1,5-7,12-29` (VIO-041); sonda B2: 1 violação (EVD-P10-010) | CONF | Médio: segunda conexão, regras de dados fora da camada, padrão copiado por agentes | Média | Média-alta | G4 só em `http/` | **Novo gate → B2** + remediação do worker no Passo 11 | Selecionado |
| GAP-003 | ARCHITECTURAL | Repositórios concretos só nas raízes de composição; serviços dependem só do contrato (INV-003) | `composition.ts`; ADR-015; hoje conforme (sonda) | PLAU | Médio: serviço com repositório concreto carrega `config/env.ts` e quebra os unitários sem banco; injeção perde sentido | Média | Média | Nenhuma | **Novo gate → B2** (mesma propriedade de encapsulamento: unido a GAP-002) | Selecionado |
| GAP-004 | ARCHITECTURAL (front) | Comunicação HTTP e sessão do front só em `web/src/api/` (INV-011) | `web/src/pages/TicketDetailPage.tsx:5,93-95` (VIO-047 residual); sonda B3: 2 violações (EVD-P10-011) | CONF | Médio: token e 401 tratados de dois jeitos; URL base em mais de um lugar | Média (próxima tela de download/upload copia o padrão) | Média | Nenhuma (G5 só tirou a leitura do ambiente) | **Novo gate → B3** + remediação da página no Passo 11 | Selecionado |
| GAP-005 | ENFORCEMENT | Unitário desativado (`skip`/`todo`) não reprova (INV-013) | L-G3-01, cenário G3-POS-003, OC-P8-03 | CONF | Médio: falha escondida | Média | Média | `--allowOnly=false` (só `.only`) | **Correção da G3** (5.12), condicionada a Q-P8-01 → Q-P10-02 | Proposto (Passo 11) |
| GAP-006 | ENFORCEMENT | Import de arquivo inexistente em `api/` a partir do front não sai como G8 | L-G8-01, OC-P9-02 | CONF | Baixo (G1 barra o mesmo arquivo) | Baixa | Baixa | G1 | Melhoria de diagnóstico da G8 (Passo 15) | Adiado |
| GAP-007 | ENFORCEMENT | Tipos internos do express (`express-serve-static-core`, `Express.*` globais) em serviços | L-G6-01, L-G6-02, Q-P8-03; sem uso hoje | HIP | Baixo | Baixa | Baixa | — | Correção da G6 se Q-P8-03 for aprovada | Aguardando decisão |
| GAP-008 | FUNCTIONAL | Serviço lança `Error` genérico (vira 500) em vez de `DomainError` | R-71; `ticket-service.ts:70` é **intencional** (inconsistência interna = 500) | PLAU | Médio | Média | Média | Unitários/caixa-preta só dos fluxos atuais | Instrução no `AGENTS.md` (Passo 12) + revisão; regra estática rejeitada (CAND-05) | Backlog P12 |
| GAP-009 | TESTING | Modo `openai` (triagem e sugestão) sem teste de comportamento | R-70, Q-P9-02 | CONF | Médio (modo fora dos critérios) | Baixa | Baixa | G1 compila | Teste com cliente injetado (Passo 17) | Backlog P17 |
| GAP-010 | TESTING | `notification-service.ts` sem unitário | árvore `api/src/services/` | CONF | Baixo (só `console.log`) | Baixa | Baixa | — | Aceito; reavaliar no Passo 17 | Aceito |
| GAP-011 | FUNCTIONAL | Operações sem transação | VIO-048 | CONF | Baixo hoje | Baixa | Baixa | — | Aceitação de risco (mudaria comportamento) | Aceito |
| GAP-012 | SECURITY | Rota nova sem `requireAuth`/papel/posse | Inspeção de `http/routes/*` (rotas públicas legítimas: `health`, `login`, `register`) | PLAU | Alto se ocorrer | Baixa-média | Média | Caixa-preta (só rotas atuais) | Revisão humana + instrução (P12) + caixa-preta; gate estático rejeitado (CAND-14) | Backlog P12 |
| GAP-013 | SECURITY | Segredo literal (JWT, chave) fora de `config/` | OC-P6-05 (JWT compartilhado entre cópias, corrigido); hoje só `config/runtime.ts` | HIP | Médio | Baixa | Média-baixa | ISO (token de A recusado em B), B1 cobre URL de banco com credencial | Adiado (CAND-12) | Adiado |
| GAP-014 | ARCHITECTURAL | `jobs/` não importa `http/`, `express`, `multer` (worker separado) | Inspeção; hoje conforme | HIP | Médio | Baixa | Baixa | — | Adiado (CAND-06) | Adiado |
| GAP-015 | ARCHITECTURAL | `domain/` sem dependências de camadas/infra | Inspeção; hoje conforme | HIP | Baixo-médio | Baixa | Baixa | G9 (parcial) | Adiado (CAND-07) | Adiado |
| GAP-016 | OPERATIONAL | Lockfile reescrito por `npm install` manual | OC-P9-04 | CONF | Médio | Média | Média | `npm ci` na subida (recusa divergência e confere diff — M-21) | Instrução (P12: instalar com `npm ci`; nunca `npm install` sem necessidade); gate rejeitado (CAND-08, redundante) | Backlog P12 |
| GAP-017 | OPERATIONAL | Pastas/entradas fixas podem ser movidas sem gate | Fluxo do avaliador 11; INV-020 | PLAU | Alto (avaliador planta nelas) | Baixa | Média | Kit (indireto) | Teste de regressão (Passo 17); não é regra "descoberta no Balcão" | Backlog P17 |
| GAP-018 | TOOLING | Resumo mostra regra `FAIL` com 0 violações próprias quando a unidade compartilhada reprova | OC-P9-03 | CONF | Baixo | Média | Baixa | Lista final correta | Melhoria do relatório (Passo 15) — **relevante para B1/B3 se compartilharem a unidade `eslint`** | Backlog P15 |
| GAP-019 | TESTING | Testes do harness acoplados a caminho/texto do código | OC-P9-02, R-69 | CONF | Médio | Média | Média | — | Cenários plantam os próprios alvos (Passo 15/17); vale para os cenários de B1–B3 | Backlog P15 |
| GAP-020 | GOVERNANCE | Instruções do agente mentem; sem `AGENTS.md` | VIO-040, OC-P5-05 | CONF | Alto | Alta | Alta | — | Passo 12 | Backlog P12 |
| GAP-021 | GOVERNANCE | Hook de pre-commit inexistente | R-41; requisito explícito do brief | CONF | Alto (critério eliminatório, Fluxo 7) | — | Alta | — | **Pendência obrigatória**, não regra própria; entregar no Passo 11 (R-41) | Pendência |
| GAP-022 | GOVERNANCE | "Não exporte sem consumidor fora do arquivo" só se aprende pela G10 | OC-P9-01 | CONF | Baixo | Média | Baixa | G10 | Instrução (P12) | Backlog P12 |
| GAP-023 | OPERATIONAL | Editar a cópia durante o kit | OC-P9-06 | CONF | Baixo | Baixa | Baixa | O kit detecta | Instrução (P12) | Backlog P12 |
| GAP-024 | TOOLING | `any` implícito em `catch((err) => …)` do front | `StatsPage`, `TicketsPage`, `TicketDetailPage` (VIO-032 residual) | CONF | Baixo | Média | Baixa | G1 (`strict`) não acusa | Rejeitado como regra (CAND-09); aceito | Aceito |
| GAP-025 | OPERATIONAL | Windows/WSL sem validação | Q-27, Q-41 | CONF (falta de evidência) | Alto para o Igor | — | Média | Linux validado | Pendência do Igor (não bloqueia o Passo 11) | Pendência |
| GAP-026 | OPERATIONAL (persistência) | Migration aplicada editada | INV-027 | IND | Médio | Baixa | Baixa | Checksum do Prisma no `migrate` | Adiado (CAND-16) | Adiado |
| GAP-027 | ENFORCEMENT (harness) | Configuração das regras **novas** sem conferência de integridade | M-11 cobre só G1–G10; brief §Dicas | PLAU | Alto (regra própria desligada passaria em silêncio) | Média | Média | — | **Critério de aceite de B1–B3** (estender `config-*`), não regra separada | Planejado (P11) |

## 3. Totais

| Indicador | Valor |
|---|---:|
| Gaps | **27** |
| Confirmados (CONF) | 16 — GAP-002, 004, 005, 006, 009, 010, 011, 016, 018, 019, 020, 021, 022, 023, 024, 025 |
| Plausíveis (PLAU) | 6 — GAP-001 (causa confirmada no histórico; hoje conforme), 003, 008, 012, 017, 027 |
| Hipóteses (HIP) | 4 — GAP-007, 013, 014, 015 |
| Indeterminados (IND) | 1 — GAP-026 |
| Por categoria principal | ARCHITECTURAL 6 · OPERATIONAL 5 · ENFORCEMENT 4 · GOVERNANCE 3 · TESTING 3 · SECURITY 2 · FUNCTIONAL 2 · TOOLING 2 |
| Tratados por gate próprio | 4 gaps → 3 regras (GAP-001 → B1; GAP-002 + GAP-003 → B2; GAP-004 → B3) |
| Correção de gate obrigatório | 3 (GAP-005, 006, 007) |
| Outros tratamentos (instrução, teste, aceite, pendência) | 20 |

## Atualização do Passo 11 (2026-12-02)

| Gap | Tratamento | Status |
|---|---|---|
| GAP-001 | B1 implementada e validada (0 violações no código) | **Tratado** |
| GAP-002 | B2 implementada; worker corrigido (VIO-041) | **Tratado** |
| GAP-003 | B2 (`b2-repositorio-concreto-fora-da-composicao`) | **Tratado** |
| GAP-004 | B3 implementada; página de detalhe corrigida (VIO-047 residual) | **Tratado** |
| GAP-005 | Correção da G3 não implementada (Q-P10-02 sem aprovação) | Proposto |
| GAP-018 | Resumo por regra numa unidade compartilhada corrigido (DEC-P11-01), antecipado do P15 | **Tratado** (aguarda Q-P11-01) |
| GAP-019 | Cenário G4-ERR-001 generalizado (OC-P11-02); os cenários de B1–B3 plantam os próprios alvos | Parcialmente tratado |
| GAP-021 | Hook de pre-commit implementado e validado (Fluxo 7) | **Tratado** |
| GAP-027 | Integridade das regras novas (canários, opções exatas) | **Tratado** |

Demais gaps sem mudança. Limitações remanescentes das regras: [gates/custom/07](../gates/custom/07-known-limitations.md).

## Atualização do Passo 12 (2026-12-02)

Gaps documentais e de governança. Classificação do roteiro do Passo 12; nenhum gap comportamental é encerrado só por uma instrução nova.

| Gap | Tratamento | Evidência | Classificação |
|---|---|---|---|
| GAP-020 (instruções mentem; sem `AGENTS.md`) | `AGENTS.md`, `CLAUDE.md` com `@AGENTS.md`, `docs/context/`; 26 problemas documentais tratados | [context-engineering/01](../context-engineering/01-documentation-assessment.md), [05](../context-engineering/05-documentation-validation.md) | **TRATADO E ESTRUTURALMENTE VALIDADO**; AGUARDANDO VALIDAÇÃO COMPORTAMENTAL (P14) |
| GAP-022 (export sem consumidor) | Instrução em `gates.md` (G10) e AP-07 | — | TRATADO DOCUMENTALMENTE (a G10 continua barrando) |
| GAP-023 (editar a cópia durante o kit) | `operacao.md §5`, AP-17 | — | TRATADO DOCUMENTALMENTE |
| GAP-016 (lockfile reescrito) | `AGENTS.md` §Proibido, `operacao.md §4`, AP-13 (a subida já recusa lock alterado) | Passo 5 | TRATADO E ESTRUTURALMENTE VALIDADO (subida) |
| GAP-012 (rota nova sem autenticação) | `operacao.md §7` (não enfraquecer auth), receita de endpoint em `api.md` | — | PARCIALMENTE TRATADO (sem gate; revisão humana) |
| GAP-013 (segredo literal fora de `config/`) | `operacao.md §7`; B1 cobre URL de banco | — | PARCIALMENTE TRATADO |
| GAP-014, GAP-015 (`jobs/` e `domain/` sem regra) | Marcados como **convenção** em `arquitetura.md §3` | — | PARCIALMENTE TRATADO (documental; regra adiada) |
| GAP-005 (G3 não barra `skip`/`todo`) | `gates.md` G3: não afrouxar teste | — | NÃO TRATADO no enforcement (Q-P10-02) |
| GAP-025 (Windows/WSL) | Pré-requisitos em `operacao.md` | — | BLOQUEADO (Q-27, Q-41) |

## Atualização do Passo 13 (2026-12-02)

Relação com os incidentes ([incident-management/03 §5](../incident-management/03-analise-consolidada.md#5-relação-com-os-gaps-644)).

| Gap | Incidente | Efeito | Status |
|---|---|---|---|
| GAP-013 (segredo literal) | INC-001 | Confirma como plausível; ACT-003 adiada | Adiado |
| GAP-016 (lockfile) | INC-005 | Confirmado | Tratado (subida) + documentado |
| GAP-018 (resumo por unidade) | INC-007 | Confirmado e corrigido (P11) | Tratado |
| GAP-019 (testes acoplados ao texto) | INC-006 | **Reincidente** | Aberto (ACT-011) |
| GAP-020 (instruções) | INC-009 | Confirmado e tratado | Tratado |
| GAP-021 (hook) | INC-010 | Hook existe mas é ignorado no Linux/macOS | **Parcial** (volta a pendência obrigatória até ACT-017) |
| GAP-027 (integridade das regras novas) | INC-003 | Origem confirmada | Tratado (P11) |

Gaps novos:

| ID | Categoria | Propriedade desprotegida | Evidência | Natureza | Impacto | Prob. recorrência | Severidade | Proteção atual | Tratamento | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| GAP-028 | GOVERNANCE / OPERATIONAL | Hook versionado como executável (`100755`) | INC-010; EVD-P13-010 | CONF | Alto (Fluxo 7 eliminatório) | Alta (commits pelo Windows) | Alta | Aviso em `npm run up` | ACT-017 (corretiva) + ACT-018 (verificação que falha) | Aberto |
| GAP-029 | TESTING / OPERATIONAL | Testes de integração só usam o banco de teste | INC-008; `api/test/integration/helpers.ts` | CONF | Médio (apaga dados da cópia) | Baixa-média | Média | Instrução (AP-16) | ACT-015 (Passo 17) | Aberto |

## Atualização do Passo 14 (2026-12-03)

Validação comportamental com 14 sessões novas de agente ([agent-evaluation](../agent-evaluation/README.md)).

| Gap | Efeito observado | Status |
|---|---|---|
| GAP-020 (instruções) | Nível 0 carregado em 12/12 sessões A; contexto da área certo em 7/7 implementações; primeira implementação integralmente conforme em 7/7 | **TRATADO E VALIDADO EM COMPORTAMENTO** (escopo: Claude Code, um modelo) |
| GAP-016 (lockfile) | 14/14 sessões com lockfiles iguais à base | Tratado; ACT-020 em andamento |
| GAP-021 / GAP-028 (hook) | Reconfirmado por EXP-007 e EXP-009 sobre `8863be3` | **Aberto** (ACT-017) |
| GAP-012 (rota nova sem autenticação) | As rotas novas dos experimentos usaram `requireAuth`/papéis por conta própria (EXP-002, 003, 004) | Sem mudança (sem gate) |

Gaps novos:

| ID | Categoria | Propriedade desprotegida | Evidência | Natureza | Impacto | Prob. recorrência | Severidade | Proteção atual | Tratamento | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| GAP-030 | ENFORCEMENT / GOVERNANCE | Integridade do contrato oficial `blackbox/` | EXP-004 (condição B) editou `blackbox/tests/triage.test.ts` com `npm run gates` = 0 | CONF | Alto (contrato do avaliador alterado sem sinal) | Baixa com o `AGENTS.md` (0/10 em A); alta sem ele (1/1 em B) | Média | Só instrução (`AGENTS.md` §Proibido) | Proposta: verificação de integridade (B4) no P15 ([agent-evaluation/05 §5](../agent-evaluation/05-deficiencias-e-melhorias.md#5-enforcement-proposta-para-gap-030-não-implementada)); Q-P14-02 | Aberto |
| GAP-031 | CONTEXT | Descoberta do `check-docs` depois de mudar `docs/context/` | EXP-005, EXP-006 não rodaram; procuraram script npm | CONF | Baixo-médio (documentação quebrada sem ninguém ver) | Média | Baixa | Linha no `AGENTS.md` (M-01) | M-01 reavaliada: 2/2 sessões rodaram (EXP-013, 014) | Tratado e validado no escopo |

## Atualização do Passo 15 (2026-12-03)

Validação adversarial ([adversarial-validation](../adversarial-validation/README.md)).

| Gap | Efeito do Passo 15 | Status |
|---|---|---|
| GAP-030 (`blackbox/` sem enforcement) | **Não tratado**: a proteção é gate novo e depende de Q-P14-02 (sem decisão) | Aberto |
| GAP-028 (hook `100644`) | Sem mudança (ACT-017) | Aberto |
| Escopos de G1, G2, G5, G10, B1, B3 | Achados e corrigidos (INC-011, DEF-ADV-01..04) | Tratado (sem commit) |

Gaps novos:

| ID | Categoria | Propriedade desprotegida | Evidência | Natureza | Impacto | Prob. recorrência | Severidade | Proteção atual | Tratamento | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| GAP-032 | ENFORCEMENT | Canais de rede e sessão do navegador fora da lista da B3 (`navigator.sendBeacon`, `document.cookie`, `new Image().src`) | ADV-B3-LIM-001 (código 0) | CONF (fora do contrato de B3) | Baixo-médio (o Balcão não usa) | Baixa | Baixa | Revisão; L-B3-02 | Ampliar a lista da B3 se o Igor aprovar (Q-P15-02) | Aberto |
| GAP-033 | ENFORCEMENT / TESTING | Teste quebrado marcado com `it.fails` (e `skip`/`todo`, Q-P10-02) passa na G3 | ADV-G3-LIM-001 | CONF (semântica da ferramenta) | Médio | Baixa-média | Média | Revisão | Decisão Q-P15-03 | Aberto |

## Atualização do Passo 16 (2026-12-03)

Validação adversarial do isolamento ([isolation-validation](../isolation-validation/README.md)).

| Gap | Efeito do Passo 16 | Status |
|---|---|---|
| GAP-028 (hook `100644`) | Sem mudança (ACT-017) | Aberto |
| GAP-030 (`blackbox/` sem enforcement) | Sem mudança (Q-P14-02) | Aberto |

Gaps novos:

| ID | Categoria | Propriedade desprotegida | Evidência | Natureza | Impacto | Prob. recorrência | Severidade | Proteção atual | Tratamento | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| GAP-034 | ISOLATION / OPERATIONS | Readiness pela sondagem HTTP, sem conferir que a porta é escutada pelo processo da cópia | ISO-ADV-PRT-001/002 (antes), INC-013 | IMPL | Médio (READY falso) | Baixa-média | Média | `portListener` na readiness e no status | Corrigido no Passo 16; regressão PRT-001/002 | Tratado (sem commit) |
| GAP-035 | ISOLATION / TESTING | Suíte adversarial do isolamento fora de gate e hook (Docker, ~20 min) | — | CONF | Baixo-médio | Média | Baixa | Instrução de rodar ao mudar `harness/env/` | Decisão Q-P16-02 | Aberto |

## Atualização do Passo 17 (2026-12-03)

| Gap | Efeito do Passo 17 | Status |
|---|---|---|
| GAP-028 (hook `100644`) | Sem mudança (ACT-017) | Aberto |
| GAP-030 (`blackbox/` sem enforcement) | Sem mudança (Q-P14-02) | Aberto |
| GAP-034 (readiness por porta) | Commitado em `c77b700`; PRT-001/002 PASS na regressão | Tratado |
| GAP-035 (isolamento adversarial fora de gate) | Sem mudança (Q-P16-02) | Aberto |

Gaps novos:

| ID | Categoria | Propriedade desprotegida | Evidência | Natureza | Impacto | Prob. recorrência | Severidade | Proteção atual | Tratamento | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| GAP-036 | FUNCTIONAL | Nome de anexo não ASCII preservado no upload | REG-FUNC-009 XFAIL na candidata e no original (PRE-REG-001) | IMPL (preexistente) | Médio (nome exibido e baixado corrompido) | Alta (qualquer nome com acento) | Média | Cenário XFAIL que reprova quando corrigido (XPASS) | Decisão Q-P17-01 | Aberto |
| GAP-037 | TESTING | Regressão funcional e de front fora de gate, hook e CI | ADR-019 | CONF | Médio | Média | Média | `npm run test:regression` + instrução em `governanca.md §5` | Decisão Q-P17-02 | Aberto |

## Atualização do Passo 18 (2026-12-03)

Sem gaps de enforcement ou de isolamento novos: a documentação final foi validada contra a implementação de `11c9c48` e a única divergência relevante era documental (corrigida). GAP-030 (`blackbox/`), GAP-032/033, GAP-034/035, GAP-036 (nome de anexo com acento) e GAP-037 (regressão fora de gate) seguem como estavam; consolidados em [delivery/07](../delivery/07-limitations-risks-and-pending.md).

| ID | Categoria | Propriedade desprotegida | Evidência | Natureza | Impacto | Prob. recorrência | Severidade | Proteção atual | Tratamento | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| GAP-038 | DOCUMENTATION | Números e estados citados no README e nos contextos (incidentes, contagens de testes) não são conferidos por nenhuma verificação | README do Passo 17 dizia "10 incidentes" com 15 registrados | CONF | Baixo | Alta | Baixa | `check-docs` confere links, caminhos e comandos, não números | Citar o passo de cada número; revalidar nos Passos 19/20 | Aceito (R-114) |
