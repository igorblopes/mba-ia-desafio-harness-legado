# 06 — Evidências de Independência entre Cópias

> Teste: [`harness/gates/tests/copies.test.mjs`](../../harness/gates/tests/copies.test.mjs) (parte de `npm run test:gates`). Evidências brutas: `passo-7/evidencias/copias/` (arquivos do projeto). Contrato de cópia: [isolation/10 §5](../isolation/10-isolation-summary.md).

## 1. Montagem

| Cópia | Como foi criada | Caminho (rodada de evidência) |
|---|---|---|
| A | Clone da revisão candidata (HEAD `d4a5205` + alterações do Passo 7, commitadas só no clone) | `/tmp/gates copias DCnUXJ/copia-a` (com espaço) |
| B | `git worktree add ../copia-b` a partir de A, como no fluxo do avaliador | `/tmp/gates copias DCnUXJ/copia-b` |

As duas representam a mesma implementação candidata. Nenhuma subiu o ambiente da aplicação (sem `.env`, `node_modules`, `.balcao/`, containers).

## 2. Resultados

| Cenário | Cópia A | Cópia B | Evidência | Status |
|---|---|---|---|---|
| Resolução de contexto (comando oficial) | `copia-a-5582e23c`, raiz A, `INCOMPLETO` (2) | `copia-b-5d56d56c`, raiz B, `INCOMPLETO` (2) | `01`, `02` | APROVADO |
| Script de B chamado com cwd em A | — | Contexto de B (o do script) + aviso de cwd externo | `03` | APROVADO |
| Ambiente parado | Catálogo controlado aprovado (0) | — | `04` | APROVADO |
| Estado inicial (catálogo controlado) | 0 | 0 | `05`, `06` | APROVADO |
| Falha introduzida só na A (`api/src/services/marcador-teste-gates.ts`) | 1, `X1 api/src/services/marcador-teste-gates.ts` | 0, lista vazia, arquivo inexistente em B | `07`, `08` | APROVADO |
| Restauração | 0, `git status` limpo | — | `09` | APROVADO |
| Dependências próprias (pacote instalado só em `A/node_modules`) | Executado (0) | `BLOCKED — ferramenta fake-tool não instalada em node_modules` (2) | `10`, `11` | APROVADO |
| Execução simultânea (3 rodadas de A, A e B ao mesmo tempo) | 1 + 1 por rodada, lista correta | 0 por rodada | `12`–`20` | APROVADO |
| Artefatos temporários | 6 pastas distintas, removidas | 3 pastas distintas, removidas | `12`–`20` ("Temporários") | APROVADO |
| Lockfiles (`api`, `web`, `blackbox`) | hashes iguais antes/depois | idem | `99-integridade.txt` | APROVADO |
| Código-fonte / working tree | `git ls-files -s` igual; `git status` vazio | idem | `99-integridade.txt` | APROVADO |

Complementos fora da suíte:

| Situação | Resultado | Evidência |
|---|---|---|
| Outra cópia com o ambiente no ar (Postgres de `copia-a-8915cb51` do `test:isolation`) enquanto a cópia de trabalho roda os gates | Oficial `INCOMPLETO` (2); controlado aprovado (0) | EVD-P7-026 |
| Ambiente da própria cópia no ar (`npm run up`) e depois derrubado | Gates executam nos dois estados | Regressão REG-13, REG-14, REG-16 ([08 §5](08-executor-summary.md)) |

## 3. Por que não há interferência

| Recurso | Isolamento |
|---|---|
| Raiz | Caminho do próprio script (`realpath`), conferido pelo Git; o diretório atual não decide a cópia |
| Identidade | `resolveIdentity()` do Passo 6 (`slug-hash8` do caminho) — só para rótulo e nome da pasta temporária |
| Ferramentas | `node_modules` da própria cópia, conferido por `realpath` dentro da raiz |
| Configuração | Arquivos da própria cópia (`cwd`, `requires`, `spec` relativos à raiz) |
| Temporários | `mkdtemp(os.tmpdir()/balcao-gates-<id>-)`, um por execução, removido no fim |
| Relatórios | Nenhum persistido; a saída vai para o stdout |
| Processos | Só o grupo de processos iniciado por esta execução é encerrado |
| Travas | Nenhuma (não usa `.balcao/lock`, que é da subida/derrubada); execuções concorrentes na mesma cópia não compartilham arquivos mutáveis |
| Ambiente da aplicação | Não usado (nem `.env`, nem portas, nem Docker) |

## 4. Limitações

- Duas execuções concorrentes **na mesma cópia** são seguras para o executor; caches que as ferramentas do Passo 8 venham a gravar (ex.: `tsbuildinfo`, cache do ESLint) precisam ser avaliados gate a gate ([07 §4](07-gate-extension-guide.md)).
- A independência foi provada com o catálogo controlado (ferramenta fictícia `marker-scan.mjs`) e com o comando oficial (que ainda não executa nenhuma unidade). A independência de cada gate real é verificada nos Passos 8, 15 e 16.
- Validação em Linux; WSL do Igor pendente (Q-27, Q-41).
