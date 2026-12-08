# 04 — README, instruções dos agentes, incidentes, decisões e os 20 passos do roteiro

> Passo 20, 2026-12-08, sobre `ee01c50` mais as correções documentais deste passo.

## 1. README contra o "Entregável"

| Exigência do enunciado | Seção do README | Conferência | Status |
|---|---|---|---|
| Pré-requisitos | §2.1 | Tabela com Linux/macOS, Node ≥ 22.12, npm, Git, Docker/Compose; Playwright opcional | PASS |
| Comando de subir | §2.2, §2.3 | `npm run up`; executado nesta auditoria | PASS |
| Comando de derrubar | §2.8 | `npm run down`; executado | PASS |
| Comando de gates | §2.7 | `npm run gates`; executado | PASS |
| O que a subida informa | §2.4 | Confere com a saída real ([03 §1](03-operacao-isolamento-e-funcional.md#informações-que-a-subida-exibe-exigidas-pelo-enunciado)) | PASS |
| Contas da seed | §2.6 | As 3 contas; logins feitos | PASS |
| Regras G1–G10 e a ferramenta de cada uma | §5.1 | Tabela regra → ferramenta → configuração | PASS |
| Regras próprias e a ferramenta de cada uma | §6 | B1–B3 com motivação, ferramenta e especificação | PASS |
| Como aplicar o exemplo de violação de cada regra própria | §7 | Tabela aplicar / resultado / restaurar; executada à mão (AUD-F6) | PASS |
| Como as cópias foram isoladas | §4, §8.1 | — | PASS |
| Como as violações que já existiam foram corrigidas | §8.2 | — | PASS |
| O que mudou na documentação para agentes | §8.4 | — | PASS |
| Link para o registro de incidentes | §10 | `docs/incidentes.md`, presente na revisão | PASS |

Achado NC-P20-02: o aviso "Estado desta documentação" (topo) e a linha "Entrega do Passo 19" (§13) ainda diziam que a auditoria final não tinha sido feita e que o SHA do Passo 19 precisava ser reconferido. Atualizados neste passo, com link para esta pasta.

## 2. Instruções dos agentes

| Arquivo | Na revisão? | Conferência | Status |
|---|---|---|---|
| `AGENTS.md` | Sim | 53 linhas; subir, derrubar, gates, contas, regras de camada com o ID de cada gate, onde está o detalhe | PASS |
| `CLAUDE.md` | Sim | Aponta e importa (`@AGENTS.md`); diz para abrir sessão nova depois de mudar | PASS |
| `docs/context/` | Sim | Mapa e contexto por área; comandos e caminhos conferidos pelo `check-docs` (Passo 18/19) e, nesta auditoria, pelos comandos efetivamente executados (`up`, `down`, `status`, `gates`, `gates:exemplos`, caixa-preta) | PASS |

Mudanças em relação às instruções originais: README §8.4 e [context-engineering/06](../context-engineering/06-instruction-change-log.md). A orientação do enunciado sobre sessões novas foi seguida no Passo 14 (sessões `claude -p` limpas) e no Passo 19 (sessões com `HOME` vazio). Esta auditoria não usou sessões antigas nem subagentes como evidência de carregamento.

## 3. Governança com agentes (Passo 14)

O que existe de evidência: 14 execuções em sessões novas do Claude Code, tarefas curtas; 13 conformes de primeira; 1 falha de governança (edição de `blackbox/`, que nenhum gate protege, GAP-030). Limites: um modelo, uma ferramenta, amostra pequena, o mesmo autor construiu e avaliou. **Não** há base para afirmar redução geral de erros dos agentes; a aprovação dos gates mostra conformidade estrutural, não qualidade de comportamento ([agent-evaluation](../agent-evaluation/README.md)).

## 4. Registro de incidentes

| Item | Situação |
|---|---|
| Registro central | [`docs/incidentes.md`](../incidentes.md), versionado, linkado no README §10 |
| Entradas | 16 incidentes reais de agentes (INC-001..016), com categoria, severidade, causa, ações e estado; detalhe em `docs/incidentes/INC-NNN.md` |
| Hashes de prevenção | 15 entradas com hash de commit existente no fork que mexe no harness (14 antes da correção do INC-016 abaixo; o enunciado pede ≥ 3). Só o INC-006 segue sem hash, porque a prevenção ainda não existe |
| Abertos | INC-006 (ACTIONS DEFINED, prevenção ACT-011 pendente) e INC-010 (RESOLVED; falta a verificação automática do modo, ACT-018). Nenhum foi encerrado artificialmente |
| Corrigido neste passo | NC-P20-01: INC-016 apontava "pendente (revisão simulada `81aa9f8`)", hash inexistente no fork; a correção (ACT-030, `harness/regression/functional.mjs`) está em `ee01c50`. Entrada passou a citar `ee01c50` e o estado RESOLVED (revalidado: REG-FUNC 21/22 + 1 XFAIL nesta auditoria). O texto de INC-010 em §4 do registro, que ainda dizia "pendente", foi alinhado com a tabela |
| Não registrado | A intermitência do teste de integração herdado (ver [03 §5](03-operacao-isolamento-e-funcional.md#5-teste-de-integração-intermitente-candidato-a-inc-017)); violações plantadas pela auditoria |

## 5. Decisões arquiteturais

ADR-001 a ADR-019 em [architecture/adr](../architecture/adr/README.md). Principais, com o que **não** veio do enunciado:

| ADR | Decisão | Motivação | Consequência | Determinado pelo enunciado? |
|---|---|---|---|---|
| ADR-002/004 | Identidade pelo caminho da pasta; um Postgres (container e volume) por cópia | Cópias sem dividir nada | Mais memória por cópia | Não (o enunciado aceita outra base no mesmo Postgres) |
| ADR-003 | Portas livres escolhidas e persistidas por cópia | Duas cópias ao mesmo tempo | Endereços variam por cópia; a subida os informa | Parcial |
| ADR-005 | Processos com dono registrado; derrubada só do que a cópia iniciou | "sem afetar outras cópias" | Trava por cópia (INC-014) | Parcial |
| ADR-007 | `npm ci` dentro da subida; para se um lockfile mudar | Dica do enunciado sobre `npm install` | Instalação determinística | Parcial (dica) |
| ADR-009 | Executor próprio `harness/gates/` com catálogo, unidades obrigatórias e fail-closed | Um comando, sem parar na primeira falha, lista `ID arquivo` | Código 0/1/2 definidos | Formato sim; arquitetura não |
| ADR-010 | tsc, ESLint, Vitest, dependency-cruiser, knip | "as ferramentas são escolha sua" | Integridade da configuração verificada a cada execução | Não |
| ADR-011 | Hook via `core.hooksPath`, ativado pela subida, roda G1, G2, G4–G9, B1–B3 | Hook de tipo e lint ativo após a subida | G3 e G10 ficam para o comando integral | Mínimo sim; o resto não |
| ADR-015 | Raiz de composição e erros de domínio na API | Corrigir G4/G6 sem mudar o contrato | Código refatorado, API igual | Não |
| ADR-016 | Regras próprias B1, B2, B3 | ≥ 2 regras próprias | Três regras | Quantidade sim; escolha não |
| ADR-017 | `AGENTS.md` como índice, `CLAUDE.md` com `@AGENTS.md`, `docs/context/` | Requisito 3 do enunciado | Progressive disclosure | Parcial |
| ADR-018/019 | Validação adversarial e unidades obrigatórias; regressão integrada | Gate que só barra o kit não passa | Suítes `test:adversarial`, `test:regression` | Não |

Observação (não impeditiva, NC-P20-03): o índice de ADRs ainda marca todas as decisões como "Proposto", embora implementadas e validadas. Mudar o estado para "Aceito" é decisão do mantenedor e não foi feita aqui.

## 6. Os 20 passos do roteiro

| Passo | Entrega esperada | Entrega existente | Evidência | Status |
|---|---|---|---|---|
| 1 | Requisitos do brief | `docs/requirements/01..07` | commit `7868619` | CONCLUÍDA E VALIDADA |
| 2 | Diagnóstico do repositório | `docs/discovery/01..15` (VIO-001..049) | `781b1a6` | CONCLUÍDA E VALIDADA |
| 3 | Arquitetura e plano | `docs/architecture/`, ADR-001..014, `docs/planning/` | `7868619` | CONCLUÍDA E VALIDADA |
| 4 | Fork e baseline | `docs/baseline/` | `978dda6` | CONCLUÍDA E VALIDADA |
| 5 | Infra reproduzível | `harness/env/` (`up`/`down`/`status`) | `083e407`; AUD-F1, AUD-F9 | CONCLUÍDA E VALIDADA |
| 6 | Isolamento entre cópias | identidade, portas, banco, anexos, worker por cópia | `d4a5205`; [03 §3](03-operacao-isolamento-e-funcional.md#3-isolamento-entre-cópias) | CONCLUÍDA E VALIDADA |
| 7 | Executor de gates | `harness/gates/` | AUD-F5-GATES | CONCLUÍDA E VALIDADA |
| 8 | G1–G10 | configurações e checks | `282a4bf`; kit 19/19, novas 20/20 | CONCLUÍDA E VALIDADA |
| 9 | Correção das violações | 55 linhas corrigidas, sem supressão | `b4a85c6`; AUD-F8 | CONCLUÍDA E VALIDADA |
| 10 | Gaps e regras adicionais | `docs/gap-analysis/`, ADR-016 | `5233492` | CONCLUÍDA E VALIDADA |
| 11 | Gates próprios | B1–B3 + exemplos + hook | `9966cfd`; AUD-F6 | CONCLUÍDA E VALIDADA |
| 12 | Instruções para agentes | `AGENTS.md`, `CLAUDE.md`, `docs/context/` | `7e65e4c`; AUD-F10 | CONCLUÍDA E VALIDADA |
| 13 | Registro de incidentes | `docs/incidentes.md` + processo | `8863be3` | CONCLUÍDA E VALIDADA |
| 14 | Governança com agentes | `docs/agent-evaluation/` | `086a3fe` | CONCLUÍDA (evidência limitada, §3) |
| 15 | Adversarial dos gates | `test:adversarial` | `c9387aa`; 72/72 | CONCLUÍDA E VALIDADA |
| 16 | Adversarial do isolamento | `test:isolation:adversarial` | `c77b700`; [03 §4](03-operacao-isolamento-e-funcional.md#4-regressões-e-suítes-do-harness) | CONCLUÍDA E VALIDADA |
| 17 | Regressão | `test:regression` | `11c9c48`; 10/10 | CONCLUÍDA E VALIDADA |
| 18 | Documentação e README | README, `docs/delivery/` | `dae63f3`; §1 | CONCLUÍDA E VALIDADA (com NC-P20-02 corrigida) |
| 19 | Clone limpo | `docs/homologation/`; hook `100755` | `98bd64f`, `ee01c50` | CONCLUÍDA E VALIDADA |
| 20 | Auditoria e publicação | esta pasta | [05](05-nao-conformidades-seguranca-e-publicacao.md) | Ver decisão em [05 §4](05-nao-conformidades-seguranca-e-publicacao.md#4-revisão-candidata-e-revisão-publicada) |
