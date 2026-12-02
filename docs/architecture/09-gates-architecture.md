# 09 — Arquitetura dos Gates

> Requisitos: [requirements/03](../requirements/03-mandatory-gates.md) (G1–G10, T1–T9). Engenharia reversa do kit: [discovery/09 §2](../discovery/09-quality-and-kit-gates-assessment.md). Ferramentas: [10](10-tool-selection.md). Especificação por gate: [specifications/gates](../specifications/gates/README.md). Decisões: [ADR-009](adr/ADR-009-executor-de-gates.md), [ADR-010](adr/ADR-010-selecao-de-ferramentas-de-gate.md), [ADR-011](adr/ADR-011-hook-pre-commit.md), [ADR-012](adr/ADR-012-validacao-dos-gates.md).
> Nada foi implementado nem executado neste passo.

## 1. O que o kit exige do comando (contrato externo)

Fatos lidos em `kit-gates/verificar.sh` (Passo 2):

| Exigência | Origem | Consequência para a arquitetura |
|---|---|---|
| Comando único, executado com `bash -c "$GATES"` na raiz, sem stdin | linhas 108, 230 | `npm run gates` (ou `node harness/gates/run.mjs`) |
| Linha de base: o comando passa sem violações | 107–116 | Só vale com o código corrigido (Passos 8–9) |
| Uma violação é "barrada" se o código ≠ 0 **e** alguma linha do log contém o termo citado (`cita=`) **e** o ID como palavra (`grep -w`) | 121–160 | A lista final traz **na mesma linha** o ID (`G4`, não `G04`) e o caminho do arquivo; para dependência, o nome do pacote |
| "Conferir" se as linhas com o termo citam mais de 4 regras | 158–163 | Uma linha por par (regra, arquivo); diagnósticos das ferramentas não repetem IDs de regra |
| `git status` limpo antes e depois | 18–28, rodada | O comando não escreve no working tree |
| Dependências já instaladas | 18–28 | `npm run gates` não instala nada |
| Dependência plantada com `npm pkg set` sem instalar | 224 | G10 de dependência é lida do **manifesto**, não de `node_modules` |
| Termos citados: nome do arquivo (ex.: `conferencia.test.ts`, `arredonda.ts`) ou pacote (`left-pad`) | manifestos | Caminho relativo à raiz contém o nome do arquivo; dependência sai como `G10 api/package.json left-pad` |
| ANSI removido antes da busca | 118–120 | Cores permitidas, mas a lista final sai sem cor |

## 2. Componentes

```mermaid
flowchart LR
    CLI[run.mjs<br/>argumentos, perfil] --> REG[Catálogo executável<br/>registry.mjs]
    REG --> EX[Executor<br/>roda unidades, coleta saída]
    EX --> U1[tsc api]
    EX --> U2[tsc web]
    EX --> U3[eslint api+web]
    EX --> U4[vitest api unit]
    EX --> U5[depcruise api+web]
    EX --> U6[knip]
    EX --> U7[regras próprias B n]
    U1 & U2 & U3 & U4 & U5 & U6 & U7 --> PA[Adaptadores por ferramenta<br/>saída estruturada]
    PA --> NO[Normalizador<br/>regra, arquivo, detalhe]
    NO --> RE[Reporter<br/>diagnósticos, resumo, lista final]
    RE --> EXIT[Código 0/1/2]
```

| Componente | Responsabilidade | Arquivo previsto |
|---|---|---|
| CLI | Interpretar `--only`, `--profile`, `--list`; resolver a raiz a partir do próprio script | `harness/gates/run.mjs` |
| Catálogo (CMP-31) | Lista declarativa de regras (ID, descrição, especificação) e unidades (comando, cwd, regras que alimenta, adaptador, perfis); fonte de `--list` | `harness/gates/registry.mjs` |
| Executor (CMP-30) | Rodar **todas** as unidades selecionadas (nunca para na primeira falha), com timeout, capturando stdout/stderr e código; independentes em paralelo limitado | `harness/gates/executor.mjs` |
| Adaptadores (CMP-32) | Converter a saída estruturada de cada ferramenta (JSON quando existe) em achados `{regra, arquivo, detalhe}`; saída não interpretável = erro operacional | `harness/gates/adapters/*.mjs` |
| Normalizador | Caminhos relativos à raiz com `/`; deduplicar; ordenar por regra e arquivo | `harness/gates/normalize.mjs` |
| Reporter | Diagnósticos (mensagens originais das ferramentas, sem IDs de regra), resumo por regra e lista final | `harness/gates/report.mjs` |

Escrito em Node (ESM, sem dependências de runtime além das ferramentas de gate), portável entre Linux e macOS e indiferente a CRLF.

## 3. Unidades de verificação e mapeamento para regras

| Unidade | Comando (proposto) | Regras alimentadas | Formato lido | Escopo |
|---|---|---|---|---|
| U1 `tsc-api` | `tsc -p api/tsconfig.json --noEmit --pretty false` (+ `api/tsconfig.tools.json` para `prisma/`, `test/` e configs, se Q-03 confirmar) | G1 | texto `arquivo(l,c): error TSxxxx` (formato estável do `tsc`) | `api/src/**`, `api/prisma/**`, `api/test/**` (Q-03; ver §6) |
| U2 `tsc-web` | `tsc -p web/tsconfig.json --noEmit --pretty false` (projeto único; se o front usar referências, `-b` sem emitir é avaliado no Passo 4) | G1 | idem | `web/src/**` |
| U3 `eslint` | `eslint --format json --max-warnings 0 api web` com `linterOptions.noInlineConfig: true` e `reportUnusedDisableDirectives: "error"` | G2 (regras gerais); **G5** (regra local `balcao/g5-env-access`); suppressions via `@typescript-eslint/ban-ts-comment` → G2 | JSON | `api/**/*.ts`, `web/**/*.{ts,tsx}` |
| U4 `vitest-api` | `vitest run --config api/vitest.config.mts --reporter=json --outputFile <tmp>` | G3 | JSON (por arquivo de teste) | `api/src/**/*.test.ts` |
| U5 `depcruise` | `depcruise api/src web/src --config .dependency-cruiser.cjs --output-type json` | G4, G6, G7, G8, G9 (pelo nome da regra no achado) | JSON | `api/src`, `web/src` |
| U6 `knip-api`, `knip-web` | `knip --directory api --reporter json` e idem para `web` (configs `api/knip.json`, `web/knip.json`) | G10 (arquivos, exports, tipos exportados, dependências) | JSON | `api`, `web` |
| U7 `regras-proprias` | definidas no Passo 10 (DP-05) | B1..Bn | — | — |

Regra de mapeamento: **o nome da regra na ferramenta carrega o ID do gate** (ex.: regra depcruise `g4-http-sem-prisma`, regra ESLint `balcao/g5-env-access`). O adaptador converte pelo prefixo; um achado sem mapeamento conhecido vira **erro operacional** (código 2), nunca é descartado (evita regra "desligada" em silêncio, T8).

G7 também é verificado pelo depcruise para `web/` (BND-04).

## 4. Contrato de cada gate (estrutura comum)

Todo gate especificado em `specifications/gates/G<n>.md` segue este contrato:

| Campo | Significado |
|---|---|
| Entrada | Pastas/arquivos analisados e configuração usada |
| Execução | Unidade(s) que alimentam o gate |
| Saída por violação | `G<n> <caminho-relativo> [detalhe]` |
| Sucesso | Unidade terminou normalmente e não há achados da regra |
| Violação | Ao menos um achado da regra (código 1) |
| Erro operacional | Ferramenta ausente, configuração inválida, saída não interpretável, escopo vazio, timeout (código 2) |
| Isolamento | Lê só a própria cópia; escreve só em `os.tmpdir()` e caches de `node_modules` |
| Desempenho | Meta proposta no [02](02-quality-attributes.md) (QA-15 para o comando, QA-14 para o hook); medida nos Passos 8 e 15 |

## 5. Formato de saída

```text
== Gates do Balcão ==  (perfil: completo)
[tsc-api]      ok        3.1s
[tsc-web]      ok        2.4s
[eslint]       2 achados 6.0s
[vitest-api]   ok        4.2s
[depcruise]    1 achado  1.9s
[knip]         1 achado  3.3s

-- Diagnósticos --
eslint: api/src/services/soma-prazos.ts:3:9 'quantidade' is assigned a value but never used (@typescript-eslint/no-unused-vars)
...

-- Resumo --
G1 ok · G2 1 · G3 ok · G4 ok · G5 1 · G6 ok · G7 ok · G8 ok · G9 1 · G10 ok

-- Violações (3) --
G2 api/src/services/soma-prazos.ts
G5 api/src/services/modo-ia.ts
G9 api/src/services/ciclo-a.ts api/src/services/ciclo-a.ts → api/src/services/ciclo-b.ts → api/src/services/ciclo-a.ts
```

Regras do formato:

1. A seção **Violações** é a última e contém **uma linha por (regra, arquivo)**, começando pelo ID sem zero à esquerda.
2. Detalhe opcional depois do caminho (nome da dependência em G10, caminho do ciclo em G9, nome do export em G10).
3. Diagnósticos mostram as mensagens originais, **sem** IDs `G<n>` (para não poluir a contagem "cita N regras" do kit).
4. Sem cor quando a saída não é um terminal (`NO_COLOR`/`!isTTY`).
5. G9: uma linha para **cada arquivo** do ciclo (o avaliador pode citar qualquer um deles).
6. Erro operacional aparece como `ERRO <unidade>: <causa>` antes do resumo; o resumo marca as regras afetadas como "não verificada".

## 6. Escopo e exclusões

| Regra | Escopo verificado | Decisão sobre exclusões |
|---|---|---|
| G1 | Todo TypeScript sob `api/` e `web/` que os `tsconfig` incluem; arquivos novos em pastas fixas entram por `include` (não por grafo) | `tsconfig` não pode ter `exclude` de código-fonte (B-candidato de integridade, DP-05). Configs `*.mts` e `vite.config.ts` entram via projeto próprio ou `include` se Q-03 confirmar |
| G2 | `api/` e `web/` inteiros (menos `node_modules`, `dist`) | Ignorados globais só para artefatos gerados; nenhum `ignores` de código-fonte |
| G3 | `api/src/**/*.test.ts` | `include` do Vitest unitário fixo; `exclude` só de `test/integration` (que já está fora do padrão) |
| G4/G6/G7/G8/G9 | `api/src`, `web/src` (+ `api/test`, `api/prisma` para G7) | Sem `exclude` de código-fonte; `kit-gates/` e `harness/` fora do escopo por argumento |
| G5 | `api/src/**` e `web/src/**` | A exceção `config/` está **dentro da regra** (não é `ignores`) |
| G10 | `api`, `web` (workspaces knip) | Pontos de entrada declarados explicitamente; nenhum `ignore` de arquivo de código-fonte |

`kit-gates/` nunca é lido (T7): nenhuma ferramenta recebe a raiz como escopo; todas recebem `api`/`web` explicitamente.

## 7. Supressões e "desligamentos"

| Vetor | Proteção |
|---|---|
| `// eslint-disable…` | `noInlineConfig: true` — comentário ignorado; o problema continua sendo reportado |
| `// @ts-ignore`, `@ts-expect-error`, `@ts-nocheck` | `@typescript-eslint/ban-ts-comment` (sem `allow-with-description`) → G2 |
| `// depcruise-ignore`, `// knip-ignore`, JSDoc `@public` | Proibidos por regra própria candidata (DP-05) e por revisão; knip configurado para **não** aceitar tags de exceção |
| Excluir arquivo na config | Configs versionadas; teste de configuração (Passo 15) e regra de integridade candidata |
| Rebaixar regra para warning | `--max-warnings 0` e verificação de severidade no teste de configuração |
| Opção que desliga uma regra em silêncio (ex.: `tsPreCompilationDeps: false` zera `type-only`) | Bateria adversarial roda a cada mudança de config (T8) |
| `git commit --no-verify` | Sem enforcement local possível; documentado como proibido para agentes; `npm run gates` continua sendo o juiz |

## 8. Perfis

| Perfil | Unidades | Uso |
|---|---|---|
| `completo` (padrão) | U1–U7 | `npm run gates`, kit, avaliação |
| `pre-commit` | U1, U2, U3, U5 (G1, G2, G4–G9) | Hook ([ADR-011](adr/ADR-011-hook-pre-commit.md)) |

O hook não roda G3 (testes) nem G10 (knip) para caber na meta de tempo (QA-14, decisão proposta); ambos continuam obrigatórios em `npm run gates`. O brief exige no hook ao menos G1 e G2.

Para que "a configuração do hook mostre tipo e lint" (CA-GAT-06, CA-V7.3) **sem abrir outro arquivo**, o `.githooks/pre-commit` lista as regras explicitamente em vez de citar só o nome do perfil:

```sh
#!/bin/sh
# Hook de pre-commit do Balcão (ADR-011)
# G1 = tipos (tsc --noEmit em api/ e web/)   G2 = lint (eslint, sem warnings)
# G4..G9 = fronteiras e ciclos (dependency-cruiser) e ambiente (eslint)
exec node harness/gates/run.mjs --only G1,G2,G4,G5,G6,G7,G8,G9
```

## 9. Extensão com regras próprias

Uma regra própria `B<n>` é adicionada declarando: unidade (nova ou existente), nome da regra na ferramenta com prefixo `b<n>-`, adaptador (se nova unidade), exemplo de violação em `harness/violacoes/B<n>-*/` no formato do kit e especificação em `docs/specifications/gates/`. O executor não muda. Quais regras próprias existirão é decisão do **Passo 10** (DP-05).

## 10. Uso do kit

| Momento | Uso |
|---|---|
| Passo 8 (por gate) | `bash kit-gates/verificar.sh . "npm run gates"` antes de corrigir as violações: espera-se linha de base falhando (AVISO) e cada violação do gate implementado **barrada** |
| Passo 9 (fim) | Linha de base passando; 19/19 barradas |
| Passo 8 (uma regra) | `bash kit-gates/verificar.sh . "npm run gates" G4` (o 3º argumento do kit filtra **por regra**) |
| Passo 11 (regras próprias) e 15 (adversarial) | `node harness/validation/run-suite.mjs <pasta>`: copia `kit-gates/verificar.sh` **sem alterá-lo** para uma pasta temporária, ao lado de um `violacoes/` com os exemplos de `harness/violacoes/<pasta>/`, e executa a cópia contra a raiz. Necessário porque o kit lê as violações da própria pasta (`$AQUI/violacoes`) e não aceita outra |

O kit precisa de `git status` limpo: as rodadas são feitas sem alterações pendentes (commit das mudanças antes), registradas em `docs/evidence/`. `kit-gates/` nunca é editado.

## Atualização do Passo 7 (2026-12-02)

Executor implementado ([gates/01](../gates/01-executor-implementation.md)): §2 com módulos ajustados (`lib/`), execução sequencial e perfis adiados ([ADR-009, atualização](adr/ADR-009-executor-de-gates.md)); §4 virou contrato validado ([gates/02](../gates/02-gate-execution-contract.md)); §5 implementado com seções `Execução`, `Diagnósticos`, `Regras`, `Resumo`, resultado e `Violações` por último ([gates/04 §4](../gates/04-result-and-exit-code-policy.md)). Unidades U1–U7 continuam **não implementadas**: entram no catálogo nos Passos 8 e 11 ([gates/07](../gates/07-gate-extension-guide.md)). Restrição confirmada para o Passo 8: nomes de regra dentro das ferramentas em minúsculas (o kit procura IDs com `grep -w`, sensível a maiúsculas).

## Atualização do Passo 10 (2026-12-02)

§9 aplicado à seleção de DP-05: três regras propostas ([ADR-016](adr/ADR-016-regras-proprias-do-harness.md)). B1 e B3 entram como regras do plugin ESLint local na unidade `eslint`; B2 como regras `b2-*` na unidade `depcruise` (com `tsPreCompilationDeps: 'specify'`). Os adaptadores passam a mapear `balcao/b<n>-*` e `b<n>-*` para `B<n>` (Passo 11); o executor não muda. Exemplos em `harness/violacoes/B<n>-*/` (§10). Detalhe: [gap-analysis/12 §4](../gap-analysis/12-selected-custom-gates.md#4-integração-com-o-executor-e-obrigatoriedade-643-644).
