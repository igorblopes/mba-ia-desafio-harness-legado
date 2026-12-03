# 01 — Condições de entrada, fontes e requisitos oficiais (6.1, 6.2)

> Passo 13 — processo de registro de incidentes · 2026-12-02. Documentos deste passo: 01 (este), [02 inventário](02-inventario-de-ocorrencias.md), [03 análise](03-analise-consolidada.md), [04 validação](04-validacao-do-processo.md), [05 riscos e resumo](05-riscos-pendencias-e-resumo.md). O processo vigente está em [docs/incidentes/processo.md](../incidentes/processo.md); este diretório é o **registro histórico** do passo (nível 4 de contexto).

## 1. Condições de entrada

| Verificação | Resultado |
|---|---|
| Revisão | `main` em `7e65e4c` ("Reestruturacao de documentacao para agentes", Passo 12 commitado pelo Igor); árvore limpa (`git status --short` vazio) |
| Histórico | 13 commits, de `e515681` (base) a `7e65e4c`; Passos 1–12 commitados |
| Instruções dos agentes | `AGENTS.md` (47 linhas), `CLAUDE.md` com `@AGENTS.md`, `docs/context/` |
| Registro prévio de incidentes | Inexistente; ocorrências `OC-P5..OC-P12` espalhadas nos documentos de cada passo |
| Gates | `npm run gates`: APROVADO, 13/13 (G1–G10, B1–B3), 0 violações, código 0, ~7 s (EVD-P13-001) |
| Hook | **`.githooks/pre-commit` em `100644`** no índice; o Git o ignora no Linux (EVD-P13-010) → [INC-010](../incidentes/INC-010.md) |
| Riscos e gaps residuais | `requirements/07` (até R-88), `gap-analysis/05` (até GAP-027) |
| Ambiente de execução | Clone de trabalho do fork em Linux (Node 22.23.5, npm 10.9.9); entrega copiada para a pasta do Igor sem commit |

## 2. Fontes disponíveis

| Fonte | Uso |
|---|---|
| `ENUNCIADO.md` (fonte de verdade) | §Objetivo, §4 Registro de incidentes, checklist "Documentação e registro", Fluxo 10, §Entregável, Dicas |
| `docs/requirements/02, 04, 05, 06, 07` | RG-06..RG-08, RE-07, CA-DOC-04/05, CA-V10.4, R-11, R-36, DP-08, Q-24, Q-25, Q-P12-02 |
| `docs/architecture/13` e ADR-014 | Desenho do Passo 3 (registro único `docs/incidentes.md`, `INC-NNN`, hash da prevenção) |
| `docs/infrastructure/08`, `isolation/10`, `gates/08`, `gates/mandatory/10`, `remediation/11`, `gates/custom/04`, `context-engineering/06` | Ocorrências `OC-P5..OC-P12` registradas na época |
| `docs/gap-analysis/05, 06, 16` | GAPs e cadeias causa → regra |
| `docs/context/` | Fontes canônicas para os aprendizados |
| Histórico Git (`git log`, `git show --stat`, `git grep <rev>`) | Datas, conteúdo das correções, hashes |
| Pacotes de evidências dos passos (fora do repositório) | IDs `EVD-P*` citados |

Indisponíveis: registros das sessões dos agentes; horas das ocorrências; ocorrências do Passo 10 (não houve registro) e dos Passos 1–4 (sem convenção).

## 3. Requisitos oficiais (6.2)

| Requisito oficial (brief) | Implicação no processo | Artefato responsável | Evidência |
|---|---|---|---|
| "Um arquivo (ex.: `docs/incidentes.md`) registra pelo menos três erros reais, de qualquer agente que você usou" (§4) | Um arquivo de entrada com as entradas; só erros reais | [docs/incidentes.md](../incidentes.md) (10 entradas, 9 com hash) | §3–§4 do registro |
| "Cada entrada diz o que aconteceu, qual mudança no harness (gate, hook, script ou documento) impede a repetição e o hash do commit dessa mudança" (§4) | Três elementos obrigatórios por entrada | [docs/incidentes.md §4](../incidentes.md#4-entradas-o-que-aconteceu--o-que-impede-a-repetição--commit) | Validação em [04 §1](04-validacao-do-processo.md#1-validação-estrutural) |
| "cada uma com o hash de um commit que existe no histórico e mexe no harness (scripts, configuração de gates, hooks ou documentação para agentes)" (checklist) | Hash real, na `main`, com arquivos de harness | Coluna "Prevenção (commit)" | `git show --stat` de `d4a5205`, `282a4bf`, `9966cfd`, `7e65e4c` (EVD-P13-020) |
| "Para cada incidente do registro, `git show --stat <hash>` mostra um commit que mexe no harness" (Fluxo 10) | Incidente sem prevenção commitada não pode ser lido como "entrada completa" | Coluna marca "pendente" para INC-006 e INC-010 | 8 incidentes com hash válido (≥ 3) |
| "um registro de incidentes que mostra o harness aprendendo com os erros do agente" (§Objetivo) | Ligação erro → mudança → validação | Processo §14; backlog de ações | [acoes.md](../incidentes/acoes.md) |
| "a cada erro do agente, uma mudança no harness para que ele não se repita"; "revisar o `AGENTS.md` com o aprendizado da sessão" (§4, conceitos) | Retroalimentação do contexto | `AGENTS.md` §Incidentes; [governanca.md §9](../context/governanca.md#9-incidentes) | Diff do `AGENTS.md` |
| README com "O link para o registro de incidentes" (§Entregável) | Link navegável | README §Registro de incidentes | Leitura |
| Dica: sessão aberta e subagentes continuam com instruções antigas | Prevenção por instrução exige sessão nova | Processo §14 (Sessões) | — |

**Não exigido pelo brief** (decisões deste passo, ver ADR-014 §Implementação): taxonomia, severidade, ciclo de vida, `ACT-*`, documentos individuais por incidente, indicadores. O brief não fixa formato, nem nome do arquivo (é exemplo), nem quantidade máxima. Não se exige que o incidente esteja encerrado.

## 4. Decisão sobre o local (Q-P12-02)

`docs/incidentes.md` como registro (o exemplo do brief, recomendação de Q-P12-02 e de ADR-014), com o detalhe em `docs/incidentes/`. As três exigências do brief ficam no próprio `docs/incidentes.md` (§4), então "um arquivo" continua verdadeiro mesmo para quem não abrir os detalhes. Pendente de aprovação do Igor (Q-P13-01).
