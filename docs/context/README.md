# Mapa de contexto para agentes

> Nível 1 da arquitetura de contexto ([ADR-017](../architecture/adr/ADR-017-arquitetura-de-contexto-para-agentes.md)). Você chegou aqui pelo [`AGENTS.md`](../../AGENTS.md), que já traz comandos, regras de camada e proibições. **Abra só o documento da sua tarefa.** Desenho completo e justificativas: [context-engineering/03](../context-engineering/03-context-architecture.md).

## 1. Qual documento abrir

| Se a tarefa envolve… | Abra | E, se precisar de mais detalhe |
|---|---|---|
| Entender onde fica cada responsabilidade, ou mudar algo que cruza camadas | [arquitetura.md](arquitetura.md) | [remediation/06](../remediation/06-architecture-after-remediation.md), [ADR-015](../architecture/adr/ADR-015-camadas-da-api-composicao-e-erros-de-dominio.md) |
| Rota, endpoint, middleware, serviço, repositório, Prisma, migration, seed, worker de triagem, IA | [api.md](api.md) | [discovery/05](../discovery/05-business-flows.md) (fluxos de negócio) |
| Página, componente, chamada à API pelo front, sessão, configuração do front | [web.md](web.md) | [specifications/gates/B3.md](../specifications/gates/B3.md) |
| Copiar um jeito certo de implementar, ou saber o que já deu errado | [padroes.md](padroes.md) | [remediation/03](../remediation/03-root-cause-analysis.md) |
| Subir, derrubar, diagnosticar o ambiente, portas, banco, várias cópias, dependências, lockfiles, Git, kit | [operacao.md](operacao.md) | [isolation/10](../isolation/10-isolation-summary.md), [infrastructure/06](../infrastructure/06-troubleshooting.md) |
| Uma linha `G<n> <arquivo>` ou `B<n> <arquivo>`, um `ERROR`/código 2, ou mudar uma ferramenta de gate | [gates.md](gates.md) | `docs/specifications/gates/<ID>.md` (troque `<ID>` pela regra, ex.: [G4.md](../specifications/gates/G4.md)), [gates/02](../gates/02-gate-execution-contract.md), [gates/07](../gates/07-gate-extension-guide.md) |
| Algo deu errado de um jeito que não devia (gate ou teste falso, dado apagado, instrução errada, erro repetido) | [governanca.md §9](governanca.md#9-incidentes) | [docs/incidentes.md](../incidentes.md), [incidentes/processo.md](../incidentes/processo.md) |
| Decidir se pode fazer algo sozinho, como validar, quando parar, como relatar, subagentes, sessões novas, atualizar estas instruções | [governanca.md](governanca.md) | [architecture/12](../architecture/12-agent-governance-design.md) |
| Mudar uma decisão de arquitetura ou do harness | [architecture/adr/README.md](../architecture/adr/README.md) | [requirements/02](../requirements/02-requirements-catalog.md) |
| Saber o que o desafio exige | [`ENUNCIADO.md`](../../ENUNCIADO.md) (fonte de verdade) | [requirements/02](../requirements/02-requirements-catalog.md), [requirements/03](../requirements/03-mandatory-gates.md) |

Tarefa que mistura áreas (ex.: endpoint novo usado por uma tela): abra os dois contextos (`api.md` e `web.md`), nada mais.

## 2. Níveis

| Nível | O que é | Onde | Quando entra no contexto |
|---|---|---|---|
| 0 | Instruções essenciais | [`AGENTS.md`](../../AGENTS.md) (o [`CLAUDE.md`](../../CLAUDE.md) o importa) | No início de toda sessão |
| 1 | Mapa e contexto arquitetural | este arquivo, [arquitetura.md](arquitetura.md), [governanca.md](governanca.md) | Quando a tarefa pede mais que o nível 0 |
| 2 | Contexto especializado | [api.md](api.md), [web.md](web.md), [operacao.md](operacao.md), [gates.md](gates.md), [padroes.md](padroes.md) | Conforme a área da tarefa |
| 3 | Especificações e referências | `docs/specifications/gates/`, `docs/architecture/` (e `adr/`), `docs/requirements/`, `docs/gates/`, `docs/isolation/`, `docs/infrastructure/` | Para uma regra, uma decisão ou um contrato específico |
| 4 | Histórico | `docs/discovery/`, `docs/baseline/`, `docs/remediation/`, `docs/gap-analysis/`, `docs/planning/`, `docs/context-engineering/` | Só para investigar uma causa ou entender por que algo é assim |

**Histórico não é instrução.** Os documentos do nível 4 (e as seções "Planejamento original" das especificações) descrevem o código e os planos de quando foram escritos: a estrutura antiga (`controllers/`, `api/tests/`, portas 4000/5173/5432), violações já corrigidas e propostas que mudaram. Se um deles contradiz os níveis 0–2, valem os níveis 0–2; se os níveis 0–2 contradizem o código ou a configuração, registre a divergência (ver [governanca.md §8](governanca.md#8-manutenção-destas-instruções)). <!-- check-docs: ignorar -->

## 3. Fontes canônicas

Cada assunto tem um dono. Os outros documentos resumem e apontam para ele.

| Assunto | Fonte canônica | Quem só resume |
|---|---|---|
| Requisitos do desafio | [`ENUNCIADO.md`](../../ENUNCIADO.md) → [requirements/02](../requirements/02-requirements-catalog.md) | `AGENTS.md`, README |
| O que cada gate barra de fato | A configuração executada: [`eslint.config.mjs`](../../eslint.config.mjs), [`.dependency-cruiser.cjs`](../../.dependency-cruiser.cjs), [`api/knip.json`](../../api/knip.json), [`web/knip.json`](../../web/knip.json), [`harness/gates/registry.mjs`](../../harness/gates/registry.mjs) | — |
| Semântica, exemplos e correção de cada gate | `docs/specifications/gates/<ID>.md` | [gates.md](gates.md), `AGENTS.md`, README |
| Fronteiras da arquitetura implementada | [arquitetura.md](arquitetura.md) (conferido com o código no Passo 12) | `AGENTS.md`; [architecture/04](../architecture/04-architectural-boundaries.md) é o plano do Passo 3 |
| Decisões e porquês | [architecture/adr/](../architecture/adr/README.md) | contextos |
| Comandos e seus códigos de saída | `package.json` (scripts) + [operacao.md](operacao.md) | `AGENTS.md`, README |
| Contrato do executor de gates | [gates/02](../gates/02-gate-execution-contract.md), [gates/04](../gates/04-result-and-exit-code-policy.md) | [gates.md](gates.md) |
| Isolamento entre cópias | [isolation/03](../isolation/03-resource-isolation-matrix.md) | [operacao.md](operacao.md) |
| Fluxo do agente, autonomia, conclusão | [governanca.md](governanca.md) | `AGENTS.md` |
| Padrões e antipadrões | [padroes.md](padroes.md) | contextos |
| Riscos, questões em aberto, rastreabilidade | [requirements/07](../requirements/07-risk-register.md), [requirements/06](../requirements/06-open-questions.md), [requirements/05](../requirements/05-traceability-matrix.md) | — |
| Incidentes, causas e ações | [docs/incidentes.md](../incidentes.md) e [incidentes/processo.md](../incidentes/processo.md) | [padroes.md](padroes.md) (antipadrões com a origem) |
| Ocorrências e aprendizados até o Passo 12 (histórico) | [context-engineering/06](../context-engineering/06-instruction-change-log.md); classificação em [incident-management/02](../incident-management/02-inventario-de-ocorrencias.md) | — |

## 4. Como os agentes carregam este material

- **Claude Code** lê o `CLAUDE.md` da raiz ao abrir a sessão; a linha `@AGENTS.md` dele traz o `AGENTS.md` junto. Os documentos de `docs/` **não** são carregados sozinhos: o agente os abre quando o mapa manda.
- **Agentes que leem `AGENTS.md`** (Codex e outros) recebem o mesmo nível 0 direto.
- Não há instruções por pasta (`api/CLAUDE.md`, `web/AGENTS.md`): o contexto por área está aqui, num lugar só. <!-- check-docs: ignorar -->
- Detalhes, limites e o que ainda não foi comprovado: [governanca.md §7](governanca.md#7-sessões-novas-e-subagentes) e [context-engineering/05](../context-engineering/05-documentation-validation.md).
