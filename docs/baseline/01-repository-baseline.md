# 01 — Baseline do Repositório (Repository Baseline)

> Passo 4 · executado em 2026-12-01 (19h00–19h10, horário de Brasília). Evidências: [12-baseline-evidence-index.md](12-baseline-evidence-index.md).

## 1. Repositório original (upstream)

| Informação | Valor | Evidência |
|---|---|---|
| URL oficial | `https://github.com/devfullcycle/mba-ia-desafio-harness-legado` | `ENUNCIADO.md:28`; página do repositório aberta no navegador em 2026-12-01 (EVD-BASE-001) |
| Proprietário | `devfullcycle` (organização) | idem |
| Nome | `mba-ia-desafio-harness-legado` | idem |
| Branch de referência | `main` | página `commits/main` do upstream (EVD-BASE-001) |
| Commit de referência | `e515681c6173ac8e22b46f5ca3cadf052adc2c71` ("commit inicial") | página `commit/e515681…` do upstream: 0 pais, 124 arquivos (EVD-BASE-001) |
| Data do commit | 2026-11-24 16:45:31 -0300 | `git show -s e515681` |
| Autor | PierryMedeiros | idem |
| Licença | **Nenhum arquivo de licença** versionado | `git ls-files \| grep -i licen` vazio |
| Tag de referência | Nenhuma (upstream e local sem tags) | `git tag` vazio |
| Relação com o brief | O brief manda entregar "num fork público do repositório base" (`ENUNCIADO.md:14,263`) e não fixa revisão; o upstream tem um único commit em `main`, que é o de referência | EVD-BASE-001 |

## 2. Fork oficial (origin)

| Informação | Valor | Evidência |
|---|---|---|
| URL | `https://github.com/igorblopes/mba-ia-desafio-harness-legado` | `git remote -v`; página do fork |
| Proprietário | `igorblopes` | idem |
| Visibilidade | **Public** | página do fork mostra "Public" e "forked from devfullcycle/mba-ia-desafio-harness-legado" (EVD-BASE-002) |
| Associação ao upstream | Fork oficial do GitHub (rótulo "forked from") | EVD-BASE-002 |
| Branch principal | `main` | página do fork |
| `main` remota | `7868619392827d5510f3f04a2de501a0f4d61452` | página `commit/7868619…` do fork e `git rev-parse origin/main` |
| Histórico | 4 commits: `e515681` (upstream) → `349a859` (Passo 1) → `781b1a6` (Passo 2) → `7868619` (Passo 3) | `git log`; página `commits/main` do fork |
| Contém os Passos 1–3 | Sim (`docs/requirements`, `docs/discovery`, `docs/architecture`, `docs/specifications`, `docs/planning`) | página do fork lista `docs/`; 70 arquivos em `docs/` |

O fork **já existia** e foi apenas validado. Nada foi criado nem publicado no GitHub nesta etapa.

## 3. Estado inicial do Git (antes de qualquer operação)

Repositório local: `D:\Projetos\Fullcycle\mba-ia-desafio-harness-legado` (Windows). Inspecionado com comandos não destrutivos (EVD-BASE-003).

| Item | Estado inicial |
|---|---|
| Branch atual | `main`, rastreando `origin/main`, sem divergência (`[origin/main]`) |
| HEAD | `7868619392827d5510f3f04a2de501a0f4d61452` |
| Remotes | só `origin` (fork). **`upstream` ausente** |
| Alterações staged / unstaged | nenhuma / nenhuma |
| Não rastreados | nenhum (`git ls-files --others --exclude-standard` vazio) |
| Stash / tags | vazios |
| `core.autocrlf` (repo) | não definido no `.git/config`; working tree em CRLF em 124 arquivos (`i/lf w/crlf`) e LF em 70 (`docs/`) — índice todo em LF |
| `node_modules`, `.env` | ausentes |

## 4. Referências de commit

| Referência | SHA | Finalidade |
|---|---|---|
| **Upstream commit** | `e515681c6173ac8e22b46f5ca3cadf052adc2c71` | Estado original do repositório base |
| **Working HEAD** (commit analisado) | `7868619392827d5510f3f04a2de501a0f4d61452` | Commit executado na baseline. Difere do upstream **só em `docs/`**: `git diff --name-only e515681 7868619` lista 70 arquivos, todos em `docs/`; fora de `docs/` a diferença é vazia |
| **Baseline commit** | a definir no checkpoint ([11 §6](11-change-management-strategy.md#6-checkpoint-da-baseline)) | Commit que versiona `docs/baseline/` (depende da autorização do Igor) |

Ancestralidade: `git merge-base --is-ancestor e515681 HEAD` → verdadeiro (EVD-BASE-004). O histórico original está preservado; nenhum commit foi reescrito.

Consequência: **todo resultado de execução desta baseline vale para o código do upstream `e515681`**, porque código, manifests, lockfiles, scripts e `kit-gates/` são idênticos byte a byte (blobs iguais — ver hashes em [03](03-dependency-installation.md#2-inventário-de-manifests-e-lockfiles)).

## 5. Configuração dos remotes (realizada)

| Remote | URL | Responsabilidade | Ação |
|---|---|---|---|
| `origin` | `https://github.com/igorblopes/mba-ia-desafio-harness-legado` | Fork oficial | Validado, sem alteração |
| `upstream` | `https://github.com/devfullcycle/mba-ia-desafio-harness-legado` | Repositório original | **Adicionado** com `git remote add upstream <url>` (EVD-BASE-005) |

Limitações:

- `git fetch upstream` e `git remote show upstream` **não foram executados**: a máquina que operou o repositório local (VM do Claude no computador do Igor) não tem rede, e o container de execução não tem credencial GitHub. O conteúdo do upstream foi conferido pela página pública no navegador (um único commit `e515681` em `main`). O Igor pode completar com `git fetch upstream` no próprio terminal; esperado: `upstream/main` = `e515681`.
- Recomendação (não aplicada): `git remote set-url --push upstream no_push` para impedir push acidental no upstream.

## 6. Branch principal

| Item | Resultado |
|---|---|
| Branch principal do upstream | `main` |
| Branch principal do fork | `main` |
| Branch local | `main` → `origin/main`, em dia |
| Divergência fork × upstream | O fork está **4 commits à frente** e **0 atrás** do upstream (só documentação) |
| Estratégia | Preservar `main` como está; entregas futuras seguem [11](11-change-management-strategy.md) |
