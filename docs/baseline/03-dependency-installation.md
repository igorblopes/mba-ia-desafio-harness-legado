# 03 — Instalação das Dependências (Dependency Installation)

> Passo 4 · 2026-12-01 · commit analisado `7868619` (código idêntico a `e515681`) · ambiente B ([02](02-environment-inventory.md)).

## 1. Estrutura de dependências

Não há `package.json` na raiz, workspaces, `.npmrc`, `.nvmrc`, `.node-version`, `.tool-versions` nem campo `packageManager`. São **três instalações independentes**: `api/`, `web/`, `blackbox/` (confirma [discovery/07 §5](../discovery/07-operational-assessment.md)).

## 2. Inventário de manifests e lockfiles

Hashes calculados antes de qualquer instalação (EVD-BASE-007). `git hash-object` = blob do índice (LF); o mesmo blob existe em `e515681` e em `7868619`.

| Arquivo | lockfileVersion | Estado no Git | `git hash-object` | SHA-256 (conteúdo LF) |
|---|---|---|---|---|
| `api/package.json` | — | rastreado, limpo | `61d8fc09ac129f87a0c26b5cfd7f14114e033849` | `b110579f…8af4e8` |
| `api/package-lock.json` | 3 | rastreado, limpo | `284011a1791c441e80c3a2f5621caf9764d4f526` | `435aaae4…20c0ff0` |
| `web/package.json` | — | rastreado, limpo | `af450481d1a45de06369cad078e41536aec782c6` | `cd52e701…e44080a` |
| `web/package-lock.json` | 3 | rastreado, limpo | `57fdc5eb0c8c5b5d8a302343108c629b59189da5` | `9cf94fe5…bc0af6d6` |
| `blackbox/package.json` | — | rastreado, limpo | `baa0c7484687740d8f98a5c53084c27348d6a132` | `2d6d332f…8c9ab9` |
| `blackbox/package-lock.json` | 3 | rastreado, limpo | `f2cc36007f4741ef104bdb180a761404bec01397` | `e921639e…d49ab9` |

Não havia alterações preexistentes em lockfiles (`git status` limpo na máquina do Igor e no clone).

## 3. Procedimento escolhido

```bash
cd api && npm ci
cd web && npm ci
cd blackbox && npm ci
```

Justificativa:

- O README manda `npm install` (`README.md:27,46,88`) e o `CLAUDE.md` manda "sempre" `npm install`; o brief avisa que isso pode reescrever o lockfile (`ENUNCIADO.md:273`). `npm ci` instala exatamente o lock e falha em vez de reescrevê-lo — decisão já proposta em [ADR-007](../architecture/adr/ADR-007-instalacao-reproduzivel-e-lockfiles.md).
- Pré-condições verificadas: lock v3 coerente com o manifesto, `resolved` e `integrity` em todas as entradas ([discovery/07 §5.1](../discovery/07-operational-assessment.md)); sem `.npmrc`; sem workspaces.
- Scripts de lifecycle esperados: `postinstall` de `@prisma/client`/`prisma`/`@prisma/engines` (gera o cliente Prisma) e `esbuild`. Efeito colateral: `npm ci` apaga e recria `node_modules` (não havia nenhum).
- Nenhuma opção extra (`--force`, `--legacy-peer-deps`, `--ignore-scripts`) foi usada.

**Desvio do README:** substituir `npm install` por `npm ci` é uma decisão desta etapa (alinhada à ADR-007), não do repositório original.

## 4. Resultados

| ID | Diretório | Comando | Node / npm | Início → fim (UTC) | Código | Resultado | Status |
|---|---|---|---|---|---|---|---|
| EVD-BASE-010 | `api/` | `npm ci` | 22.23.5 / 10.9.9 | 22:02:01 → 22:02:12 | 0 | 185 pacotes; cliente Prisma gerado em `node_modules/.prisma/client` | **PASS** |
| EVD-BASE-011 | `web/` | `npm ci` | idem | 22:02:12 → 22:02:14 | 0 | 56 pacotes | **PASS** |
| EVD-BASE-012 | `blackbox/` | `npm ci` | idem | 22:02:14 → 22:02:15 | 0 | 37 pacotes | **PASS** |

Avisos (não são falhas de instalação; registrados sem alterar dependências — BASE-FAIL-006):

| Pacote | Relatórios do `npm audit` | Pacotes citados |
|---|---|---|
| `api` | 9 (1 moderada, 8 altas) | `@prisma/config`, `body-parser`, `deepmerge-ts`, `effect`, `multer`, `prisma`, `qs`, `vite`, `zod` |
| `web` | 4 (altas) | `follow-redirects`, `react-router`, `react-router-dom`, `vite` |
| `blackbox` | 1 (alta) | `vite` |

Também apareceu o aviso de nova versão maior do npm (12.2.3). Nenhum `npm audit fix` ou atualização foi executado.

Instalação **no Windows do Igor: NOT RUN** (ver [02 §1](02-environment-inventory.md) e Q-41).

## 5. Integridade após a instalação

| Lockfile | Hash inicial | Hash após `npm ci` | Hash no fim da etapa (após kit e testes) | Alterado | Status |
|---|---|---|---|---|---|
| `api/package-lock.json` | `284011a1…` | `284011a1…` | `284011a1…` | Não | PASS |
| `web/package-lock.json` | `57fdc5eb…` | `57fdc5eb…` | `57fdc5eb…` | Não | PASS |
| `blackbox/package-lock.json` | `f2cc3600…` | `f2cc3600…` | `f2cc3600…` | Não | PASS |
| 3 × `package.json` | ver §2 | iguais | iguais (o kit altera `api/package.json` em G10-b e restaura com `git checkout`) | Não | PASS |

Comprovação: `diff` dos arquivos de hash antes/depois sem diferença; `git status --porcelain` vazio e `git diff --stat HEAD` vazio no clone (EVD-BASE-013). Nada a restaurar.

## 6. Pré-requisitos e procedimentos manuais

1. Node ≥ 22.12 e npm compatível com lockfile v3.
2. Acesso a `registry.npmjs.org`. O `postinstall` do Prisma 6.19 não precisou baixar engines de outro host neste ambiente (o pacote `@prisma/engines` trouxe o binário).
3. Rodar `npm ci` separadamente em cada uma das três pastas.
