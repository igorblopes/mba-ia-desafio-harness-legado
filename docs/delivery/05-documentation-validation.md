# 05 — Validação da documentação contra a implementação

> Passo 18, 2026-12-03. Ambiente: container Linux (Ubuntu 24.04.5), Node 22.23.5, npm 10.9.9, Docker 29.9.3, Compose v5.7.1. Revisão: `11c9c48` para o comportamento (nenhum código, configuração de gate, script ou lockfile mudou no Passo 18) e `11c9c48` + documentação do Passo 18, commitada só num clone local, para o kit, os testes do executor e os links. Evidências: [06](06-evidence-index.md).

## 1. Exemplos de violação (README §7)

Cada exemplo aplicado exatamente como o README manda (`cp …modelo …` a partir da raiz), num clone limpo com `git status` vazio antes e depois (EVD-P18-030).

| Exemplo | Regra | Arquivo criado | Código | Linha da regra | Restauração | Código depois |
|---|---|---|---|---|---|---|
| `B1-a-url-fixa-no-front` | B1 | `web/src/api/relatorio-url.ts` | 1 | `B1 web/src/api/relatorio-url.ts` | `rm` do arquivo | 0 |
| `B1-b-pasta-fixa-no-servico` | B1 | `api/src/services/espelho-anexos.ts` | 1 | `B1 api/src/services/espelho-anexos.ts` | `rm` | 0 |
| `B2-a-job-com-prisma` | B2 | `api/src/jobs/contagem-falhas.ts` | 1 | `B2 api/src/jobs/contagem-falhas.ts` | `rm` | 0 |
| `B2-b-servico-com-repositorio-concreto` | B2 | `api/src/services/relatorio-service.ts` | 1 | `B2 api/src/services/relatorio-service.ts` | `rm` | 0 |
| `B3-a-fetch-na-pagina` | B3 | `web/src/pages/ExportarPage.tsx` | 1 | `B3 web/src/pages/ExportarPage.tsx` | `rm` | 0 |
| `B3-b-sessao-no-componente` | B3 | `web/src/components/Sessao.tsx` | 1 | `B3 web/src/components/Sessao.tsx` | `rm` | 0 |

Em todos os seis aparece também `G10 <mesmo arquivo>`, porque o arquivo novo não é importado por ninguém. O README §7 avisa disso e diz que o que prova a regra própria é a linha `B<n>`.

## 2. Quick Start (README §2)

Executado num clone novo do fork em `11c9c48`, sem `node_modules`, `.env` nem `.balcao/` (EVD-P18-010..013).

| Passo do README | Resultado observado | Divergência |
|---|---|---|
| Pré-requisitos (§2.1) | Node 22.23.5 ≥ 22.12, Docker e Compose acessíveis; a subida confere e passou | — |
| `npm run up` (§2.3) | `npm ci` nos 3 pacotes, lockfiles intactos; Postgres próprio; migrações; seed 6 criados; READY em 37,4 s | Aviso do hook `100644` (documentado no topo do README e em §5.4) |
| Saída (§2.4) | Mesmos blocos e campos do exemplo sanitizado (instância, Front, API, Banco, Anexos, Docker, PIDs, contas, logs) | Só portas, ids e caminho mudam, como o README diz |
| `npm run up` de novo | READY em 8,6 s, seed 0 criados | — |
| `npm run status` | READY com os 4 componentes | — |
| Contas (§2.6) | `admin@balcao.dev`, `atendente@balcao.dev`, `cliente@balcao.dev`: 200 com os papéis `admin`, `agent`, `customer`; senha errada 401 | — |
| `npm run gates` (§2.7) | APROVADO, 13/13, código 0, 8,4 s | — |
| `npm run down` (§2.8) | Processos e container parados; volume preservado | — |

## 3. Duas cópias (README §4.2)

Guia executado com `git worktree add ../copia-b` (EVD-P18-070, EVD-P18-071). Todas as linhas da tabela "resultado observado" do README §4.2 foram conferidas: portas diferentes (A 25795/23985/20175, B 27977/28427/20876), chamado `Fatura em dobro, urgente` triado `billing`/`urgent` em A, id de A dá 404 em B, anexo 1 em A e 0 em B, token de A dá 401 em B, gates 0/0, violação B2 só em A dá 1/0, restauração 0, `down` de A com B respondendo 200, `up` de A com dados preservados, as duas derrubadas com volumes preservados.

## 4. Comandos

| Comando documentado | Onde | Resultado | Evidência |
|---|---|---|---|
| `npm run up` / `status` / `down` | README §2, `context/operacao.md` | conforme o documentado | EVD-P18-010..012, 070 |
| `npm run gates` | README §2.7, `AGENTS.md` | código 0, 13/13 | EVD-P18-020 |
| `npm run gates -- --list` | README §5.3 | 13 regras, 11 unidades | EVD-P18-021 |
| `cp harness/violacoes/…` + `rm` | README §7 | ver §1 | EVD-P18-030 |
| Comandos do Fluxo 7 (`printf …`, `git add`, `git commit`) | README §5.4, delivery/03 | **commit passa** com o modo versionado `100644`; bloqueado só com `+x` | EVD-P18-040 |
| `git grep -n -E "eslint-disable|@ts-ignore|…" -- api/src web/src` | delivery/03 passo 8 | nada (exit 1) | EVD-P18-050 |
| `wc -l AGENTS.md` | delivery/03 passo 10 | 53 | EVD-P18-050 |
| `git show --stat <hash>` (registro de incidentes) | README §10 | 9/9 hashes existem e tocam o harness | EVD-P18-050 |
| `ls -d api/src/config …` (pastas fixas) | delivery/03 passo 11 | todas existem | EVD-P18-050 |
| `node harness/validation/check-docs.mjs` | `AGENTS.md`, `context/governanca.md` | 10 arquivos, 166 links, 420 caminhos, 123 comandos; `AGENTS.md` 53 linhas; 0 problemas | EVD-P18-062 |
| `bash kit-gates/verificar.sh . "npm run gates"` | README §5.2 | 19/19 barradas, linha de base aprovada, `git status` limpo depois (2 min 38 s) | EVD-P18-090 |
| `npm run test:gates` | README §11 | 80/80, 0 falhas (34 s) | EVD-P18-091 |
| `npm run test:isolation:adversarial` | README §11 | 35 PASS, 2 NOT RUN, 15 min | EVD-P18-082 |
| `npm run test:isolation:adversarial -- --only ISO-ADV-ART-001` | isolation-validation/03 | FAIL de pré-condição (documentado como ressalva) | EVD-P18-081 |

Não reexecutados no Passo 18 (resultado do Passo 17 sobre o mesmo código, `11c9c48` = `c77b700` + P17): `test:mandatory` 131/131, `test:custom` 68/68, `test:adversarial` 72/72, `test:env` 29/29, `test:isolation` 26, `test:regression` 638/639 com 1 XFAIL preexistente, caixa-preta 51/51 nas duas cópias. O README marca a origem de cada número.

## 5. Links

Verificador de links relativos e âncoras (todo `[texto](caminho#âncora)` que não é `http`/`mailto`; âncoras calculadas como o GitHub calcula, inclusive `<a id>`), sobre todos os `.md` do repositório.

| Momento | Arquivos | Links | Inválidos | Evidência |
|---|---|---|---|---|
| Antes (`11c9c48`) | 257 | 1 696 | 0 | EVD-P18-060 |
| Depois (`11c9c48` + P18) | 266 | 1 945 | 0 (1 quebrado pela reescrita do README, `gates/custom/06` → `README.md#gates-próprios`, corrigido antes da medição final) | EVD-P18-061 |

Links externos (repositório base, enunciado) não foram verificados por rede; são os mesmos do `ENUNCIADO.md`.

## 6. Regressões

Nenhuma configuração de gate, código, script ou lockfile foi alterado no Passo 18 (EVD-P18-092). Mesmo assim, o kit e os testes do executor foram rodados de novo na revisão candidata `ef2e3a0` (commit local, não publicado), porque a documentação muda a árvore e o kit exige árvore limpa. Depois dessas execuções só mudaram as células de resultado deste documento e do índice de evidências (texto, nenhum arquivo analisado pelos gates em `api/`/`web/`).

| Verificação | Revisão | Resultado | Evidência |
|---|---|---|---|
| `bash kit-gates/verificar.sh . "npm run gates"` | `11c9c48` + P18 (commit local) | 19/19 barradas, linha de base aprovada, `git status` limpo depois (2 min 38 s) | EVD-P18-090 |
| `npm run test:gates` | idem | 80/80, 0 falhas (34 s) | EVD-P18-091 |
| `npm run gates` | idem | APROVADO 13/13, código 0 | EVD-P18-090 |
| `npm run test:isolation:adversarial` (com `/tmp/balcao` preexistente) | `11c9c48` | 35 PASS, 0 FAIL, 2 NOT RUN; ART-001 PASS → INC-015 CLOSED | EVD-P18-082 |

## 7. Segurança

Busca nos arquivos alterados ou criados no Passo 18 por `sk-`, `ghp_`, `github_pat_`, `AKIA`, `BEGIN .* PRIVATE KEY`, `JWT_SECRET=` com valor, `OPENAI_API_KEY=` com valor, endereços de e-mail fora de `@balcao.dev`/`@example` e caminhos de máquina pessoal (`/home/`, `/Users/`, `C:\`): nada encontrado (as ocorrências de `sk-` eram partes de palavras, como `risk-register`). As únicas credenciais documentadas são as contas públicas de desenvolvimento do enunciado e o usuário/senha `balcao` do Postgres local do `docker-compose.yml`.

## 8. Auditoria das afirmações do README

| Afirmação | Conferida em |
|---|---|
| "Implementado e validado (Linux)" para subida, isolamento e gates | §2, §3, §6 deste documento |
| Hook **não** atende ao Fluxo 7 nesta revisão | EVD-P18-040 |
| 15 incidentes, 14 com prevenção commitada; abertos INC-010 e INC-006 | `docs/incidentes.md` tabela §3 + EVD-P18-050 (hashes) |
| Números de testes com a origem (P17 ou P18) | §4 e §6 |
| Windows/WSL, macOS e Docker Desktop não validados | ISO-ADV-ENV-001/002 NOT RUN; nenhuma execução fora de Linux |
| `blackbox/` sem proteção mecânica | GAP-030, Q-P14-02 |

Nenhuma afirmação do README depende de execução que não esteja nesta tabela ou no índice de evidências.
