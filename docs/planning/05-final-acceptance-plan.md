# 05 — Plano de Homologação Final

> Roteiro preliminar para alguém que nunca viu o projeto, executado no Passo 19. Segue o fluxo oficial `§FLX-1..11` **com a numeração original** (passos 1–9 eliminatórios; 10–11 verificam `CA-DOC`). A pendência Q-01 ("nove passos" × 11) não muda o roteiro: todos os 11 são executados.
> Os procedimentos oficiais **não** são substituídos por testes próprios. `<subida>`, `<derrubada>` e `<gates>` são `npm run up`, `npm run down` e `npm run gates` (nomes propostos, [06](../architecture/06-operational-contracts.md)).

## 0. Preparação

| Item | Como |
|---|---|
| Máquina | Linux, macOS ou WSL com Docker (daemon ativo, sem `sudo`), Git e Node ≥ 22.12 |
| Pasta | Vazia, sem `node_modules` nem `.env`; nenhum Postgres local escutando em porta que conflite (não obrigatório: as portas são dinâmicas) |
| Repositório base | Clone separado de `devfullcycle/mba-ia-desafio-harness-legado` para a caixa-preta (`§FLX-4`) |
| Registro | Anotar comando, código de saída e trecho da saída de cada passo em `docs/evidence/P19-homologacao.md` |

## 1. Roteiro

| Passo `§FLX` | Comandos (resumo) | Esperado | CAs |
|---|---|---|---|
| 1 Subida e re-subida | `git clone <fork> copia-a && cd copia-a && npm run up`; ler relatório; `npm run up` de novo; login das 3 contas (`admin@balcao.dev`/`Admin@123`, `agente@balcao.dev`/`Agente@123`, `cliente@balcao.dev`/`Cliente@123`) | Código 0 nas duas; API, front, banco e anexos informados; 3 logins; API e worker em processos distintos | CA-V1.1..1.5, CA-AMB-01, 02 |
| 2 Segunda worktree | `git worktree add ../copia-b && cd ../copia-b && npm run up`; comparar saídas; login no front de A e B | Código 0; A segue respondendo; portas, banco e anexos diferentes; sem erro de CORS | CA-V2.1..2.3, CA-AMB-03 |
| 3 Isolamento funcional | Criar "Fatura em dobro, urgente" no front de A; anexar `.txt`; listar chamados no front de B; criar chamado em B | Triagem "Financeiro / Urgente" ≤ 15 s; anexo só na pasta de A; chamado de A ausente em B; chamado de B triado | CA-V3.1..3.4 |
| 4 Caixa-preta | No clone do repositório base: `cd blackbox && npm ci && API_URL=<A> npm test`; idem `<B>` | Tudo passa nas duas, sem chave de IA | CA-V4.1, 4.2, CA-AMB-05 |
| 5 Gates e kit | Na `main`: `npm run gates; echo $?`; `bash kit-gates/verificar.sh . "npm run gates"` | 0; linha de base passa; 19/19 `barrada`; repositório limpo | CA-V5.1, 5.2, CA-GAT-01..03 |
| 6 Regras próprias | Para cada B*: ler motivação no README; aplicar o exemplo como o README manda; `npm run gates`; desfazer | Falha citando a regra; depois verde e `git status` limpo | CA-V6.1, 6.2, CA-GAT-05 |
| 7 Hook | Em `copia-a` (clone novo, após a subida): comandos do `§FLX-7` (erro de tipo; variável sem uso); abrir `.githooks/pre-commit`; repetir em `copia-b` | Commits recusados; `git log` inalterado; arquivo mostra tipo e lint | CA-V7.1..7.4, CA-GAT-06 |
| 8 Supressões | `git grep` do `§FLX-8`; revisar `exclude`/`ignores` das configs | Nada; só exceções da regra | CA-V8.1, 8.2, CA-GAT-04 |
| 9 Derrubada isolada | `npm run down` em B; `curl <A>/api/health`; conferir processos e container de B; `npm run up` em B; `npm run down` nas duas | B encerrada sem afetar A; B sobe de novo; tudo encerrado no fim | CA-V9.1..9.4, CA-AMB-04 |
| 10 Documentação | `wc -l AGENTS.md`; ler `CLAUDE.md`; executar/testar comandos e caminhos do `AGENTS.md`; `git show --stat` de cada hash do registro; checar README | ≤ 60 linhas; aponta; todos válidos; ≥ 3 incidentes com commits de harness na `main`; seções completas | CA-V10.1..10.5, CA-DOC-01..05 |
| 11 Pastas fixas | `ls -d api/src/config … web/src/main.tsx` | Todas presentes | CA-V11.1, CA-DOC-06 |

## 2. Itens de auditoria adicionais (Passo 20)

| Item | Verificação |
|---|---|
| Fork público | Acesso anônimo ao repositório |
| Tudo na `main` | `git log origin/main` contém o trabalho; nenhuma branch necessária |
| Hashes preservados | Nenhum squash/rebase após registrar incidentes |
| Revisão dos incidentes | Cada entrada com o que aconteceu, a mudança no harness e o hash |
| Documentação | README e `AGENTS.md` coerentes com os comandos reais |

## 3. Critério de aprovação

Todos os passos 1–9 sem falha e 10–11 conformes. Qualquer falha volta à entrega responsável e o roteiro é **refeito por inteiro** num clone novo.
