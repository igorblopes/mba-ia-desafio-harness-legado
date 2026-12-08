# 03 — Guia do avaliador: o fluxo oficial passo a passo

> Passo 18, 2026-12-03. Os 11 passos são os do "Fluxo do avaliador" do [`ENUNCIADO.md`](../../ENUNCIADO.md), na mesma ordem; o enunciado declara que **os passos 1 a 9 são eliminatórios** (esses são os "nove passos oficiais"). Este mapa não é o roteiro de 20 etapas usado para construir o projeto e **não é a auditoria final**: diz como verificar e qual evidência já existe; a execução definitiva num clone completamente novo é o Passo 19, e a auditoria, o Passo 20.

`$BASE` é o repositório base (`https://github.com/devfullcycle/mba-ia-desafio-harness-legado`). Os endereços de cada cópia vêm da saída de `npm run up` dela. Ambiente das evidências: Linux (container Ubuntu 24.04), revisão `11c9c48` (Passo 18) ou a indicada.

| # | Verificação oficial | Como executar | Resultado esperado | Requisito | Evidência existente | Precisa reexecutar no clone limpo? |
|---|---|---|---|---|---|---|
| 1 | Clonar em `copia-a`, subir, subir de novo sem derrubar, entrar no front como cliente | `git clone <fork> copia-a && cd copia-a && npm run up`; `npm run up`; abrir `Front …` e entrar com `cliente@balcao.dev` / `Cliente@123` | 1ª subida `READY` com Front, API, Banco e Anexos; 2ª `READY` sem erro e seed com 0 criados; login OK | RF-01..04, RN-02 | EVD-P18-010 (37 s), EVD-P18-011 (8,6 s, 0 criados), EVD-P18-013 (login pela API); login pela tela: REG-FRONT-001/REG-E2E-001 (P17) | Sim |
| 2 | `git worktree add ../copia-b` e subir sem derrubar A | `cd copia-a && git worktree add ../copia-b && cd ../copia-b && npm run up` | Portas, banco e anexos diferentes dos de A | RO-01..04 | EVD-P18-070 (A 25795/23985/20175, B 27977/28427/20876) | Sim |
| 3 | Chamado `Fatura em dobro, urgente` em A triado em ≤ 15 s; anexo só na pasta de A; B não mostra o chamado e tria os próprios | Pela tela de A e de B, com o cliente | "Financeiro / prioridade Urgente"; `.txt` em `copia-a/.balcao/uploads`; lista de B sem o chamado de A | RN-05, RO-02/03 | EVD-P18-070 (pela API: `billing/urgent`, 1 anexo em A e 0 em B, id de A 404 em B); pela tela: REG-E2E-001 (~3,4 s) e REG-ISO-002/003 (P17) | Sim, pela tela |
| 4 | Caixa-preta do repositório base contra as duas cópias | `git clone $BASE base-oficial && cd base-oficial/blackbox && npm ci && API_URL=<API de A> npm test && API_URL=<API de B> npm test` | 51/51 nas duas | RN-01 | 51/51 em A e B (P17, `docs/regression/04`) | Sim |
| 5 | Gates passam em A; o kit do corretor planta outras violações de G1–G10 | `npm run gates`; o avaliador roda o kit dele | Código 0; cada violação plantada aparece com ID e arquivo | RF-08..12 | Gates 13/13 (EVD-P18-020); kit 19/19 (P17 e EVD-P18-090); `test:mandatory` 131/131 e `test:adversarial` 72/72 (P17) | Sim (kit) |
| 6 | Aplicar os exemplos das regras próprias como o README explica | README §7 | Gates falham com a linha da regra própria | RG-10 | EVD-P18-030: 6/6 com `B<n> <arquivo>`, código 1, restauração e volta ao código 0 | Sim |
| 7 | Hook bloqueia commit com erro de tipo e com variável sem uso; configuração roda tipo e lint | Comandos do enunciado (`printf … > api/src/services/teste-hook.ts`, `git add`, `git commit`) | Os dois commits bloqueados | RF-14 | **Falha na revisão `11c9c48`**: o Git ignora o hook (modo `100644`) e o commit passa (EVD-P18-040). Com `chmod +x` só na cópia descartável: bloqueados com `G1` e `G2`. Configuração: `.githooks/pre-commit` roda `--only G1,G2,G4…` | **Sim** desde `98bd64f` (HOM-HOOK-003) |
| 8 | Procurar supressões e exclusões | `git grep -n -E "eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck" -- api/src web/src`; ler as configurações | Nada encontrado; só a exceção `config/` da G5 | RF-10 | EVD-P18-050 (exit 1 = nada); controles `config-*` do executor; [delivery/04 §3](04-gate-catalog.md#3-exceções-e-exclusões) | Sim |
| 9 | Derrubar B; A continua; subir B de novo; derrubar as duas | `npm run down` em B; `curl <API de A>/api/health`; `npm run up` em B; `npm run down` nas duas | A responde; B sobe sem erro; tudo parado | RF-05, RO-04 | EVD-P18-070 (feito com A e B trocados: A derrubada, B respondendo 200; A de novo READY com dados) e REG-ISO-008/009 (P17) | Sim, na ordem do enunciado |
| 10 | Documentação: `wc -l AGENTS.md` ≤ 60; `CLAUDE.md` aponta; comandos e caminhos do `AGENTS.md` existem; cada hash do registro mostra commit que mexe no harness; README com as seções do Entregável | `wc -l AGENTS.md`; `cat CLAUDE.md`; `node harness/validation/check-docs.mjs`; `git show --stat <hash>` | 53 linhas; `@AGENTS.md`; 0 problemas; 9 hashes válidos | RG-01..08, RE-03..07 | EVD-P18-050; [02](02-official-delivery-requirements.md) | Sim |
| 11 | Pastas e entradas fixas | `ls -d api/src/config … web/src/main.tsx` (comando do enunciado) | Todas existem | RT-03 | EVD-P18-050 (exit 0) | Sim |

## Pré-condições para o avaliador

- Linux ou macOS com Docker, Git e Node.js 22 (o enunciado fala em Node LTS; o harness exige `>=22.12`).
- Nenhum arquivo ignorado pelo Git é necessário: a subida cria `api/.env`, `.balcao/` e `node_modules/`.
- O kit e os exemplos exigem `git status` limpo (eles plantam e desfazem arquivos).

## O que este guia não afirma

- (Atualizado em 2026-12-08) O passo 7 passa desde `98bd64f`, quando o bit de execução do hook foi commitado (HOM-HOOK-003).
- Que macOS, Windows/WSL ou Docker Desktop funcionam: não foram executados.
- Que o kit do corretor (diferente do `kit-gates/`) passa: só sabemos que o `kit-gates/` e as baterias próprias (131 + 72 cenários) passam.
