# 05 — Validação da documentação (6.47–6.52, 6.59)

> Verificações estruturais e técnicas do Passo 12, executadas em 2026-12-02 num clone de trabalho do fork em `9966cfd` (Linux, Node 22.23.5, npm 10.9.9, Docker no container), com o ambiente da cópia no ar. As evidências `EVD-P12-*` ficam com o relatório do passo, fora do repositório. Consolida o documento 10 sugerido pelo roteiro.

## 1. Verificações

| Verificação | Esperado | Observado | Evidência | Status |
|---|---|---|---|---|
| `AGENTS.md` ≤ 60 linhas | ≤ 60 | 47 | `wc -l`; EVD-P12-040 | APROVADO |
| `CLAUDE.md` aponta para o `AGENTS.md` | Sim | `[AGENTS.md](AGENTS.md)` + `@AGENTS.md` | EVD-P12-040 | APROVADO |
| Links e âncoras dos arquivos de instrução (`AGENTS.md`, `CLAUDE.md`, `docs/context/*.md`) | 0 quebrados | `check-docs`: 10 arquivos, ~150 links, ~410 caminhos, ~110 comandos; 0 problemas | EVD-P12-040 | APROVADO |
| Links dos documentos deste passo e dos documentos alterados (README, ADRs, specs README, context-engineering) | 0 quebrados | 0 links quebrados; os "caminhos inexistentes" apontados são menções propositais ao que não existe (estrutura antiga, planos) em documentos de diagnóstico | EVD-P12-042 | APROVADO |
| O `check-docs` detecta erros | Acusa cada erro plantado | 5/5 (caminho, script, arquivo de comando, link, âncora) + `AGENTS.md` com 62 linhas + `CLAUDE.md` sem ponteiro; nenhum falso positivo nos itens válidos | EVD-P12-041 | APROVADO |
| Comandos do `AGENTS.md` funcionam | 7/7 | `npm run up` READY (29 s; repetido: 7,6 s), `npm run status` READY, `npm run gates` APROVADO 0, `npm run gates -- --only G4,B2` PARCIAL APROVADO 0, `npm test` (api) 52/52, caixa-preta com `API_URL` da cópia 51/51, kit 19/19; `npm run down` no fim | EVD-P12-001, 010–014, 030, 050, 060 | APROVADO |
| Outros comandos citados em `docs/context/` | Existem; os executados funcionam | Todos os scripts existem (`check-docs`); executados também: `npm run status -- --json`, `npm run gates -- --list`, `npm run test:gates` 79/79; marcados "não verificado no Passo 12": `test:integration`, `test:mandatory`, `test:custom`, `gates:exemplos`, `test:env`, `test:isolation` (sem mudança de código ou de configuração que os afete; últimos resultados no Passo 11) | EVD-P12-051–053 | APROVADO (com itens declarados não executados) |
| Caminhos e símbolos dos padrões P-01..P-10 | Existem e fazem o que o texto diz | Conferidos por leitura: `statsRoutes`, `StatsService`, `PrismaStatsRepository`, `createServices`, `AppServices`, `DOMAIN_ERROR_STATUS`, `repo()` em `stats-service.test.ts`, `serverConfig`/`uploadConfig`/`aiConfig`, `classifyFake`, `apiFetch`, `uploadAttachment`/`downloadAttachment`, `errorMessage` | leitura; `check-docs` | APROVADO |
| Padrões estão em conformidade | Arquivos de referência passam em todas as regras | `npm run gates` 13/13 sem violações no código que os contém | EVD-P12-001/060 | APROVADO |
| Exemplos inválidos identificados como tal | Nenhum exemplo inválido apresentado como válido | `kit-gates/violacoes/` e `harness/violacoes/` citados só como "não copie"; antipadrões só em tabela | revisão | APROVADO |
| Matriz de fronteiras × código | Cada relação "permitida" existe ou é admitida pela configuração; cada "proibida" tem gate ou está marcada como convenção | Imports reais levantados por camada (busca em `api/src` e `web/src`); relações proibidas conferidas com `.dependency-cruiser.cjs` (`g4`, `g6`–`g9`, `b2-*`) e `eslint.config.mjs` (`g5`, `b1`, `b3`) | leitura | APROVADO |
| Regras × configuração | Escopos e exceções descritos = configurados | G5 `allow` `config/`; B1 `allow` `api/src/config`, `web/src/config`; B3 `allow` `web/src/api`, `web/src/config`; B2 `pathNot` `repositories/`, `http/`, `composition.ts`, `jobs/[^/]+.ts`; `tsPreCompilationDeps: 'specify'`; hook `--only G1,G2,G4,G5,G6,G7,G8,G9,B1,B2,B3` | arquivos de configuração | APROVADO |
| Estados e códigos do executor × documentação | Iguais | `STATUS` e `EXIT` de `harness/gates/lib/results.mjs` = `gates.md §2` | leitura | APROVADO |
| Contradições nos níveis 0–2 | 0 | 0 encontradas; duas afirmações do próprio rascunho corrigidas antes da entrega (OC-P12-02; contagem de links) | revisão | APROVADO |
| Instruções obsoletas nos níveis 0–2 | 0 | Nenhuma instrução do `CLAUDE.md` antigo sobreviveu fora do que foi conferido (01 §5) | revisão | APROVADO |
| Descoberta de contexto por tarefa | Caminho para 8 tarefas | 8/8 localizadas; lacunas registradas | [04 §1](04-context-discovery-and-efficiency.md) | APROVADO (estrutural) |
| Compatibilidade com isolamento | Nenhuma instrução usa porta fixa, `kill` ou recurso global | `check-docs` não acusa; busca por `4000`, `5173`, `5432` nos níveis 0–2 só encontra menções "não use" ou ao padrão da subida manual | busca | APROVADO |
| Compatibilidade com o executor central | Instruções usam só `npm run gates` (integral) para concluir | Sim; `--only` rotulado como iteração | revisão | APROVADO |
| Segredos | Nenhum segredo novo | Só credenciais públicas de desenvolvimento já documentadas (contas da seed, `balcao`/`balcao`); nenhuma chave | busca por `sk-`, `OPENAI_API_KEY=`, `password` | APROVADO |

## 2. Carregamento das instruções (6.50)

| Item | Resultado |
|---|---|
| Ferramenta | Claude Code 2.1.334 (CLI), modo não interativo (`claude -p`), sessão **nova**, aberta na raiz do clone depois da última mudança do `CLAUDE.md` e do `AGENTS.md` |
| Procedimento | Pedido, sem uso de ferramentas: listar os arquivos de instrução carregados, citar literalmente a linha de B3, dizer qual documento abriria para `B2 api/src/jobs/x.ts` |
| Arquivos esperados | `CLAUDE.md` e `AGENTS.md` (via `@AGENTS.md`); `docs/context/` **não** |
| Arquivos identificados | `CLAUDE.md` e `AGENTS.md` ("importado pelo `CLAUDE.md` com a linha `@AGENTS.md`"); declarou que `docs/context/README.md` e `padroes.md` **não** estavam no contexto; citou a linha de B3 literalmente; indicou `docs/specifications/gates/B2.md` a partir do placeholder `<ID>` |
| Outros itens no contexto | O índice de memória do ambiente de execução (não faz parte do repositório) |
| Revisão das instruções | Estado do working tree antes do checkpoint local (`AGENTS.md` de 47 linhas) |
| Resultado | Carregamento inicial e disponibilização progressiva **comprovados** para o Claude Code |
| Limitações | Uma sessão; sem tarefa real; outros agentes não testados; não prova que o agente **segue** as regras (Passo 14) |
| Evidência | EVD-P12-020 |

Medição de tokens das instruções iniciais (mesma ferramenta, sessões novas em pastas com só os arquivos de instrução × pasta vazia): `CLAUDE.md` antigo ≈ 1 932 tokens; `CLAUDE.md` + `AGENTS.md` novos ≈ 2 371 (EVD-P12-021; detalhes em [04 §2](04-context-discovery-and-efficiency.md#2-eficiência-646)).

## 3. Regressão (6.52)

| Verificação | Antes (início do passo) | Depois | Status |
|---|---|---|---|
| `npm run gates` integral | APROVADO, 13/13, 0 violações, código 0 | APROVADO, 13/13 `PASS`, 0 violações, código 0 (EVD-P12-060) | PRESERVADO |
| G1–G10 | 10 `PASS` | 10 `PASS` | PRESERVADO |
| B1–B3 | 3 `PASS` | 3 `PASS` | PRESERVADO |
| Executor (`npm run test:gates`) | 79/79 (Passo 11) | 79/79 | PRESERVADO |
| `kit-gates/` | 19/19 (Passo 11) | 19/19 barradas; linha de base passou; código 0 (EVD-P12-030) | PRESERVADO |
| Integridade do kit | — | `git diff 9966cfd -- kit-gates/` vazio | PRESERVADO |
| Unitários da API | 52/52 (Passo 11) | 52/52 | PRESERVADO |
| Caixa-preta | 51/51 (Passo 11) | 51/51 | PRESERVADO |
| Código de negócio (`api/src`, `web/src`, `api/prisma`, `blackbox/`) | — | Nenhum arquivo alterado | PRESERVADO |
| Configuração de gates, `harness/gates/`, `harness/env/`, `.githooks/` | — | Nenhum arquivo alterado | PRESERVADO |
| Manifests e lockfiles | — | Nenhum alterado | PRESERVADO |

Nenhuma configuração de ferramenta de gate foi alterada; o kit foi rodado mesmo assim, como verificação de integridade da entrega.

## 4. Integridade do repositório (6.59)

Comparação com `9966cfd` (EVD-P12-061):

| Verificação | Resultado |
|---|---|
| Arquivos criados | 19: `AGENTS.md`, 8 em `docs/context/`, 8 em `docs/context-engineering/`, ADR-017, `harness/validation/check-docs.mjs` |
| Arquivos modificados | 12, todos Markdown: `CLAUDE.md`, `README.md`, `docs/architecture/04`, `12`, `15`, `adr/README.md`, `ADR-013`, `docs/gap-analysis/05`, `docs/requirements/05`, `06`, `07`, `docs/specifications/gates/README.md` |
| Arquivos removidos | 0 |
| `api/src`, `web/src`, `api/prisma`, `blackbox/`, `kit-gates/` | `git diff 9966cfd` vazio |
| `eslint.config.mjs`, `.dependency-cruiser.cjs`, `api/knip.json`, `web/knip.json`, `harness/gates/`, `harness/env/`, `.githooks/` | `git diff 9966cfd` vazio |
| `package.json` e `package-lock.json` (raiz, `api/`, `web/`, `blackbox/`) | `git diff 9966cfd` vazio; o `check-docs` não ganhou script npm (Q-P12-04) |
| Espaços e finais de linha | `git diff --check 9966cfd` sem apontamentos; `CLAUDE.md` e `README.md` mantêm CRLF na pasta do Igor |
| Segredos e arquivos locais | Nenhum `api/.env`, `.balcao/` ou chave adicionados |
| Operações destrutivas | Nenhuma: sem `reset --hard`, `clean`, `stash`, `--purge` ou `--no-verify` |
| Achado fora do escopo | `.githooks/pre-commit` está `100644` em `9966cfd` e o Git o ignora no Linux/macOS (OC-P12-06, R-80). Não corrigido aqui porque muda o harness; pendente com o Igor |

