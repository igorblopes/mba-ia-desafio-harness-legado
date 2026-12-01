# 02 — Inventário do Ambiente (Environment Inventory)

> Passo 4 · 2026-12-01. Evidência principal: EVD-BASE-006 (`EVD-env.txt`).

## 1. Ambientes envolvidos

A baseline usou **três ambientes**, com papéis separados. Isso é uma limitação relevante e está registrada em [09](09-known-failures.md) (BASE-FAIL-010).

| Ambiente | Onde | Papel nesta etapa | Rede |
|---|---|---|---|
| **A — Máquina do Igor** | Windows (`desktop-rounugo`, x64), pasta `D:\Projetos\Fullcycle\mba-ia-desafio-harness-legado` | Repositório oficial de trabalho. Só operações Git não destrutivas, `git remote add upstream`, `git bundle` e gravação de `docs/baseline/` | — |
| **A' — VM Linux de acesso à pasta** | Ubuntu 22.04 na máquina do Igor, pasta montada | Ferramenta usada para ler e escrever na pasta acima | **Sem rede** (npm, GitHub e Docker Hub inacessíveis) |
| **B — Container descartável de execução** | Ubuntu 24.04.5 LTS, x86_64, 4 CPUs, 16 GB | Clone do repositório (via `git bundle` do HEAD `7868619`) onde rodaram instalação, subida, testes, build e kit | npm registry e Docker Hub acessíveis |

Justificativa: o Passo 4 manda estabelecer a baseline "em um ambiente descartável e separado" quando a execução pode interferir em outros recursos, e proíbe alterar alterações locais do usuário. Rodar `npm ci` e o kit dentro da pasta do Windows a partir da VM Linux gravaria `node_modules` com binários nativos de Linux (esbuild, rolldown, Prisma engines) na pasta do Igor. O container B reproduz exatamente os bytes do commit analisado (índice LF, mesmos blobs).

**Não verificado:** ferramentas instaladas no Windows do Igor (Node, npm, Docker Desktop, WSL, Git Bash). Ver [Q-41](../requirements/06-open-questions.md#q-41).

## 2. Ferramentas do ambiente de execução (B)

| Ferramenta | Versão requerida | Versão encontrada | Compatibilidade | Evidência |
|---|---|---|---|---|
| Sistema operacional | Linux ou macOS para o kit (`kit-gates/README.md:20`) | Linux 6.18 x86_64, Ubuntu 24.04.5 | Compatível | EVD-BASE-006 |
| Bash | Bash com LF (kit) | 5.2.21 | Compatível | idem |
| Git | não especificada | 2.43.0 | Compatível | idem |
| Node.js | `engines: >=22` nos 3 pacotes; mínimo efetivo ≥ 22.12 (vitest 5, vite 8 — [discovery/07 §5.3](../discovery/07-operational-assessment.md)) | **22.23.5** | Compatível | idem; `npm ci` sem aviso `EBADENGINE` |
| npm | não especificada | **10.9.9** | Compatível (lockfile v3 aceito, `npm ci` não reescreveu o lock) | EVD-BASE-010..012 |
| Docker Engine | "Docker com `docker compose`" (README) | 29.9.3 | Compatível | EVD-BASE-006 |
| Docker Compose | idem | v5.7.1 | Compatível | idem |
| Imagem `postgres:16` | tag `16`, sem digest | `sha256:ce81150802644ddfac1db4da9e63be6f2a3818aa6ee98a7a28838aeea65dc37a` | Compatível; **a tag pode mudar com o tempo** (R-47) | `docker pull` |
| `psql` (cliente local) | opcional | 16.15 | Não usado pelo projeto (os comandos do README usam `docker compose exec`) | — |
| Navegador | opcional (verificação do front) | Chromium do Playwright pré-instalado | Usado só para o cenário FB-24 | EVD-BASE-061 |
| `lsof` | citado no README (problemas comuns) | presente | Não usado | — |

## 3. Ferramentas da VM A' (referência)

| Ferramenta | Versão | Observação |
|---|---|---|
| Git | 2.34.1 | Usado com `-c safe.directory=<pasta>` por comando (nenhuma config global alterada) |
| Node / npm | 22.23.5 / 10.9.9 | Não usados para instalar (sem rede) |
| Docker | ausente | — |

## 4. Classificação

| Ferramenta | Classe |
|---|---|
| Node ≥ 22.12, npm, Docker + Compose, Git | Obrigatória · disponível (B) |
| Bash com LF | Obrigatória para o kit · disponível (B); **no Windows, compatibilidade não verificada** |
| Navegador | Opcional · disponível |
| `lsof`, `kill`, `sudo service` | Opcional (troubleshooting do README) · não usada |
| Linter, formatador, knip, dependency-cruiser | **Ausentes no projeto** (não instaladas: pertencem aos Passos 7–8) |

## 5. Portas e recursos antes da execução (B)

| Recurso | Estado | Evidência |
|---|---|---|
| Portas 4000, 5173, 5432, 3000 | livres (escutando só 2024, 40609, 45569, do próprio container) | EVD-BASE-040 |
| Containers / volumes Docker | nenhum | `docker ps -a`, `docker volume ls` |
| `/tmp/balcao` | inexistente | `ls` |

Nenhuma variável de ambiente, token ou segredo foi listado neste inventário.
