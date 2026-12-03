# 08 — Resumo do Passo 18 e preparação do Passo 19

> 2026-12-03. Revisão de partida `11c9c48`; revisão candidata = `11c9c48` + os arquivos desta entrega (só documentação). Não é a homologação em clone limpo (Passo 19) nem a auditoria final (Passo 20).

## 1. O que mudou

| Tipo | Arquivos |
|---|---|
| Reescrito | `README.md` |
| Criados | `docs/README.md`; `docs/delivery/01` a `08` |
| Atualizados (seção ou nota do Passo 18) | `docs/incidentes.md`, `docs/incidentes/INC-015.md`, `docs/incidentes/acoes.md`, `docs/context/operacao.md`, `docs/requirements/05`, `06`, `07`, `docs/gap-analysis/05`, `docs/gates/03`, `docs/gates/custom/06`, `docs/isolation-validation/03`, `docs/architecture/adr/README.md` |
| Não alterados | código (`api/`, `web/`), `harness/` (scripts, gates, testes), configurações de gate, `kit-gates/`, `blackbox/`, `AGENTS.md`, `CLAUDE.md`, `ENUNCIADO.md`, lockfiles, `.githooks/` |

Integridade (EVD-P18-092): 22 arquivos de documentação (13 alterados, 9 novos), 0 fora de `README.md` e `docs/`; código, `harness/`, `kit-gates/`, `.githooks/`, `AGENTS.md`, `CLAUDE.md`, configurações de gate e os três lockfiles idênticos a `11c9c48`; `git diff --check` sem problemas.

## 2. Estado

| Item | Situação |
|---|---|
| Requisitos documentais do Entregável | 19/19 atendidos ([02](02-official-delivery-requirements.md)) |
| Fluxos 1–6 e 8–11 | Validados no Linux (EVD-P18-010..070; fluxo 4 pela regressão do Passo 17) |
| Fluxo 7 (hook) | **Não atendido** em `11c9c48`: `.githooks/pre-commit` versionado `100644` (INC-010, ACT-017). Com `+x` o hook bloqueia os dois commits |
| Incidentes | 15; INC-015 encerrado no Passo 18; abertos INC-010 e INC-006 |
| Regressões | Kit, `test:gates` e a suíte adversarial do isolamento repetidos ([05 §6](05-documentation-validation.md#6-regressões)) |
| Pendências de decisão | [07 §3](07-limitations-risks-and-pending.md#3-pendências-de-decisão-não-impeditivas), sem decisão tomada aqui |

## 3. Matriz preliminar do Passo 19

O Passo 19 deve seguir **só o README** num clone completamente novo, de preferência numa máquina diferente da usada até aqui.

| Fluxo | Comando principal (README) | Resultado esperado | Ambiente | Evidência a produzir | Bloqueio conhecido |
|---|---|---|---|---|---|
| 1 | `git clone <fork> copia-a && cd copia-a && npm run up` (2×) + login no front | READY nas duas; 0 criados na 2ª; login como cliente | Linux ou macOS com Docker | saída das subidas; captura do front | — |
| 2 | `git worktree add ../copia-b && cd ../copia-b && npm run up` | portas, banco e anexos diferentes | idem | saída de B | — |
| 3 | Chamado `Fatura em dobro, urgente` pela tela de A, com anexo `.txt` | Financeiro / Urgente em ≤ 15 s; anexo só em A; B não vê | idem + navegador | capturas; `ls .balcao/uploads` | — |
| 4 | Caixa-preta do repositório base contra A e B | 51/51 nas duas | idem | saída do `npm test` | — |
| 5 | `npm run gates`; kit | código 0; kit 19/19 | idem | saída | — |
| 6 | README §7 | `B<n> <arquivo>`, código 1; volta a 0 | idem | saída | — |
| 7 | Comandos do enunciado | dois commits bloqueados | idem | saída do `git commit` | **Hook `100644`**: falha até o commit do ACT-017 |
| 8 | `git grep` de supressões; leitura das configurações | nada; só a exceção `config/` da G5 | idem | saída | — |
| 9 | `npm run down` em B; A responde; `up` em B; `down` nas duas | conforme o enunciado | idem | saída | — |
| 10 | `wc -l AGENTS.md`; `check-docs`; `git show --stat` | ≤ 60; 0 problemas; hashes válidos | idem | saída | — |
| 11 | `ls -d …` | todas existem | idem | saída | — |

Riscos para o Passo 19: o hook (bloqueio), Windows/WSL ou Docker Desktop se a máquina for outra (não validados), Playwright ausente (camada de navegador da regressão `NOT RUN`), versões de Node/Docker diferentes das validadas.

## 4. Próximo passo

Passo 19: homologação seguindo apenas o README num clone novo. Antes dele, o mantenedor decide se commita esta documentação (Q-P18-01) e o modo `+x` do hook (ACT-017).
