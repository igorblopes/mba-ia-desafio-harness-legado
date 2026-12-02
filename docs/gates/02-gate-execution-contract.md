# 02 — Contrato de Execução dos Gates

> Implementação: [`harness/gates/lib/catalog.mjs`](../../harness/gates/lib/catalog.mjs) (validação) e [`lib/results.mjs`](../../harness/gates/lib/results.mjs) (classificação). Contrato conceitual de origem: [architecture/09 §4](../architecture/09-gates-architecture.md).

O contrato separa **regra** (o que é proibido, com especificação) de **unidade de execução** (como uma ferramenta é rodada e lida). O executor coordena unidades; não conhece a semântica de nenhuma regra.

## 1. Regra (`rules[]`)

| Campo | Obrigatório | Tipo | Significado / validação |
|---|---|---|---|
| `id` | sim | texto | Oficial (`G1`..`G10`, conjunto fixo em `OFFICIAL_RULES`) ou própria (`B1`, `B2`, ...). Único. Outros formatos (`G11`, `b1`, `G04`) são rejeitados |
| `title` | sim | texto | Descrição curta mostrada no relatório |
| `spec` | sim | caminho relativo | Especificação da regra; o arquivo precisa existir na cópia. Aparece como "Orientação" nos diagnósticos |
| `status` | sim | `pending` \| `implemented` | `implemented` exige ≥ 1 unidade alimentando a regra; `pending` exige nenhuma |
| `planned` | não | texto | Ferramenta/subentrega prevista (informativo, mostrado nas pendentes) |

Não há campo de obrigatoriedade nem de desligamento: **toda regra do catálogo é obrigatória na execução integral**, e campos desconhecidos (`enabled`, `skip`, ...) invalidam o catálogo.

## 2. Unidade de execução (`units[]`)

| Campo | Obrigatório | Padrão | Significado / validação |
|---|---|---|---|
| `id` | sim | — | `[a-z0-9-]`, único (ex.: `tsc-api`, `depcruise`) |
| `rules` | sim | — | Regras que a unidade alimenta; todas precisam existir no catálogo |
| `tool` | sim | — | `{ package, bin, from }` (pacote em `<from>/node_modules`, `from` padrão `.`) **ou** `{ script }` (arquivo versionado relativo à raiz) |
| `args` | não | `[]` | Lista de textos, sem shell. Marcadores aceitos: `{tmp}` (pasta temporária exclusiva da unidade nesta execução) e `{root}` (raiz da cópia) |
| `cwd` | não | `.` | Pasta relativa à raiz; precisa existir; não pode sair da cópia |
| `timeoutMs` | não | 300000 | Inteiro de 1 a 1800000. Não há execução sem limite |
| `requires` | não | `[]` | Arquivos de configuração versionados exigidos (ex.: `eslint.config.mjs`); ausência invalida o catálogo |
| `exitCodes` | não | `{ pass: [0], violation: [1] }` | Semântica dos códigos da ferramenta; conjuntos disjuntos. Qualquer outro código = `ERROR` |
| `parse` | sim | — | Adaptador: função `({ code, stdout, stderr, root, cwd, tmp }) => { findings, scanned? }` |

### 2.1 Adaptador (`parse`)

| Elemento | Contrato |
|---|---|
| Entrada | Código, stdout e stderr completos, raiz, `cwd` absoluto da unidade e `tmp` (onde a ferramenta pode ter gravado um relatório, ex.: `--outputFile {tmp}/r.json`) |
| `findings[]` | `{ rule, file, detail?, line?, column?, message? }`. `rule` ∈ `unit.rules`; `file` absoluto ou relativo ao `cwd` da unidade, sempre dentro da cópia; `detail` vai para a lista final (nome da dependência na G10, caminho do ciclo na G9); `message` vai para o diagnóstico |
| `scanned` | Opcional: nº de arquivos analisados, quando a ferramenta informa. `0` = escopo vazio = `ERROR` |
| Falha | Lançar exceção quando a saída não for interpretável (JSON inválido, relatório ausente). Nunca devolver lista vazia "por via das dúvidas" |

## 3. Resolução das ferramentas

1. `{ package, bin, from }`: lê `<raiz>/<from>/node_modules/<package>/package.json`, pega `bin[<bin>]`, confere que o pacote e o arquivo resolvidos (`realpath`) estão **dentro da raiz da cópia** e executa `process.execPath <arquivo> ...args`.
2. `{ script }`: executa `process.execPath <raiz>/<script> ...args` (o script precisa estar na cópia).
3. Nunca usa PATH, `npx`, instalação global, download ou ferramenta de outra cópia. Ausente → `BLOCKED` com "instale as dependências desta cópia com `npm run up` (usa `npm ci`); os gates nunca instalam nada".
4. O rótulo mostrado nos diagnósticos traz pacote, versão e origem (ex.: `typescript@5.9.3 (tsc, api/node_modules)`).

Ferramentas cujo executável não é um script Node não são suportadas por desenho; todas as planejadas (tsc, ESLint, Vitest, dependency-cruiser, knip) são.

## 4. Execução

| Aspecto | Comportamento |
|---|---|
| Ordem | Ordem das unidades no catálogo; sequencial |
| Seleção | Integral: todas. Parcial (`--only`): unidades que alimentam alguma regra selecionada; achados de regras fora da seleção não entram na lista |
| Ambiente | Herda o ambiente do executor + `NO_COLOR=1`, `FORCE_COLOR=0` |
| Entrada | stdin fechado; nenhum gate pode esperar interação |
| Saída | stdout e stderr capturados à parte (limite 16 MiB somados; acima = `ERROR`) |
| Timeout | `SIGTERM` no grupo de processos da unidade; `SIGKILL` 3 s depois |
| Interrupção | `SIGINT`/`SIGTERM` no executor: encerra o grupo da unidade em curso, marca as seguintes `NOT RUN`, imprime o relatório e sai com 130/143 |
| Falha de uma unidade | Não interrompe as outras (exceto catálogo inválido, que impede qualquer execução) |

## 5. Classificação da unidade

Ordem de avaliação (a primeira que se aplica decide):

| Condição | Estado |
|---|---|
| Interrompida durante a execução | `ERROR` (e resultado geral `INTERROMPIDO`) |
| Processo não iniciou | `ERROR` |
| Timeout | `ERROR` |
| Saída acima do limite | `ERROR` |
| Terminou por sinal | `ERROR` |
| Código fora de `pass ∪ violation` | `ERROR` (código original preservado e mostrado) |
| Adaptador lançou exceção ou não devolveu `{ findings }` | `ERROR` |
| `scanned === 0` | `ERROR` (escopo vazio) |
| Achado de regra não mapeada, sem arquivo ou fora da cópia | `ERROR` (nada é descartado em silêncio) |
| Código de aprovação **com** achados | `ERROR` (incoerente) |
| Código de violação **sem** achados | `ERROR` (violação não atribuível) |
| Código de violação com achados | `FAIL` |
| Código de aprovação sem achados | `PASS` |
| Ferramenta não instalada (preflight) | `BLOCKED` |

A consolidação por regra está em [04](04-result-and-exit-code-policy.md).
