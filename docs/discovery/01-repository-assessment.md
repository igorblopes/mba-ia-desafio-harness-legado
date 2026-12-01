# 01 — Avaliação do Repositório (Repository Assessment)

> Passo 2 — Engenharia reversa e diagnóstico do repositório base.
> Entradas: [`ENUNCIADO.md`](../../ENUNCIADO.md), [`kit-gates/`](../../kit-gates/README.md), documentos do Passo 1 em [`docs/requirements/`](../requirements/02-requirements-catalog.md).
> Documentos irmãos: [02](02-component-inventory.md) · [03](03-technology-stack.md) · [04](04-architecture-as-is.md) · [05](05-business-flows.md) · [06](06-dependency-analysis.md) · [07](07-operational-assessment.md) · [08](08-isolation-assessment.md) · [09](09-quality-and-kit-gates-assessment.md) · [10](10-mandatory-gates-assessment.md) · [11](11-existing-violations.md) · [12](12-agent-governance-assessment.md) · [13](13-test-strategy-assessment.md) · [14](14-gap-analysis.md) · [15](15-technical-risk-register.md)

## 1. Referência da análise

| Item | Valor | Classificação |
|---|---|---|
| Repositório local | `D:\Projetos\Fullcycle\mba-ia-desafio-harness-legado` (Windows), lido por um shell Linux montado na pasta | CONFIRMADO |
| Branch atual | `main` | CONFIRMADO |
| **Commit analisado** | `349a85987be792b88009ad3af3a9965b8a7a11b2` ("Criando analise e engenharia de requisitos", 2026-12-01) | CONFIRMADO |
| Commit do código base | `e515681c6173ac8e22b46f5ca3cadf052adc2c71` ("commit inicial", autor do repositório base, 2026-11-24, 124 arquivos) | CONFIRMADO |
| Diferença entre os dois commits | Apenas `docs/requirements/01..07` (7 arquivos, 1.189 linhas). Nenhum arquivo de código mudou desde o commit base. | CONFIRMADO (`git show --stat HEAD`) |
| Remote | `origin https://github.com/igorblopes/mba-ia-desafio-harness-legado` (fetch/push) | CONFIRMADO |
| `origin/main` | Igual ao `HEAD` (`349a859`) | CONFIRMADO |
| Outras branches / stashes / worktrees | Nenhuma além de `main` e `origin/main`; sem stash; uma única worktree | CONFIRMADO |
| Alterações locais | Nenhuma (`git status --short` vazio) | CONFIRMADO |
| Arquivos não rastreados | Nenhum | CONFIRMADO |
| Arquivos ignorados presentes | Nenhum (`git status --ignored` vazio): **não há `node_modules`, `.env` nem `dist`** | CONFIRMADO |
| `.gitignore` | `node_modules`, `.env`, `dist` (`.gitignore:1-3`) | CONFIRMADO |
| `.gitattributes` | Ausente | CONFIRMADO |
| Hooks Git ativos | Nenhum (apenas `*.sample` em `.git/hooks/`) | CONFIRMADO |
| Arquivos versionados | 131 (124 do commit base + 7 do Passo 1), 11.280 linhas; `api/src` + `web/src` somam 2.136 linhas | CONFIRMADO |

### 1.1 Fim de linha

`git ls-files --eol` mostra **124 arquivos `i/lf w/crlf`** (índice em LF, working tree em CRLF, inclusive `kit-gates/verificar.sh` e todo o código) e 7 arquivos `i/lf w/lf` (os documentos do Passo 1). Não há `.gitattributes`. O `git config` visível pelo shell Linux não define `core.autocrlf` (só `core.filemode=false` em `.git/config`); a configuração global do Git do Windows não é visível a partir deste shell — **NÃO VERIFICADO** se ela tem `autocrlf=true`. Consequência já registrada no Passo 1 ([Q-27](../requirements/06-open-questions.md#q-27), [R-15](../requirements/07-risk-register.md)): um Git sem `autocrlf` veria a árvore suja e o Bash rejeitaria scripts com `\r`. Mesmo assim, o `git status` deste shell apareceu limpo (provavelmente pelo cache de stat do índice); essa observação é **INFERIDA** e não deve ser usada como prova de que a árvore é portável.

## 2. Metodologia

1. **Somente leitura.** Todos os comandos foram de inspeção (`git status/log/ls-files/show/rev-parse/remote/branch/worktree/config`, `cat`, `grep`, `git grep`, `find`, `wc`) e scripts Node que apenas **leem** JSON e arquivos TS do repositório. Os scripts auxiliares ficaram fora do repositório (`$HOME/scratch`, na VM de análise).
2. **Nada foi instalado nem executado do projeto.** Não houve `npm install`/`npm ci`, `docker compose`, `prisma`, `vitest`, `tsc` nem `kit-gates/verificar.sh`. Por isso **G1 e G3 não foram verificados por execução** (ver [10](10-mandatory-gates-assessment.md)).
3. **Grafo de imports** construído por um script próprio de leitura (regex sobre `import`/`export … from`/`import()`), resolvendo caminhos relativos. Limitações: não resolve aliases nem `require`, e não interpreta o TypeScript; mas o repositório não usa aliases (`api/tsconfig.json`, `web/tsconfig.json` não têm `paths`).
4. **Versões** lidas de `package.json` e `package-lock.json` (declarada × resolvida). Versões instaladas não puderam ser verificadas (sem `node_modules`).
5. **Classificação de evidências**: CONFIRMADO · INFERIDO · NÃO VERIFICADO · CONTRADITÓRIO · NÃO APLICÁVEL, como pedido. Referências no formato `caminho:linha-inicial-linha-final`, relativas à raiz e válidas para o commit `349a859`.
6. **Documentação × implementação**: o `README.md`, o `CLAUDE.md` e o `ENUNCIADO.md` foram tratados como fontes a confrontar com o código, nunca como verdade.

Ambiente da análise (para reprodutibilidade): shell Linux (Ubuntu 22.04, kernel 6.8) com Node `v22.23.5`, npm `10.9.9` e `tsc` global disponíveis. Esses binários **não** são do projeto e não foram usados contra ele.

## 3. Verificação das entradas do Passo 1

| Verificação | Resultado | Classificação |
|---|---|---|
| Os 7 documentos esperados existem em `docs/requirements/` | Sim (01..07), versionados no commit `349a859` | CONFIRMADO |
| Totais declarados | 76 requisitos (70 explícitos + 6 derivados), 62 critérios de aceite, 37 questões, 10 decisões pendentes, 6 premissas, 23 riscos — coerentes entre 02, 04, 05, 06 e 07 | CONFIRMADO |
| Referências cruzadas | 208 identificadores distintos citados (RF/RN/RA/RT/RO/RG/RE/RNF/CA/Q/DP/R); todos têm definição nos documentos | CONFIRMADO (varredura por script) |
| Mapeamento G1–G10 → catálogo | G1→RT-01, G2→RT-02, G3→RT-03, G4→RA-01, G5→RA-02, G6→RA-03, G7→RA-04, G8→RA-05, G9→RA-06, G10→RT-04 | CONFIRMADO |
| Fidelidade ao brief | As citações de G1–G10, critérios e fluxo do avaliador (11 passos) conferem com `ENUNCIADO.md:97-108` e `:194-259` | CONFIRMADO |
| Pendências herdadas | Três perguntas aguardam o Igor e **não foram decididas aqui**: (1) "nove passos" × 11 passos do fluxo ([Q-01](../requirements/06-open-questions.md#q-01)); (2) aprovação dos 6 requisitos derivados RO-08..RO-12 e RNF-03; (3) WSL ou Windows como ambiente de desenvolvimento ([Q-27](../requirements/06-open-questions.md#q-27)) | Pendente |

Conclusão: as entradas são consistentes e utilizáveis. Os identificadores do Passo 1 foram preservados em todos os documentos desta etapa.

## 4. Estrutura do repositório (visão geral)

```text
.
├── ENUNCIADO.md          brief do desafio (280 linhas)
├── README.md             instruções para humanos (99 linhas) — 6 passos, 3 terminais
├── CLAUDE.md             instruções para agentes (114 linhas) — contém erros (ver 12)
├── docker-compose.yml    só o Postgres 16
├── api/                  Express + Prisma + worker (package.json próprio, lockfile próprio)
│   ├── prisma/           schema, 4 migrations, seed
│   ├── src/              main, config, domain, http, services, repositories, integrations, jobs, utils
│   └── test/integration/ 2 suítes que exigem banco
├── web/                  React 19 + Vite 8 (package.json e lockfile próprios)
├── blackbox/             suíte caixa-preta da API (vitest; lockfile próprio)
├── kit-gates/            kit que testa os gates (bash + 19 violações-modelo)
└── docs/requirements/    Passo 1
```

Não há `package.json` na raiz, nem workspaces, CI (`.github/`), lint, formatador, hooks, `AGENTS.md`, `.nvmrc`, `.npmrc` ou Dockerfile. Detalhe por componente em [02](02-component-inventory.md).

## 5. Principais descobertas

1. **Arquitetura em camadas parcialmente respeitada** ([04](04-architecture-as-is.md)): monólito Express com rotas → serviços → repositórios → Prisma, mas as rotas falam com repositórios e com o Prisma (G4), os serviços conhecem o HTTP (G6), uma rota usa o SDK da OpenAI (G7) e o worker ignora as camadas e cria o próprio `PrismaClient`.
2. **Nenhuma das dez invariantes tem enforcement** ([10](10-mandatory-gates-assessment.md)). Das dez, **8 estão NÃO CONFORMES** com evidência estática (G2, G4, G5, G6, G7, G8, G9, G10) e **2 NÃO VERIFICADAS** (G1, G3), por falta de dependências instaladas. Nenhuma está comprovadamente conforme.
3. **O Balcão "acha que é a única cópia"** ([08](08-isolation-assessment.md)): portas 4000, 5173 (com `strictPort`) e 5432 fixas; CORS fixo em `http://localhost:5173`; URL da API fixa em três pontos do front; pasta de anexos `/tmp/balcao/uploads`; banco `balcao` com credenciais fixas; nenhum nome de projeto Docker.
4. **Seed não idempotente** (`api/prisma/seed.ts:7-75` usa `create` com e-mail único): a segunda execução falha com violação de unicidade — **INFERIDO** do código e coerente com o próprio README (`README.md:96`).
5. **Documentação para agentes mente** ([12](12-agent-governance-assessment.md)): o `CLAUDE.md` manda rodar `npm run migrate` (não existe), descreve pastas que não existem (`controllers/`, `middlewares/` na raiz de `src`, `tests/`, `web/src/store/`), proíbe testes em `src/` (contrariando o código e o brief), manda usar `any` e axios.
6. **Dependências mortas** declaradas: `lodash` (api) e `axios` (web); arquivo morto `api/src/utils/legacy-sla.ts`; exports mortos ([06](06-dependency-analysis.md)).
7. **Um ciclo de import** confirmado: `ticket-service.ts` ↔ `notification-service.ts`.
8. **Lockfiles íntegros e consistentes** ([07](07-operational-assessment.md)): v3, sem divergência entre manifesto e lock, todas as entradas com `resolved` e `integrity`, binários nativos de todas as plataformas registrados — condição favorável para `npm ci`.
9. **O `kit-gates/` é seguro e autocontido** ([09](09-quality-and-kit-gates-assessment.md)), mas exige `git status` limpo, Bash com LF, npm e dependências instaladas; hoje nada disso é garantido pelo repositório.
10. **Testes**: 33 casos unitários (4 arquivos), 7 de integração (2 arquivos), 51 caixa-preta (8 arquivos); front sem testes; worker coberto só pela caixa-preta ([13](13-test-strategy-assessment.md)).

## 6. Limitações da investigação

| Limitação | Efeito | Onde tratar |
|---|---|---|
| Sem dependências instaladas e sem permissão para instalá-las | G1 (tipos) e G3 (testes) não executados; versões instaladas não verificadas; comportamento real de ferramentas (knip, ESLint etc.) não observado | Passo 4 (baseline operacional) |
| Serviços não iniciados (Docker, API, worker, front) | Sequência de subida, falha da seed na 2ª execução e conflitos entre cópias **inferidos**, não observados | Passo 4 / validação de isolamento |
| Configuração global do Git no Windows invisível | Comportamento de `autocrlf` não verificado | Decisão DP-09 / pergunta Q-27 |
| Repositório base upstream não consultado | PR-01 (suíte caixa-preta idêntica à do repositório base) apenas **INFERIDA**: o commit `e515681` é do autor do repositório base e nunca foi alterado | Passo 4 |
| Grafo de imports por regex | Não cobre `require`, aliases ou imports gerados; suficiente para o código atual (sem aliases) | Ferramentas do Passo 3/10 |

## 7. Integridade (estado inicial)

Estado inicial registrado acima: `HEAD=349a859`, árvore limpa, sem arquivos ignorados. A comparação com o estado final está no relatório de encerramento e na seção 10 de [14](14-gap-analysis.md#10-integridade-do-repositório).
