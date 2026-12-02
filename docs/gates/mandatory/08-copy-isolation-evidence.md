# 08 — Isolamento entre Cópias e Reprodutibilidade

> Script de validação executado no container (Linux), evidências em `passo-8/evidencias/copias/` (resumo em `00-resumo.txt`). Isolamento do executor em si: [gates/06](../06-copy-isolation-evidence.md) (Passo 7, mantido pelos testes EXEC-02x de `npm run test:gates`).

## 1. Montagem

| Item | Cópia A | Cópia B |
|---|---|---|
| Origem | clone candidato (base `5f375e6` + alterações do Passo 8) | `git worktree add ../copia-b` a partir de A (mesmo repositório Git, outra pasta) |
| Dependências | `npm ci` na raiz, `api/` e `web/` (rede real) | `npm ci` próprio nas três pastas |
| Identidade impressa | `copia-a-4a1ab4ed` | `copia-b-5912acc0` |
| Temporários | `/tmp/balcao-gates-copia-a-4a1ab4ed-*` | `/tmp/balcao-gates-copia-b-5912acc0-*` |
| Versões resolvidas | eslint 10.16.0, typescript-eslint 8.74.0, dependency-cruiser 18.9.0, knip 6.50.0, typescript 5.9.3 (raiz, api, web), vitest 5.0.3 | idênticas, cada uma do próprio `node_modules` |

Worktree foi escolhido de propósito: as duas cópias compartilham o mesmo `.git`, o caso mais propenso a vazamento.

## 2. Cenários

| Cenário | Cópia A | Cópia B | Evidência | Status |
|---|---|---|---|---|
| Linha de base | código 1, 55 linhas | código 1, 55 linhas; listas idênticas | `01-*-base.*` | OK |
| Violação só em A (G4: `api/src/http/so-na-a.ts` importando `@prisma/client`) | novas: `G4 api/src/http/so-na-a.ts`, `G10 api/src/http/so-na-a.ts` | lista **igual** à base | `02-*` | OK |
| A restaurada | lista igual à base, `git status` limpo | — | `03-*` | OK |
| Violação só em B (`web/src/so-na-b.ts`: import de `api/`, `import.meta.env`) | lista **igual** à base | novas: `G5`, `G8`, `G10 web/src/so-na-b.ts` | `04-*` | OK |
| B restaurada | — | lista igual à base, `git status` limpo | `05-*` | OK |
| **Concorrente** (as duas ao mesmo tempo, 10,3 s; violações diferentes em cada uma) | nova só `G10 api/src/services/orfao-concorrente-a.ts`; nenhuma menção a arquivos de B | novas só `G9`/`G10 web/src/ciclo-conc-{1,2}.ts`; nenhuma menção a arquivos de A | `06-*` | OK |
| Restauração final | `git status` limpo, lockfiles sem diff | idem | `00-resumo.txt` | OK |
| Temporários | removidos (`balcao-gates-*` remanescentes: 0) | idem | `00-resumo.txt` | OK |

Por que funciona: o executor resolve a raiz pela localização do próprio `run.mjs` e cada unidade usa o binário do `node_modules` **da cópia** (com `realpath` conferido dentro da raiz); relatórios (`eslint.json`, `depcruise.json`, `vitest.json`, canários) vão para o temporário exclusivo da execução. Nenhuma ferramenta usa cache fora da cópia (ESLint sem `--cache`; knip e dependency-cruiser sem cache persistente configurado).

## 3. Reprodutibilidade das ferramentas

| Verificação | Resultado |
|---|---|
| `npm ci` em raiz, `api/`, `web/` nas duas cópias | código 0 nas 6 instalações |
| Lockfiles antes × depois do `npm ci` | iguais (raiz `b61f9f44…`, api `435aaae4…`, web `9cf94fe5…`) |
| Versões resolvidas | as mesmas declaradas (versões exatas, sem `^`) |
| Resultado dos gates em cópias instaladas do zero | idêntico ao da cópia de trabalho (55 linhas, mesma lista) |
| Suíte de efetividade | aceita `GATES_MANDATORY_INSTALL=ci` para rodar com `npm ci` em vez de hard link |

## 4. Limites desta validação

- Executado apenas em Linux (container). Windows/WSL continua sem validação (Q-27, Q-41) — mesmo limite dos Passos 5 a 7.
- A concorrência testada é de duas cópias; o executor não tem estado global além do diretório temporário, então não se espera diferença com mais cópias, mas isso não foi medido.
