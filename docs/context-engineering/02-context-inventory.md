# 02 — Conhecimento essencial e inventário de contexto (6.6–6.7)

> O que um agente precisa saber, quando, e onde isso está agora. Classes: **EG** essencial global (nível 0, carregado sempre) · **EC** essencial por componente · **NT** necessário por tipo de tarefa · **RC** referência consultiva · **H** histórico.

## 1. Conhecimento essencial (6.6)

| Conhecimento | Classe | Momento | Fonte antes do Passo 12 | Fonte agora |
|---|---|---|---|---|
| O que é o Balcão e as partes (API, worker, front, caixa-preta, harness, kit) | EG | Início | `CLAUDE.md` (parcial, sem harness) | `AGENTS.md` |
| Comandos de subir, estado, derrubar, gates, testes, kit | EG | Início | README (humano); `CLAUDE.md` com comandos falsos | `AGENTS.md` |
| Contas da seed | EG | Início | README | `AGENTS.md` |
| Regras de camada G4–G9 e B1–B3 | EG | Início | Nenhuma fonte para agentes | `AGENTS.md` (resumo) → [arquitetura.md](../context/arquitetura.md) |
| G1, G2, G3, G10 em uma linha | EG | Início | Nenhuma | `AGENTS.md` |
| Proibições (supressão, configuração de gate, kit, caixa-preta, `npm install`, `kill -9`, Git destrutivo, segredos) | EG | Início | `CLAUDE.md` mandava o contrário em parte | `AGENTS.md` |
| Fluxo mínimo e critério de conclusão | EG | Início | `CLAUDE.md` (fluxo manual falso) | `AGENTS.md` → [governanca.md](../context/governanca.md) |
| Sessão nova após mudar instruções | EG | Ao mudar instruções | Só no brief | `AGENTS.md`, `CLAUDE.md`, governanca.md §7 |
| Onde está o detalhe | EG | Início | — | `AGENTS.md` → [README](../context/README.md) |
| Mapa do repositório e onde colocar cada coisa | EC | Antes de mudar código | `CLAUDE.md` (falso) | [arquitetura.md](../context/arquitetura.md) |
| Camadas da API, composição, erros, configuração, worker | EC | Mudança em `api/` | ADR-015, remediation/06 | [api.md](../context/api.md) |
| Camada de acesso e sessão do front | EC | Mudança em `web/` | B3.md | [web.md](../context/web.md) |
| Isolamento entre cópias, portas, dados | NT | Operação, várias cópias | isolation/*, README | [operacao.md](../context/operacao.md) §1, §3 |
| Dependências e lockfiles | NT | Mudar dependência | ADR-007, README | operacao.md §4 |
| Kit oficial e quando rodá-lo | NT | Mudar ferramenta de gate | kit-gates/README, brief | operacao.md §5, [gates.md](../context/gates.md) §5 |
| Git seguro | NT | Commit, restauração | — | operacao.md §6 |
| Segurança e dados sensíveis | NT | Configuração, logs, relatos | — | operacao.md §7 |
| Diagnóstico de falhas operacionais | NT | Falha de `up`/`status` | infrastructure/06, README | operacao.md §8 |
| Como evitar e corrigir cada gate; estados do executor | NT | Antes de escrever código coberto; falha de gate | Especificações (sem orientação, exceto B1–B3 §7), gates/04 | gates.md |
| Padrões corretos e antipadrões | NT | Implementar | remediation/*, relatórios | [padroes.md](../context/padroes.md) |
| Autonomia, hierarquia, validação, relato, subagentes, manutenção | NT | Decidir, concluir, delegar, mudar instruções | architecture/12 (plano) | governanca.md |
| Semântica completa de uma regra | RC | Falha difícil, falso positivo | `docs/specifications/gates/<ID>.md` | idem |
| Decisões e porquês | RC | Mudar decisão | `docs/architecture/adr/` | idem |
| Requisitos, rastreabilidade, riscos, questões | RC | Decisão de escopo | `docs/requirements/` | idem |
| Fluxos de negócio | RC | Mudar regra de negócio | discovery/05 | idem (rotulado como histórico de caminhos) |
| AS-IS, baseline, violações corrigidas, gaps, planos, evidências | H | Investigar causa | `docs/discovery/`, `baseline/`, `remediation/`, `gap-analysis/`, `planning/` | idem, rotulado no mapa |

O nível 0 tem 9 itens essenciais globais; o resto entra sob demanda.

## 2. Unidades de contexto (6.7)

| ID | Título | Conhecimento | Escopo | Público | Carregamento | Fonte canônica | Regras | Depende de | Risco se ignorado | Atualização |
|---|---|---|---|---|---|---|---|---|---|---|
| CTX-001 | Missão e partes | O que é o Balcão, o que não pode mudar | Global | Todos | Inicial | `AGENTS.md` (brief como origem) | RN, RA-07 | — | Feature nova, contrato quebrado | Muda só com o brief |
| CTX-002 | Comandos oficiais | up, status, down, gates, testes, kit | Global | Todos | Inicial | `package.json` + [operacao.md §2](../context/operacao.md#2-comandos) | RF-01..RF-07 | — | Comando inexistente, subida manual com portas fixas | Ao mudar script |
| CTX-003 | Contas da seed | 3 contas públicas | Global | Todos | Inicial | `api/prisma/seed.ts` | RN-02 | — | Login falha nos testes manuais | Nunca (fixas) |
| CTX-004 | Regras de camada | G4–G9, B1–B3 em uma linha cada | Global | Todos | Inicial | Configuração + especificações | G4–G9, B1–B3 | CTX-008 | Violação descoberta só no gate | Ao mudar regra |
| CTX-005 | Regras de qualidade | G1, G2, G3, G10 | Global | Todos | Inicial | Especificações | G1–G3, G10 | — | `any`, export morto | Ao mudar regra |
| CTX-006 | Proibições | Supressão, enfraquecimento, kit, Git e processos destrutivos, lockfile, segredos | Global | Todos | Inicial | `AGENTS.md` + governanca.md §4 | RG, RO, CA-GAT-04 | — | Harness enfraquecido, dados perdidos | Ao surgir incidente |
| CTX-007 | Fluxo e conclusão | Passos mínimos e Definition of Done | Global | Todos | Inicial (resumo) / sob demanda | [governanca.md §2, §6](../context/governanca.md) | — | CTX-002 | Conclusão sem validação | Ao mudar processo |
| CTX-008 | Mapa do repositório e fronteiras | Onde fica cada responsabilidade; matriz de imports | Arquitetural | Agente que muda código | Sob demanda (nível 1) | [arquitetura.md](../context/arquitetura.md) | G4–G9, B1–B3 | — | Código na camada errada | Ao mudar fronteira |
| CTX-009 | Contexto da API | Camadas, receitas, erros, testes, worker | `api/` | Agente da API | Sob demanda | [api.md](../context/api.md) | G1–G7, G9, G10, B1, B2 | CTX-008 | Rota com Prisma, serviço com express | Ao mudar API |
| CTX-010 | Contexto do front | Camada `web/src/api/`, config, receitas | `web/` | Agente do front | Sob demanda | [web.md](../context/web.md) | G1, G2, G5, G8–G10, B1, B3 | CTX-008 | `fetch` na página, tipo importado de `api/` | Ao mudar front |
| CTX-011 | Operação e isolamento | Identidade da cópia, comandos, proibições de isolamento, diagnóstico | Operação | Todos | Sob demanda | [operacao.md](../context/operacao.md) + isolation/03 | RO-01..RO-05 | CTX-002 | Derrubar outra cópia | Ao mudar `harness/env` |
| CTX-012 | Dependências e lockfiles | `npm ci`, quando mudar dependência | Operação | Todos | Sob demanda | operacao.md §4 + ADR-007 | RO-08, RO-11 | — | Lock reescrito | Ao mudar instalação |
| CTX-013 | Kit oficial | Integridade e procedimento | Gates | Quem mexe em gate | Sob demanda | operacao.md §5 + `kit-gates/README.md` | CA-GAT-02 | — | Regra desligada em silêncio | Fixo |
| CTX-014 | Git e preservação | Estado inicial, staging, restauração localizada | Global | Todos | Sob demanda (proibições no nível 0) | operacao.md §6 | — | — | Trabalho do humano perdido | Raro |
| CTX-015 | Segurança | Segredos, credenciais públicas, conteúdo não confiável | Global | Todos | Sob demanda | operacao.md §7 | GAP-012, GAP-013 | — | Segredo vazado, auth enfraquecida | Ao surgir risco |
| CTX-016 | Matriz preventiva dos gates | Não faça / faça por regra | Gates | Agente que escreve código | Sob demanda | [gates.md §1](../context/gates.md) (resumo) / especificações | G1–G10, B1–B3 | CTX-008 | Correção pelo sintoma | Ao mudar regra |
| CTX-017 | Interpretação e correção | Estados, códigos, protocolo, não enfraquecimento | Gates | Agente com falha | Sob demanda | gates.md §2–§4 + gates/04 | — | CTX-016 | `ERROR` tratado como aprovação; regra afrouxada | Ao mudar executor |
| CTX-018 | Padrões | P-01..P-10 com arquivos de referência | Código | Agente que implementa | Sob demanda | [padroes.md §1](../context/padroes.md) | vários | CTX-008 | Reinventar abstração | Ao mudar código de referência |
| CTX-019 | Antipadrões | AP-01..AP-20 com origem | Código/operação | Agente | Sob demanda | padroes.md §2 | vários | — | Repetir erro conhecido | A cada ocorrência |
| CTX-020 | Autonomia e hierarquia | O que pode sozinho, conflitos | Global | Agente | Sob demanda | governanca.md §1, §4 | — | — | Ação sem autorização | Ao mudar processo |
| CTX-021 | Sessões e subagentes | Carregamento, sessão nova, delegação | Global | Agente principal | Sob demanda (aviso no nível 0) | governanca.md §7 | Dica do brief | — | Instrução antiga em uso | Ao mudar ferramenta |
| CTX-022 | Manutenção das instruções | O que atualizar e como conferir | Documentação | Quem muda instruções | Sob demanda | governanca.md §8 + `check-docs.mjs` | RG-04 | — | Documentação mente de novo | Raro |
| CTX-023 | Semântica de cada regra | Escopo exato, exemplos, limites | Regra | Agente com falha difícil | Referência | `docs/specifications/gates/<ID>.md` | cada regra | — | Falso positivo mal relatado | Com a regra |
| CTX-024 | Decisões | Porquês | Projeto | Quem muda decisão | Referência | `docs/architecture/adr/` | — | — | Desfazer decisão sem saber | ADR novo |
| CTX-025 | Requisitos e riscos | Brief formalizado, rastreabilidade, riscos, questões | Projeto | Quem decide escopo | Referência | `docs/requirements/` | todos | — | Escopo errado | A cada passo |
| CTX-026 | Histórico | AS-IS, baseline, remediação, gaps, planos, evidências | Projeto | Investigação | Histórico | pastas do nível 4 | — | — | Lido como regra vigente (por isso o rótulo) | Congelado |

26 unidades: 7 iniciais (CTX-001..007), 15 sob demanda (CTX-008..022), 3 de referência (CTX-023..025) e 1 histórica (CTX-026).
