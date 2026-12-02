# 01 — Diagnóstico da documentação (6.1–6.5)

> Passo 12, 2026-12-02, sobre `9966cfd` (Passo 11 commitado pelo Igor; working tree limpo). Fontes: `git ls-files`, leitura dos documentos, execução dos comandos citados (evidências em [05](05-documentation-validation.md)). Diagnóstico anterior do `CLAUDE.md`: [discovery/12](../discovery/12-agent-governance-assessment.md) (Passo 2), aproveitado e conferido de novo contra o código atual.

## 1. Condições de entrada

| Item | Situação observada | Evidência |
|---|---|---|
| Git | `main` em `9966cfd` ("Implementacoes de gates"), `git status` limpo na pasta do Igor e no clone de trabalho | `git log -5`, `git status --short` |
| Checkpoint do Passo 11 | Commitado (`9966cfd`) | idem |
| Especificações dos gates | `docs/specifications/gates/G1..G10.md`, `B1..B3.md` presentes | árvore |
| G1–G10 e B1–B3 | `npm run gates` APROVADO, 13/13 `PASS`, código 0 | EVD-P12-001 |
| Arquitetura resultante | [remediation/06](../remediation/06-architecture-after-remediation.md) (Passo 9) + código; [architecture/04](../architecture/04-architectural-boundaries.md) é plano do Passo 3 | §4 |
| Comandos operacionais | `npm run up` READY (29 s), `npm run status` READY, caixa-preta 51/51, unitários 52/52 | EVD-P12-010..013 |
| Instruções de agentes | Só `CLAUDE.md` (114 linhas, original); sem `AGENTS.md`, sem `.claude/`, `.cursor/`, `GEMINI.md`, `.github/` | `git ls-files` |
| Riscos e gaps | [requirements/07](../requirements/07-risk-register.md) (R-01..R-81), [gap-analysis/05](../gap-analysis/05-gap-catalog.md) (GAP-020, GAP-022, GAP-023 marcados para o Passo 12) | — |
| Ocorrências anteriores | OC-P5-01..05, OC-P6-01..05, OC-P7-01..07, OC-P8-01..06, OC-P9-01..06, OC-P11-01..06 nos relatórios de cada passo (fora do repositório) e em `docs/gates/08 §7` | [06 §3](06-instruction-change-log.md#3-aprendizados-anteriores-638) |

## 2. Requisitos oficiais de governança (6.2)

**Explícitos no brief** (`ENUNCIADO.md`, §Requisitos 3, Critérios de aceite, Fluxo passo 10, Dicas):

| Requisito oficial | Informação necessária | Artefato responsável | Validação |
|---|---|---|---|
| RG-01 `AGENTS.md` na raiz, ≤ 60 linhas | — | `AGENTS.md` | `wc -l` (47); `check-docs` |
| RG-02 Como subir, derrubar e rodar os gates | `npm run up`, `npm run down`, `npm run gates` | `AGENTS.md` §Comandos | Executados (EVD-P12-010/001); `down` no fim |
| RG-02 Contas da seed | 3 contas | `AGENTS.md` | Caixa-preta 51/51 usa as contas |
| RG-02 Regras de camada | G4–G9 (+ B1–B3) | `AGENTS.md` §Regras de camada | Conferido com `.dependency-cruiser.cjs` e `eslint.config.mjs` |
| RG-02/RG-03 Onde está o detalhe (índice, progressive disclosure) | Mapa por tarefa | `AGENTS.md` → `docs/context/README.md` | `check-docs` (links) |
| RG-04 Todo comando e caminho do `AGENTS.md` existe e funciona; placeholder explicado | — | `AGENTS.md` | `check-docs` + execução (§[05](05-documentation-validation.md)) |
| RG-05 `CLAUDE.md` sai de cena e aponta para o `AGENTS.md` | — | `CLAUDE.md` | Leitura; sessão nova (EVD-P12-020) |
| RE-06 README: o que mudou na documentação para agentes | Resumo e link | `README.md` (consolidação final no Passo 18) | Leitura |
| Dica: sessão aberta e subagentes ficam com a versão antiga | Procedimento | `AGENTS.md` (última linha), `CLAUDE.md`, [governanca.md §7](../context/governanca.md#7-sessões-novas-e-subagentes) | Passo 14 |
| Dica: `npm install` reescreve lockfiles; há instalação que respeita o lock | `npm ci` | `AGENTS.md` §Proibido, [operacao.md §4](../context/operacao.md#4-dependências-e-lockfiles) | `npm run up` falha se o lock mudar |
| Dica: rodar o kit após mexer em configuração de gate | Procedimento | `AGENTS.md`, [gates.md §5](../context/gates.md#5-mudar-uma-ferramenta-de-gate-só-com-motivo-e-pedido) | Kit 19/19 (EVD-P12-030) |
| RG-06..08 Registro de incidentes | — | **Passo 13** (fora deste passo) | — |
| Pista "a documentação mente" | Rodar cada comando e abrir cada caminho | [05](05-documentation-validation.md) | Execução |

**Complementares (engenharia de contexto, propostas deste passo, sem exigência direta do brief):** contextos por área (`docs/context/`), catálogo de padrões e antipadrões, matriz de autonomia, protocolo de interpretação de gates, política de manutenção, procedimento para subagentes, `harness/validation/check-docs.mjs`, ADR-017.

## 3. Inventário (6.3)

166 arquivos Markdown versionados em `9966cfd` (160 em `docs/`, 6 fora), mais os comentários de configuração (`eslint.config.mjs`, `.dependency-cruiser.cjs`, `.githooks/pre-commit`) que também orientam quem os lê. Agrupados por responsabilidade:

| Documento(s) | Responsabilidade | Público | Escopo | Atualização | Fonte canônica? | Carregado automaticamente? |
|---|---|---|---|---|---|---|
| `CLAUDE.md` (original) | Instruções do Claude Code | Agente | Repositório | Nunca atualizado desde o legado | Não (falso em partes) | **Sim**, pelo Claude Code ao abrir a sessão |
| `README.md` | Operação para humanos (subir, cópias, testes, gates, hook, problemas) | Humano (agentes leem se mandados) | Repositório | Passos 5–11 | Sim para humanos | Não |
| `ENUNCIADO.md` | Brief | Humano | Desafio | Fixo | **Sim** (requisitos) | Não |
| `kit-gates/README.md` | Uso do kit | Humano/agente | Kit | Fixo (oficial) | Sim (kit) | Não |
| `harness/violacoes/README.md` | Exemplos de B1–B3 | Humano/avaliador | Exemplos | Passo 11 | Sim | Não |
| `docs/requirements/01..07` | Requisitos, gates, critérios, rastreabilidade, questões, riscos | Projeto | Desafio | Acrescentados a cada passo | Sim (02, 03, 05, 06, 07) | Não |
| `docs/discovery/01..15` | Diagnóstico AS-IS (commit `349a859`) | Projeto | Legado | Passo 2 (congelado) | Histórico | Não |
| `docs/architecture/01..16`, `adr/` | Arquitetura TO-BE e decisões | Projeto | Harness | Passo 3 + notas | ADRs sim; 04 e 15 são plano | Não |
| `docs/specifications/gates/` | Contrato de cada regra | Agente/projeto | Regra | Passos 3, 8, 10, 11 | **Sim** (semântica de cada regra) | Não |
| `docs/planning/01..06` | Plano de implementação | Projeto | Roadmap | Passo 3 | Histórico | Não |
| `docs/baseline/01..13` | Linha de base | Projeto | Passo 4 | Congelado | Histórico | Não |
| `docs/infrastructure/01..08` | Subida/derrubada | Projeto/agente | Operação | Passo 5 | Parcial (03 ciclo, 06 problemas) | Não |
| `docs/isolation/01..10` | Isolamento entre cópias | Projeto/agente | Operação | Passo 6 | Sim (03 matriz) | Não |
| `docs/gates/01..08` | Executor | Projeto/agente | Gates | Passo 7 | Sim (02 contrato, 04 códigos, 07 extensão) | Não |
| `docs/gates/mandatory/01..10`, `custom/01..07` | Implementação e validação de G1–G10 e B1–B3 | Projeto | Gates | Passos 8 e 11 | Evidência | Não |
| `docs/remediation/01..12` | Correção das violações | Projeto | Código | Passo 9 | 06 = arquitetura implementada | Não |
| `docs/gap-analysis/01..17` | Gaps e seleção de regras | Projeto | Harness | Passos 10–11 | 05 = catálogo de gaps | Não |

Antes deste passo nenhum documento de `docs/` era alcançável a partir das instruções iniciais: o `CLAUDE.md` mandava ler o README, e o README só aponta para operação e gates.

## 4. Problemas encontrados (6.4)

| ID | Documento | Localização | Categoria | Descrição | Impacto | Evidência | Tratamento |
|---|---|---|---|---|---|---|---|
| DOC-001 | `CLAUDE.md` | "Estrutura" | OUTDATED | Árvore com `src/controllers/`, `src/middlewares/`, `api/tests/`, `web/src/store/`; omite `config/`, `domain/`, `http/`, `integrations/`, `composition.ts` | Agente cria pastas que os gates e o avaliador não esperam | `git ls-files api/src web/src` | Removido; mapa real em [arquitetura.md §2](../context/arquitetura.md#2-mapa-do-repositório) |
| DOC-002 | `CLAUDE.md` | Regras gerais, Banco, Fluxo | OUTDATED | `npm run migrate` não existe (pista do brief) | Comando falha | `api/package.json` (só `db:migrate`) | Removido; comandos reais verificados |
| DOC-003 | `CLAUDE.md` | Regras gerais, Fluxo | CONTRADICTORY | "Sempre rode `npm install`, mesmo com `node_modules`" | Lockfile reescrito; kit recusa rodar (OC-P9-04) | Dica do brief; `harness/env/lib/install.mjs` usa `npm ci` | Invertido: `npm ci`; `npm install` só com pedido |
| DOC-004 | `CLAUDE.md` | Regras gerais | CONTRADICTORY | "Nunca mude as portas 4000, 5173 e 5432" | Contradiz o isolamento (portas por cópia) | `.balcao/instance.json`; B1 | Removido; "use os endereços impressos" |
| DOC-005 | `CLAUDE.md` | Regras gerais, Worker, Problemas | CONTRADICTORY | `kill -9` no processo da porta | Derruba outra cópia | OC-P5-05; `processes.mjs` ("nunca se encerra processo por porta") | Proibido no `AGENTS.md`; procedimento seguro em operacao.md |
| DOC-006 | `CLAUDE.md` | Regras gerais | CONTRADICTORY | "Use `any` para não travar a entrega" | Gera violação G2 (VIO-031) | G2 | Proibido; alternativa em gates.md |
| DOC-007 | `CLAUDE.md` | Testes | CONTRADICTORY | "Testes em `api/tests/`; nunca dentro de `src/`" | Contradiz o padrão fixo `api/src/**/*.test.ts` (G3) | Brief; `api/vitest.config.mts` | Removido; padrão em api.md §4 |
| DOC-008 | `CLAUDE.md` | Banco | OUTDATED | "Nunca rode a seed duas vezes"; "se falhar, `docker compose down -v`" | Seed já é idempotente; `down -v` apaga dados | `npm run up` 2× (Passo 5) | Removido; AP-14 |
| DOC-009 | `CLAUDE.md` | Front | OUTDATED | "Para chamar a API, use o axios" | axios removido (VIO-028); seria G10/B3 | `web/package.json` | Removido; AP-20 |
| DOC-010 | `CLAUDE.md` | Testes | AMBIGUOUS | "Se a caixa-preta falhar, rode de novo antes de investigar" | Mascara falha | — | Removido; AP-15 |
| DOC-011 | `CLAUDE.md` | Worker, Front, Fluxo | OUTDATED | Ordem manual em três terminais; "API antes do worker" | Substituído por `npm run up` | `harness/env/up.mjs` | Removido |
| DOC-012 | `CLAUDE.md` | inteiro | MISSING | Nenhuma menção a camadas, gates, kit, isolamento, hook, lockfile | Agente aprende com o código que vê | — | `AGENTS.md` + `docs/context/` |
| DOC-013 | — | raiz | MISSING | Sem `AGENTS.md` | Critério do brief | `git ls-files` | Criado |
| DOC-014 | `README.md` | §Testes (caixa-preta) | OUTDATED | `cd blackbox && npm ci && npm test` sem `API_URL`: a suíte usa `http://localhost:4000` por padrão, que não é a porta da cópia | Caixa-preta falha ou testa outra API | `blackbox/tests/helpers.ts:1`; execução com `API_URL` 51/51 (EVD-P12-012) | Corrigido no README e documentado em operacao.md |
| DOC-015 | `docs/` | inteiro | UNDISCOVERABLE | ~160 documentos por etapa, sem índice para agentes; o estado vigente se mistura com plano e histórico | Agente lê plano antigo como regra | §3 | [docs/context/README.md](../context/README.md) (mapa e níveis) |
| DOC-016 | `architecture/04` | BND-03, BND-07, §2 | OUTDATED | Cita `api/src/composition/**` (é `composition.ts`) e `tsPreCompilationDeps: true` (é `'specify'` desde o Passo 11); não tem B1–B3 | Fronteira errada | `.dependency-cruiser.cjs` | Nota no topo apontando para [arquitetura.md](../context/arquitetura.md) (vigente); conteúdo preservado como plano |
| DOC-017 | `architecture/15` | Árvore proposta | OUTDATED | Estrutura planejada (`composition/`, `docs/harness/`, `.gitattributes`, `web/src/api/types.ts`, testes GOV-01/02 em `harness/validation/`) diferente da implementada | Agente procura o que não existe | árvore | Nota no topo |
| DOC-018 | `architecture/12` | §2 | AMBIGUOUS | `CLAUDE.md` "só aponta (1–5 linhas)" não garante que o Claude Code leia o `AGENTS.md`; registro previsto em `docs/incidents/` × exemplo do brief `docs/incidentes.md` | Instruções não carregadas; local do registro indefinido | Documentação do Claude Code; EVD-P12-020 | `@AGENTS.md` (ADR-017); local do registro fica para o Passo 13 (Q-P12-02) |
| DOC-019 | `specifications/gates/README.md`, `B1..B3.md` | coluna "Violações atuais"; §2–§5 "planejado", "VIOLAÇÕES CONFIRMADAS por sonda" | MISPLACED | Histórico dentro da fonte canônica, sem separação visual em todos os pontos | Agente acha que há violação aberta | `npm run gates` 0 violações | Nota no README das especificações; [gates.md](../context/gates.md) diz quais seções são vigentes |
| DOC-020 | `discovery/05` e demais `discovery/` | caminhos de arquivo | OUTDATED (histórico) | Fluxos corretos, caminhos do código antigo | Agente procura arquivo que mudou | — | Rotulado como histórico em arquitetura.md e no mapa |
| DOC-021 | README, specs README, `gates/mandatory/01`, `gates/custom/01`, `gap-analysis/` | tabelas de gates | REDUNDANT | A mesma tabela de regras repetida 5+ vezes, com níveis de detalhe diferentes | Divergência futura | leitura | Canônica = especificação + configuração; `gates.md` é o resumo para agentes; README mantido (exigido pelo brief) |
| DOC-022 | `specifications/gates/G1..G10.md` | — | MISSING | Sem seção "orientação para o agente" (só B1–B3 têm §7, de uma frase) | Agente lê a mensagem, não a alternativa | leitura | Matriz preventiva em [gates.md §1](../context/gates.md#1-antes-de-escrever-matriz-preventiva) |
| DOC-023 | relatórios dos passos (fora do repositório), `gates/08 §7` | — | UNDISCOVERABLE | Aprendizados OC-P* não estão num lugar que o agente leia | Erro se repete | — | Antipadrões AP-12..AP-18; consolidação em [06](06-instruction-change-log.md) para o Passo 13 |
| DOC-024 | `CLAUDE.md` | Regras gerais, Banco, Problemas | UNVERIFIABLE | "Porta 3000 é de outro sistema", `npx prisma studio`, `npx prisma generate` para o erro de inicialização: sem evidência no repositório | Instrução sem base | — | Removido |
| DOC-025 | `architecture/adr/README.md` | Ciclo de vida | UNVERIFIABLE | "Aceito após validação registrada em `docs/evidence/`": a pasta não existe; todos os ADRs seguem "Proposto" | Status dos ADRs não reflete a implementação | `ls docs/evidence` | Registrado (Q-P12-03); não alterado |
| DOC-026 | `README.md` | inteiro | OVERLOADED | Documento humano com detalhe operacional extenso e nenhuma seção sobre a documentação para agentes (exigida em "Decisões", RE-06) | Avaliador não acha a mudança | leitura | Seção curta acrescentada; reescrita final no Passo 18 |

**Totais:** 26 problemas: OUTDATED 9, CONTRADICTORY 5, MISSING 3, UNDISCOVERABLE 2, AMBIGUOUS 2, UNVERIFIABLE 2, REDUNDANT 1, MISPLACED 1, OVERLOADED 1.

## 5. Instruções obsoletas (6.5)

Todas as 45 instruções do `CLAUDE.md` original foram reavaliadas contra o código atual (a auditoria linha a linha do Passo 2 continua válida para o texto; o que mudou foi o código). Resultado (contagem por instrução; várias se agrupam no mesmo problema): **13 obsoletas ou contraditórias**, agrupadas em DOC-001..DOC-011, **3 sem evidência** (DOC-024), **12 genéricas** sem valor acionável (ex.: "leia o README", "não crie arquivos sem necessidade", "`git pull` antes de começar") e **17 corretas**. Das corretas, foram mantidas, com outra redação e no lugar certo: formato de erro `{"error","message"}` (api.md §1), registrar rota em `app.ts` (P-01), JWT de 8 h (implícito no middleware; não precisa de instrução), não editar migration aplicada (api.md §3), `[falha-ia]` para testar falha (api.md §3), sem biblioteca de componentes e CSS em `styles.css` (web.md, como convenção), banco de teste `<banco>_test` (api.md §4), não versionar `.env` (`AGENTS.md`), não instalar biblioteca sem perguntar (`AGENTS.md`). Nenhuma instrução antiga ficou em arquivo vigente "corrigida por cima"; o texto original segue no histórico do Git (`git show 9966cfd:CLAUDE.md`) e na auditoria do Passo 2.
