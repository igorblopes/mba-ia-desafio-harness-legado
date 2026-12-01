# 08 — Estratégia de Reprodutibilidade

> AS-IS: [discovery/07 §5–§6](../discovery/07-operational-assessment.md), [discovery/01 §1.1](../discovery/01-repository-assessment.md). Decisões: [ADR-007](adr/ADR-007-instalacao-reproduzivel-e-lockfiles.md), [ADR-008](adr/ADR-008-politica-de-fim-de-linha.md).
> Objetivo (RF-01, RT-08, RO-08*, RO-11*): de um **clone limpo**, com Docker, Git e Node, a cópia sobe com um comando, reexecuta sem quebrar e deixa `git status` vazio, condição do kit.

## 1. Fatores e estratégia

| Fator | Situação atual (confirmada no Passo 2) | Estratégia proposta | Verificação |
|---|---|---|---|
| Versão do Node | `engines: >=22` em api, web, blackbox; mínimo efetivo 22.12 (R-31); sem `.nvmrc` | Arquivo `.nvmrc` com `22` (orientação, não obrigação); a subida **bloqueia** Node < 22.12 com código 2 e mensagem; não se adota `engine-strict` (alteraria o comportamento do `npm` para quem não usa o harness) | Teste com Node incompatível (simulado por variável de teste do verificador de pré-requisitos) |
| Gerenciador | npm, lockfile v3, sem `packageManager` | Continua npm. Raiz ganha `package.json` + `package-lock.json` próprios (ferramentas de gate) | `npm ci` na raiz em clone limpo |
| Lockfiles | 3 lockfiles íntegros (api 234, web 80, blackbox 61 pacotes) | **`npm ci`** em toda instalação automática; o harness nunca roda `npm install` sem argumento | `git diff --exit-code -- '*package-lock.json'` após `up` |
| Mudanças intencionais de dependência | G10 exige remover `lodash` e `axios` (VIO-027, VIO-028) | Feitas uma única vez, no Passo 9, com `npm uninstall <pkg>` no pacote certo, revisando o diff do lock (só remoções esperadas) — R-27 | Diff do lockfile revisado e registrado em evidência |
| Instalação dos pacotes | Três projetos independentes | `npm ci` em raiz, `api/`, `web/`; `blackbox/` **não** é instalado pela subida (só pelas validações de regressão e homologação, Passos 17 e 19) | Carimbos em `.balcao/install/` |
| Scripts de instalação | `@prisma/client`, `prisma`, `esbuild` têm `postinstall` (rede para engines do Prisma) | Mantidos; `--ignore-scripts` **não** é usado (quebraria o Prisma). Requisito de rede documentado (PR-04) | Subida em clone limpo |
| Cliente Prisma | Gerado no `postinstall` e/ou `prisma generate` | Script `db:generate` executado após instalação | Arquivos em `node_modules/.prisma` |
| Banco | Volume fixo, banco fixo | Volume e banco por cópia ([07](07-isolation-design.md)); migrations aplicadas por `migrate deploy` (nunca `migrate dev`, que pode gerar migration nova) | `migrate status` sem pendências |
| Seed | `create` não idempotente (VIO-038) | `upsert` das contas pelo e-mail; chamados de exemplo criados só se as contas não tinham chamados | Rodar a seed duas vezes: 3 usuários, chamados sem duplicar |
| Arquivos gerados | `.env` ausente em clone limpo; `dist/` ignorado | `api/.env` gerado pela subida; `.balcao/` ignorado; nenhuma saída em pasta versionada | `git status --porcelain` vazio após `up`, `gates`, `down` |
| Variáveis obrigatórias | `DATABASE_URL` sem padrão | Sempre geradas; nenhuma configuração manual | Clone limpo sem `.env` |
| Estado persistido | Volume Docker | Mantido entre `down`/`up`; removido com `--purge` | Reiniciar e conferir dados |
| Caches | npm, Docker, Prisma globais | Compartilhados (só aceleram; conteúdo endereçado por hash) | — |
| Fim de linha | 124 arquivos `i/lf w/crlf` no working tree Windows; sem `.gitattributes` | **Pendente de decisão** (Q-27, DP-09): ver §3 | — |
| Ordem de inicialização | Manual | Fixa: instalação → generate → banco saudável → migrate → seed → processos ([05 §2](05-operational-architecture.md)) | Teste de subida |
| Recursos órfãos | Possíveis em toda execução manual | Reconciliação por PID validado; `down` idempotente | Teste de falha parcial |

## 2. Cenários de reprodutibilidade (validados nos Passos 5, 16 e 19)

| ID | Cenário | Esperado |
|---|---|---|
| REP-01 | Clone limpo, sem `node_modules`, sem `.env`, `npm run up` | Disponível; relatório impresso; `git status` vazio |
| REP-02 | `npm run up` duas vezes seguidas | Segunda termina com 0, sem reinstalar nem duplicar processos/dados |
| REP-03 | `up` → `down` → `up` | Mesmos dados (volume mantido); portas mantidas se livres |
| REP-04 | Dependências presentes e lockfile inalterado | Instalação pulada (carimbo) |
| REP-05 | Lockfile alterado (simulado numa cópia descartável) | Processos parados, `npm ci` refeito, processos sobem |
| REP-06 | Banco já existente com dados | Migrate e seed sem erro, sem duplicar |
| REP-07 | Volume removido (`down --purge`) | Recriado do zero na próxima subida |
| REP-08 | `api/.env` com `AI_MODE=openai` e chave definidos pelo usuário | Valores preservados; chaves gerenciadas atualizadas |
| REP-09 | Execução a partir de subpasta (`api/`) | Raiz resolvida corretamente |
| REP-10 | Falha parcial (Postgres parado à força durante a subida) | Código 1 com a etapa; `up` seguinte recupera |
| REP-11 | Node < 22.12 | Código 2, mensagem clara |
| REP-12 | Docker ausente ou daemon parado | Código 2, mensagem clara |
| REP-13 | `git status --porcelain` após `up`, `gates`, `down` e kit | Vazio em todos |
| REP-14 | Lockfiles após o ciclo completo | `git diff` vazio |

## 3. Fim de linha (decisão pendente)

Fato: o índice está em LF e o working tree local (Windows, `D:\`) em CRLF. Num clone feito em Linux/macOS/WSL sem `core.autocrlf`, os arquivos já vêm em LF e o kit funciona. O problema aparece **só** quando a cópia é usada a partir de um checkout Windows convertido (R-15, VIO-045).

| Alternativa | Efeito | Observação |
|---|---|---|
| E1. `.gitattributes` com `* text=auto eol=lf` (e `*.sh text eol=lf`) | Todo checkout em LF, inclusive no Windows | Altera arquivo versionado; depois do primeiro checkout pode exigir `git add --renormalize .` **na máquina Windows** para limpar o `git status` local; não muda o índice (já LF) |
| E2. Só `*.sh text eol=lf` e scripts do harness | Kit e hook funcionam em qualquer checkout | Código TS em CRLF não afeta Node/ESLint (desde que o ESLint não imponha `linebreak-style`) |
| E3. Não versionar nada; exigir WSL com clone dentro do Linux | Sem mudança no repositório | Depende de disciplina do usuário |

**Recomendação (não decidida):** E1, por ser a única que torna o comportamento independente da configuração do Git de quem clona. Fica condicionada à resposta de **Q-27** (WSL ou Windows) e registrada em [ADR-008](adr/ADR-008-politica-de-fim-de-linha.md) como **Proposto / Bloqueado por Q-27**. Nenhuma das alternativas altera o comportamento do sistema. Independentemente da decisão, os scripts do harness são escritos em Node (`.mjs`), que é indiferente a CRLF, e o único script de shell novo (o hook) é mínimo.

## 4. Riscos de não reprodutibilidade

| Risco | Mitigação | Ref. |
|---|---|---|
| Lockfile reescrito por npm de versão diferente | `npm ci` sempre; diff do lock verificado nos testes | R-17 |
| Remoção de dependências altera metadados do lock além do esperado | Revisar diff; registrar evidência; usar o npm do Node 22 | R-27 |
| Download das engines do Prisma falha (rede) | Requisito de rede documentado; erro com a etapa | PR-04 |
| CRLF no Windows | ADR-008 após Q-27 | R-15 |
| `npm ci` apagando `node_modules` com processos ativos | Parar processos da cópia antes de reinstalar | R-35 |
| Volume órfão quando a pasta é movida | Mensagem com o ID antigo; `docker compose ls` documentado | R-33 |
