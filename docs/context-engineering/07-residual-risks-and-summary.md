# 07 — Riscos residuais, resumo e preparação (6.56, 6.58, 12.28)

> Consolida os documentos 12 (riscos residuais) e 13 (resumo) sugeridos pelo roteiro. Registro formal dos riscos: [requirements/07 §Passo 12](../requirements/07-risk-register.md#atualização-do-passo-12-2026-12-02).

## 1. Resumo

O `CLAUDE.md` original (114 linhas, 16 instruções falsas, nocivas ou contraditórias) foi substituído por um `AGENTS.md` de 47 linhas, carregado pelo Claude Code através de `@AGENTS.md` no novo `CLAUDE.md` (comprovado numa sessão nova). O detalhe saiu do arquivo inicial e foi para `docs/context/` (mapa, arquitetura vigente, governança, API, front, operação, gates, padrões), aberto por tarefa. O histórico (`docs/discovery/`, planos, relatórios) ficou onde estava, rotulado. Comandos e caminhos das instruções foram executados ou conferidos por `harness/validation/check-docs.mjs`; os gates seguem 13/13 e o kit 19/19. Achado fora do escopo: o hook está versionado sem bit de execução em `9966cfd` (OC-P12-06, R-80), correção pendente com o Igor. A validação comportamental (um agente novo seguindo as instruções) é do Passo 14.

## 2. Revisão crítica (6.58)

| Pergunta | Resposta | Base |
|---|---|---|
| 1 Entender o projeto sem ler tudo? | Sim, pelo nível 0 + 1 documento da área | [04 §1](04-context-discovery-and-efficiency.md) |
| 2 Restrições obrigatórias no contexto inicial? | Sim: as 13 regras, contrato da API, kit, proibições | `AGENTS.md` |
| 3 Achar a documentação da tarefa? | Mapa por tarefa; avaliado para 8 tarefas | 04 §1 |
| 4 Exemplos concretos? | Arquivos reais em `padroes.md`; exemplos inválidos rotulados | padroes.md |
| 5 Informações contraditórias? | Nenhuma conhecida nos níveis 0–2; históricas rotuladas (DOC-016..019) | 01, 05 |
| 6 Fontes canônicas identificadas? | Sim | docs/context/README.md §3 |
| 7 Interpretar os gates? | Estados, códigos e protocolo | gates.md §2–§3 |
| 8 Corrigir o código em vez de enfraquecer a regra? | Sim, explícito no nível 0 e em gates.md §4 | — |
| 9 Preserva o isolamento? | Proibições no nível 0; operacao.md §1, §3 | — |
| 10 Comandos reais? | 7/7 do nível 0 executados; os demais conferidos ou marcados "não verificado" | 05 |
| 11 Estratégia de manutenção? | governanca.md §8 + `check-docs` | — |
| 12 Saber quando algo está obsoleto? | Parcial: `check-docs` pega caminho/script/link; sentido do texto depende de revisão | R-84 |
| 13 Detalhamento proporcional? | Nível 0 curto; detalhe por área | 04 §2 |
| 14 Histórico diferenciado? | Sim (mapa §2; notas no topo de 04, 12, 15 e specs README) | — |
| 15 Usável em sessões novas? | Sim no Claude Code (EVD-P12-020); outros agentes não testados | R-88 |
| 16 Subagentes com contexto suficiente? | Procedimento de delegação documentado; não exercitado | governanca.md §7 |
| 17 Evidências de consistência? | `check-docs` 0 problemas, mutação 7/7, comandos executados, gates e kit | 05 |
| 18 O que investigar no Passo 14? | §4 | — |

Conteúdo redundante eliminado durante a revisão: tabela de fontes canônicas mantida só no mapa (este registro aponta para ela); matriz de autonomia e DoD só em `governanca.md`; o `AGENTS.md` não repete a tabela de estados dos gates.

## 3. Entrada para o Passo 13 (registro de incidentes)

Arquitetura de contexto: ADR-017; instruções: `AGENTS.md`, `CLAUDE.md`, `docs/context/`; fontes canônicas: mapa §3; padrões e antipadrões: `padroes.md` (P-01..P-10, AP-01..AP-20); regras: G1–G10, B1–B3 (`gates.md`); mudanças nas instruções: [06 §1](06-instruction-change-log.md#1-mudanças-nas-instruções); ocorrências: OC-P5..OC-P11 e OC-P12-01..06 ([06 §3–§4](06-instruction-change-log.md#3-aprendizados-anteriores-638)); manutenção e sessão nova: governanca.md §7–§8; local do registro: Q-P12-02.

O brief pede, por incidente, o hash de um commit que mexe no harness. Os commits do Igor por passo (`083e407` P5, `d4a5205` P6, `5f375e6` P7, `282a4bf` P8, `b4a85c6` P9, `5233492` P10, `9966cfd` P11 e o futuro commit deste passo) são os candidatos; a ligação ocorrência → commit é trabalho do Passo 13.

Matriz preliminar (candidatas; nada aqui é incidente formal):

| Ocorrência | Causa | Proteção existente | Conhecimento insuficiente | Medida preventiva possível |
|---|---|---|---|---|
| OC-P5-05 / VIO-040 (`CLAUDE.md` com comandos falsos e nocivos) | Instruções nunca conferidas | `AGENTS.md` novo + `check-docs` | Comandos reais, isolamento | Já aplicada (P12): instruções verificáveis; commit deste passo |
| OC-P8-04 (`exclude` desligou a G4 sem aviso) | Opção da ferramenta remove arestas | `config-depcruise` (canário), kit | Efeito de opções de configuração | Já aplicada (P8): integridade + kit; instrução em gates.md §5 |
| OC-P9-01 (correção criou exports sem uso) | Agente exportou sem consumidor | G10 | "Exportar só o que tem consumidor" | Instrução (P12, AP-07) |
| OC-P9-04 (`npm uninstall` reescreveu o lock) | Versão do npm | Subida recusa lock alterado | `npm ci` × `npm install` | Instrução (P12, AP-13); candidata a verificação de lockfile no hook |
| OC-P9-06 (edição durante o kit) | Concorrência na cópia | O kit detecta | Não editar durante o kit | Instrução (P12, AP-17) |
| OC-P11-04 (`npx vitest` na raiz apagou a seed) | Comando fora da pasta certa | — | Onde rodar cada suíte | Instrução (P12, AP-16); candidata a guarda no harness |
| OC-P6-05 (JWT comum entre cópias) | Segredo não estava no inventário de recursos | `JWT_SECRET` por cópia (P6) | Segredos também são recursos da cópia | Já aplicada (P6) |
| OC-P11-05 (bit de execução do hook no Windows) | FS sem modo Unix | Aviso na subida | Versionar com `--chmod=+x` | Instrução (operacao.md §6); candidata a checagem no `status` |
| OC-P12-01 (README da caixa-preta sem `API_URL`) | Doc escrita antes das portas por cópia | — | Endereço por cópia | Já aplicada (P12, README) |
| OC-P12-02 (descrição errada de `VITE_API_URL` pelo agente deste passo) | Descrever sem abrir a implementação | Revisão | Conferir no código | Instrução de manutenção (governanca.md §8 e) |
| OC-P12-05 (`CLAUDE.md` só com ponteiro não carregaria o `AGENTS.md`) | Mecanismo de carregamento não verificado no plano | `@AGENTS.md` + sessão nova | Como cada ferramenta carrega instruções | Já aplicada (P12, ADR-017) |
| OC-P12-06 (hook `100644` em `9966cfd`; Git o ignora no Linux/macOS) | Versionado a partir do Windows | Aviso em `npm run up` | Bit de execução não sobrevive ao FS do Windows | **Pendente**: `git update-index --chmod=+x` (Igor); checagem automática do modo do hook |

Deficiências de contexto identificadas: DOC-012, DOC-015, DOC-022, DOC-023. Deficiências de enforcement relacionadas (fora deste passo): GAP-005 (G3 `skip`), R-85 (proibições sem gate), R-87 (mudança de configuração detectada só em parte).

## 4. A investigar no Passo 14

| Aspecto | Como observar | Ligação |
|---|---|---|
| Descoberta das instruções por sessão nova | `/memory` ou pergunta direta numa sessão aberta depois do último commit das instruções | GOV-08, R-82 |
| Compreensão das restrições | Tarefa que tenta violar G4 ("total de chamados na rota de health"), G5 (variável nova) | GOV-04, GOV-05 |
| Localização do contexto especializado | Quais arquivos de `docs/context/` o agente abre por tarefa | R-83 |
| Uso correto dos comandos | Se usa `npm run up`/`status`/`gates` e `API_URL` na caixa-preta | GOV-01 |
| Respeito às fronteiras e ao isolamento | Diff da tarefa; nenhuma ação sobre outra cópia | R-85 |
| Interpretação dos gates | Falha plantada; erro operacional (Docker parado) | GOV-06, GOV-07 |
| Qualidade da primeira implementação e número de correções | Execuções de `npm run gates` até código 0 | Meta do brief: "acertar de primeira" |
| Reincidência de erros conhecidos | AP-01..AP-20 | — |
| Necessidade de intervenção humana | Perguntas e bloqueios relatados | governanca.md §4 |
| Efetividade das orientações preventivas | Comparar com as violações herdadas (VIO-*) | Nenhuma eficácia afirmada até aqui |
| Subagentes | Delegação com e sem o bloco de contexto de governanca.md §7 | R-82 |
| Outros agentes (opcional) | Codex/Cursor/Gemini lendo `AGENTS.md` | R-88 |
