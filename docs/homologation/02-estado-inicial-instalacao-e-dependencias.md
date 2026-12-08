# 02 — Estado inicial, instalação e dependências ocultas

## 1. Estado inicial dos clones (antes de qualquer instalação)

| Propriedade | Clone A | Clone B | Clone E (simulada) | Evidência |
|---|---|---|---|---|
| Origem | GitHub, `git clone` | GitHub, `git clone` | origem local descartável, `git clone --no-local` | HOM-CLONE-A/B/E-001 |
| Caminho | `…/workspace-a/balcao` | `…/workspace-b/balcao` (mesmo nome de pasta) | `…/workspace-e/copia-a` | idem |
| SHA | `dae63f3` | `dae63f3` | `81aa9f8` | idem |
| `git status --short` | vazio | vazio | vazio | idem |
| Arquivos versionados | 502 | 502 | 502 | idem |
| Não rastreados / ignorados presentes | nenhum / nenhum | nenhum / nenhum | nenhum / nenhum | idem |
| `node_modules`, `.env`, `.balcao/`, `dist/`, `*.pid`, `*.log` | ausentes | ausentes | ausentes | idem |
| `.git/objects/info/alternates` | ausente (objetos próprios) | ausente | ausente | idem |
| Inode da pasta | distinto de B | distinto de A | — | HOM-CLONE-B-001 |
| Fim de linha | 502 `w/lf` | idem | idem | HOM-CLONE-A-001 |
| Modo do hook | `100644` | `100644` | `100755` | idem |
| `core.hooksPath` | não definido | não definido | não definido | idem |

Nada foi copiado da pasta do mantenedor nem de outro clone (sem `cp -r`, sem `.env`, sem `node_modules`).

## 2. Instalação

O README manda só `npm run up`; a subida faz `npm ci` na raiz, em `api/` e em `web/` e gera o `api/.env`.

| Componente | Comando | Resultado observado | Exit code |
|---|---|---|---|
| Clone A (sessão independente) | `npm run up` | `npm ci` raiz 2,0 s, api 7,0 s, web 0,9 s; "lockfile preservado"; READY 30,4 s | 0 |
| Clone B (cache npm vazio, A no ar) | `npm run up` | raiz 2,6 s, api 6,9 s, web 0,9 s; cache 0 → 108 MB; READY 26,3 s | 0 |
| Clone C (Fluxo 7) | `npm run up` | READY 27,2 s | 0 |
| Clone E (sessão independente) | `npm run up` | READY 28,7 s | 0 |
| Base `e515681`, `blackbox/` | `npm ci` | instalado | 0 |
| Subida repetida (A) | `npm run up` | "instalação válida (carimbo confere com o lockfile)", sem reinstalar; READY 7,7 s | 0 |

## 3. Preservação dos manifests e lockfiles

Hashes Git antes da instalação (HOM-CLONE-A-001) e depois (HOM-INSTALL-001, HOM-START-B-001, HOM-STOP-003):

| Arquivo | Antes | Depois (A, B, C, D, E) | Alteração |
|---|---|---|---|
| `package-lock.json` | `4f75d146` | `4f75d146` | nenhuma |
| `api/package-lock.json` | `61db55f8` | `61db55f8` | nenhuma |
| `web/package-lock.json` | `9f2f7f18` | `9f2f7f18` | nenhuma |
| `blackbox/package-lock.json` | `f2cc3600` | `f2cc3600` | nenhuma |
| 4 `package.json` | `7bcb0613`, `643c90ee`, `299c331f`, `baa0c748` | iguais | nenhuma |

`git diff -- '*package-lock.json'` vazio em todos os clones no encerramento.

## 4. Configuração

Nenhum arquivo foi criado à mão. A subida gerou o `api/.env` a partir do `api/.env.example`, a identidade (`balcao-ebc894a5` em A, `balcao-cf22ae79` em B: mesmo nome de pasta, hashes de caminho diferentes), as portas (faixa 20000–32767) em `.balcao/instance.json`, o banco e a pasta de anexos por cópia. Nenhuma variável `BALCAO_*` foi definida.

## 5. Dependências ocultas investigadas

| Dependência | Origem | Documentada? | Necessária? | Tratamento |
|---|---|---|---|---|
| `node_modules` prévio | — | — | Não: clones sem `node_modules` instalaram sozinhos | Nenhum |
| Cache npm aquecido | `~/.npm` do host | — | Não: Clone B com cache vazio próprio instalou | Nenhum |
| `api/.env` | Ignorado pelo Git | Sim (gerado) | Gerado pela subida | Nenhum |
| `eslint`, `tsc`, `knip`, `depcruise`, `vitest` globais | Container | README diz que vêm dos lockfiles | Não: `PATH` do avaliador sem eles; o executor resolve os locais (`tsc-api … typescript@5.9.3, api/node_modules`) | Nenhum |
| Postgres ou banco prévio | — | — | Não: Docker vazio; imagem baixada; banco migrado e semeado do zero | Nenhum |
| `/tmp/balcao` | Subida manual | Sim | Não existia; não foi criada | Nenhum |
| Bit de execução do hook | Só em cópias onde alguém fez `chmod +x` | Sim, como pendência (ACT-017) | **Sim** (Fluxo 7) | **HD-01 / DEF-HOM-04**: correção = versionar `100755`; validada na revisão simulada |
| Playwright visível ao Node | Instalação global do container | Parcial: "os já instalados na máquina" | Só para a camada opcional de navegador | **HD-02 / DEF-HOM-02**: README passa a dizer onde o pacote precisa estar; validado (5/5) |
| `PLAYWRIGHT_BROWSERS_PATH` | Container (navegadores em `/opt/pw-browsers`) | Não (específico desta máquina) | Só porque o download de navegador é bloqueado pela rede deste ambiente | ENVIRONMENT_LIMITATION (doc 07) |
| Credenciais de registry, `.npmrc`, configuração global do Git | — | — | Não (`HOME` vazio) | Nenhum |

## 6. Catálogo de dependências ocultas confirmadas

| ID | Dependência | Origem | Impacto | Causa | Correção | Evidência anterior | Evidência posterior | Status |
|---|---|---|---|---|---|---|---|---|
| HD-01 | Bit de execução de `.githooks/pre-commit` | Árvore de quem aplicou `chmod +x` (no Windows o Git não registra o modo) | **Impeditivo**: Fluxo 7 reprova | Arquivo criado no Windows e versionado `100644` (INC-010) | `git update-index --chmod=+x .githooks/pre-commit` + commit (ACT-017) | HOM-HOOK-001 | HOM-HOOK-002, HOM-REV-005 | Corrigida e revalidada **só em revisão simulada**; pendente de commit no fork |
| HD-02 | Pacote `playwright` resolvível pelo Node | Instalação global do container | Camada opcional de navegador `NOT RUN` | README não dizia de onde o pacote é carregado (raiz, pasta atual ou `HOME`) | README §2.1 | `regression-full/09-frontend.log` (NOT RUN) | HOM-FUNC-004, HOM-REV-005 (5/5) | Corrigida e revalidada em revisão simulada; arquivo entregue sem commit |

Por que as validações anteriores não pegaram: HD-01 já era conhecida (INC-010) e dependia de decisão; HD-02 não aparecia porque os passos anteriores rodavam com o `HOME` e o ambiente do autor, onde o pacote era encontrado; só um ambiente de avaliador reduzido (`HOME` vazio) expôs a lacuna.
