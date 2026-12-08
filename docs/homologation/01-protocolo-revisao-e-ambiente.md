# 01 — Protocolo, revisão candidata e ambiente

## 1. Objetivo e estratégia

Provar que quem acabou de clonar o fork consegue instalar, subir, usar, verificar e derrubar o Balcão e o harness só com os arquivos versionados, os pré-requisitos do README e as instruções do repositório.

Estratégia:

1. Identificar a revisão candidata na pasta do mantenedor sem alterá-la.
2. Clonar o fork público (`git clone` real) em pastas novas, fora de qualquer árvore anterior, e conferir o estado antes de instalar.
3. Executar tudo como "avaliador": `env -i` com `HOME` vazio próprio por clone, `PATH` só com `node`/`npm`/`npx`, `git` e `docker` (sem `eslint`, `tsc` nem Playwright globais visíveis), cache npm próprio, apenas o proxy e a CA do ambiente (rede, recurso compartilhado autorizado). Script: `aval.sh` (pacote de evidências).
4. A primeira subida e a leitura das instruções foram feitas por uma **sessão nova de agente** (Claude Code, `claude -p`, `HOME` vazio, sem memória nem histórico), seguindo só o repositório.
5. Cada deficiência foi reproduzida, corrigida numa **origem Git local descartável** (revisão simulada), e a correção foi homologada em outro clone novo, com nova sessão independente. Nada foi commitado nem publicado no fork.

Critério de aceite: o do brief do Passo 19 (§10) e os critérios oficiais do [`ENUNCIADO.md`](../../ENUNCIADO.md). Reprovação, bloqueio ou não execução de verificação obrigatória impede a aprovação integral (fail-closed).

Preservação das evidências: cada etapa grava um arquivo `HOM-*` com comando, saída e código de saída, antes de qualquer correção; tentativas malsucedidas foram mantidas.

## 2. Requisitos oficiais × procedimento

Os **nove passos eliminatórios** são os passos 1–9 do "Fluxo do avaliador" do enunciado (que tem 11 passos; 10 e 11 conferem documentação e pastas). Não confundir com o roteiro de 20 etapas usado para construir o harness.

| Requisito oficial | Procedimento de homologação | Resultado esperado | Evidência |
|---|---|---|---|
| Fluxo 1: clone, subida, subida repetida, login do cliente pela tela | Clone A do fork; `npm run up` (sessão independente); `npm run up` de novo; login das 3 contas pela tela | READY; 2ª sem duplicar; login | HOM-CLONE-A-001, HOM-START-A-001/003, HOM-FUNC-002 |
| Fluxo 2: segunda cópia com portas, banco e anexos diferentes | Clone B (outro clone real, mesmo nome de pasta `balcao`, outro caminho) com A no ar | Recursos diferentes | HOM-START-B-001 |
| Fluxo 3: chamado urgente triado em ≤ 15 s, anexo só em A, B não vê; B tria o próprio | Playwright nas telas de A e B | "Financeiro / prioridade Urgente" ≤ 15 s; separação | HOM-FUNC-002 |
| Fluxo 4: caixa-preta do repositório base contra as duas | Clone do base `e515681`, `npm ci`, `API_URL=… npm test` ×2 | 51/51 ×2 | HOM-FUNC-003 |
| Fluxo 5: gates passam; kit | `npm run gates`; `bash kit-gates/verificar.sh . "npm run gates"` | 0; 19/19 | HOM-ISO-GATES-001, HOM-KIT-001 |
| Fluxo 6: exemplos das regras próprias | README §7 (manual e `npm run gates:exemplos`) | `B<n>`, código 1, volta a 0 | HOM-GATE-003/004 |
| Fluxo 7: hook bloqueia erro de tipo e variável sem uso | Comandos literais do enunciado num clone novo após a subida | Dois commits bloqueados | HOM-HOOK-001 (dae63f3), HOM-HOOK-002 e HOM-REV-005 (simuladas) |
| Fluxo 8: sem supressões, sem exclusões | `git grep` do enunciado | Nada | HOM-DOC-001 |
| Fluxo 9: derrubar uma cópia não afeta a outra; subir de novo | `npm run down` em B e depois em A, com a outra atendendo | Outra responde e funciona | HOM-STOP-001/002 |
| Fluxo 10: `AGENTS.md` ≤ 60, `CLAUDE.md`, comandos e caminhos, hashes dos incidentes, seções do README | `wc`, `check-docs`, `git show --stat` | Conforme | HOM-DOC-001/002 |
| Fluxo 11: pastas fixas | `ls -d` do enunciado | Todas existem | HOM-DOC-001 |
| Entregável: fork público, tudo na `main` | `git ls-remote` | `main` = candidata | HOM-CLONE-A-001 |

## 3. Revisão candidata

| Informação | Valor observado |
|---|---|
| Repositório de origem | `https://github.com/igorblopes/mba-ia-desafio-harness-legado` (fork público) |
| Tipo de clonagem | **Remota comprovada** (GitHub, HTTPS) para A, B e C; local `--no-local` de origem descartável para D e E (revisões simuladas) |
| Branch | `main` (`git ls-remote`: `HEAD` e `refs/heads/main` = `dae63f3`) |
| Commit avaliado | `dae63f3b11e5c97da1b38ef4b2863df6dd2f2333` ("Elaboração da documentacao") |
| Relação com o Passo 18 | `dae63f3` = `11c9c48` + exatamente os 22 arquivos do pacote do Passo 18 (0 diferenças, HOM-REV-001) |
| Pasta do mantenedor | `main` em `dae63f3`, `git status` vazio, nenhuma alteração sem commit (HOM-REV-000); nada dela foi copiado para os clones |
| README, configurações, instruções, manifests, lockfiles | Os de `dae63f3`; hashes Git dos 4 lockfiles e 4 manifests registrados antes da instalação (HOM-CLONE-A-001) |
| Revisões simuladas (não publicadas) | `9358e67` = `dae63f3` + só o bit `+x` do hook; `81aa9f8` = `9358e67` + correções do Passo 19 (README §2.1/§2.6 e REG-FUNC-008) |

Como Q-P18-01 já foi resolvida (o mantenedor commitou o Passo 18 em `dae63f3`), não havia alteração local fora da revisão. A única mudança necessária que não está versionada é o bit de execução do hook (ACT-017).

## 4. Ambiente de homologação

| Item | Valor |
|---|---|
| Tipo | Container Linux efêmero na nuvem, **independente da máquina do mantenedor** (Windows). Não é uma máquina física nova nem comprova Windows/WSL ou macOS |
| SO / arquitetura | Ubuntu 24.04.5 LTS, kernel 6.18, x86_64; 4 vCPU, 16 GB RAM |
| Shell | bash 5.2 |
| Ferramentas | Node 22.23.5, npm 10.9.9, Git 2.43.0, Docker 29.9.3, Compose v5.7.1 |
| Estado do Docker antes | Nenhum container, volume, rede extra ou imagem (`postgres:16` foi baixada pela primeira subida) |
| Portas e processos antes | Nenhuma porta TCP ouvindo; nenhum processo `node`/`postgres` |
| `/tmp/balcao` antes | Não existia |
| Variáveis herdadas | Nenhuma `BALCAO_*`, `DATABASE_*`, `API_URL`, `VITE_*` no ambiente do avaliador (limpo por `env -i`) |
| Ferramentas globais presentes no host | `eslint`, `typescript`, `playwright` etc. instalados globalmente pelo container; **ocultos** do avaliador (PATH reduzido), para provar que o harness usa os locais |
| Rede | Saída por proxy com CA própria (registries npm e Docker Hub acessíveis; `cdn.playwright.dev` bloqueado) |
| Interrupção | O container foi reciclado entre 2026-12-03 e 2026-12-08 (processos perdidos, Docker parado); usado como cenário real de recuperação (doc 03 §6) |

## 5. Inventário externo e classificação

| Recurso | Classificação |
|---|---|
| Node, npm, Git, Docker, Compose | Pré-requisito documentado (README §2.1) |
| Registry npm, Docker Hub (`postgres:16`) | Dependência externa legítima, obtida pelos mecanismos suportados (`npm ci`, `docker compose`) |
| Proxy e CA do container | Recurso compartilhado autorizado (rede do ambiente) |
| Ferramentas npm globais do container | Recurso externo não relacionado; ocultado do avaliador |
| Playwright/Chromium da máquina | Pré-requisito opcional documentado; **a forma de torná-lo visível não estava documentada** (DEF-HOM-02) |
| Bit de execução do hook | **Dependência oculta** (DEF-HOM-04): existe só onde alguém aplicou `chmod +x` |
| Cache npm | Por clone, começando vazio no Clone B (doc 02) |

## 6. Pré-requisitos

| Pré-requisito | Documentado | Disponível | Versão observada | Status |
|---|---|---|---|---|
| Linux ou macOS | Sim (§2.1) | Sim | Ubuntu 24.04.5 | OK |
| Node ≥ 22.12 | Sim | Sim | 22.23.5 | OK |
| npm do Node 22 | Sim | Sim | 10.9.9 | OK (o aviso do npm sugerindo `npm install -g npm@12` foi ignorado, como o README manda) |
| Git com worktree | Sim | Sim | 2.43.0 | OK |
| Docker + Compose v2, sem sudo | Sim | Sim | 29.9.3 / v5.7.1 | OK |
| `ps` | Sim (citado) | Sim | procps-ng 4.0.4 | OK |
| Playwright + Chromium (opcional) | Sim, sem dizer como o Node o encontra | Instalado globalmente | 1.63 (global) | **Lacuna** (DEF-HOM-02); corrigida em `81aa9f8` |

Nenhuma ferramenta não documentada foi necessária para subir, rodar os gates, o kit ou os testes.
