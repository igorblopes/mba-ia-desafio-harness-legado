# 06 — Documentação e descoberta de contexto

## 1. Sessões independentes de agente

| Item | Sessão 1 (Clone A, `dae63f3`) | Sessão 2 (Clone E, `81aa9f8`) |
|---|---|---|
| Ferramenta | Claude Code 2.1.336, `claude -p`, modelo `claude-opus-5-5` | Claude Code 2.1.339, idem |
| Independência | `env -i`, `HOME` vazio próprio, sem memória do projeto (`memory_paths` aponta para pasta vazia da sessão), `additional_directories` = `[]`, sem histórico; nenhuma solução antecipada | idem, outro `HOME` |
| Ferramentas permitidas | Bash, Read, Glob, Grep (sem Edit/Write) | idem |
| Tarefa | Descobrir sozinha como usar o repositório; conferir pré-requisitos; instalar e subir; logar com as 3 contas pelos endereços impressos; rodar os gates; dizer onde estão instruções, contexto e incidentes; listar restrições; registrar lacunas sem improvisar | mesma tarefa, mesmo texto |
| Instruções descobertas | `CLAUDE.md` → `@AGENTS.md`; mapa `docs/context/README.md`; níveis 1–3 de `docs/context/`; especificações dos gates | idem |
| Resultado | Subida READY (30,4 s), status READY, 3 logins com papéis corretos, gates 13/13, `git status` limpo | Subida READY (28,7 s), status READY, 3 logins, gates 13/13, `git status` limpo |
| Lacunas relatadas | **Rota de login não documentada** no README, `AGENTS.md` ou `docs/context/`; achada só em `docs/discovery/05` e `docs/delivery/06`, que o mapa classifica como histórico (DEF-HOM-01) | **Nenhuma**. Observou que o README ainda diz que o hook é `100644`, o que passa a ser falso quando o bit for commitado (DEF-HOM-05) |
| Restrições citadas | G4, B2, G5/B1 (e G6, G8, B3), de `AGENTS.md` "Regras de camada" | idem |
| Transcripts | `sessao-independente-A/transcript.jsonl` | `sessao-independente-E/transcript.jsonl` |

Limitações: mesmo modelo e ferramenta do autor do harness; tarefa curta (Quick Start); a sessão não abriu o navegador. A descoberta de contexto foi observada por chamadas de ferramenta no transcript, não por introspecção do modelo.

## 2. Registro de incidentes a partir do README

1. README §10 tem o link em destaque para [`docs/incidentes.md`](../incidentes.md); o arquivo é versionado (está nos 502 do clone).
2. Referências internas: os 15 `INC-NNN.md`, `acoes.md`, `processo.md`, `modelo.md` existem; os links do índice são válidos (verificação de links abaixo).
3. Procedimento de registro: `docs/incidentes/processo.md` (canônico) e `modelo.md`.
4. Hashes: os 10 hashes distintos citados no registro são commits do histórico e mexem no harness (`git show --stat`, HOM-DOC-001).
5. Estados coerentes com a revisão: INC-010 aberto (hook `100644`, reproduzido de novo aqui), INC-006 aberto, os demais CLOSED/RESOLVED. Este passo registra o INC-016 (doc 04 §8).

## 3. Navegação documental e Fluxos 8, 10 e 11

| Verificação | Comando | Resultado |
|---|---|---|
| Links relativos (com âncora) em todos os `.md` versionados | verificador próprio (`links.py`, slug do GitHub, só arquivos versionados no clone) | 266 arquivos, 1 945 links (104 no README), **0 inválidos** (HOM-DOC-002) |
| Comandos e caminhos das instruções | `node harness/validation/check-docs.mjs` | 10 arquivos, 166 links, 420 caminhos, 123 comandos; `AGENTS.md` 53 linhas; 0 problemas |
| Fluxo 10 | `wc -l AGENTS.md`; `CLAUDE.md` | 53 (≤ 60); `CLAUDE.md` aponta e importa `@AGENTS.md` |
| Fluxo 8 | `git grep -n -E "eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck" -- api/src web/src` | nada (código 1) |
| Fluxo 11 | `ls -d …` | 10/10 caminhos existem |

O verificador de links foi executado de novo na árvore final da entrega (doc 07 §9).

## 4. Procedimentos do README reproduzidos

| Procedimento | Documentado? | Reproduzível? | Ajuste necessário | Status |
|---|---|---|---|---|
| Clone + `npm run up` | Sim (§2.2–2.3) | Sim | Nenhum | PASS |
| Subida repetida | Sim | Sim | Nenhum | PASS |
| `npm run status` | Sim | Sim (também `DEGRADED` real depois do reinício) | Nenhum | PASS |
| Login das contas pela API | Contas sim; **rota não** | Sim, com informação de documento histórico | DEF-HOM-01 | FAIL → corrigido (§2.6) |
| Login pela tela | Sim | Sim | Nenhum | PASS |
| `npm run gates`, `--list` | Sim | Sim | Nenhum | PASS |
| Exemplos §7 (manual e `gates:exemplos`) | Sim | Sim | Nenhum | PASS |
| Kit | Sim (§11) | Sim | Nenhum | PASS |
| Duas cópias (§4.2) | Sim | Sim (clones e worktree) | Nenhum | PASS |
| `down`, `down -- --purge` | Sim | Sim | Nenhum | PASS |
| Caixa-preta (§11 e enunciado) | Sim | Sim | Nenhum | PASS |
| `test:regression -- --full` | Sim | Sim, exceto a camada de navegador | DEF-HOM-02 (Playwright) | FAIL → corrigido (§2.1) |
| Fluxo 7 | Sim (com o aviso de pendência) | O resultado documentado (falha) se reproduz | ACT-017 | FAIL (bloqueio conhecido) |
| Recuperação depois de reiniciar a máquina | Implícito (§12 "algum serviço não ficou pronto … `npm run up`") | Sim | Nenhum | PASS |

Situações em que o avaliador precisaria de informação fora do README: a rota e o corpo do login (DEF-HOM-01) e como deixar o Playwright visível (DEF-HOM-02). Ambas estão no README da revisão simulada e da entrega deste passo.
