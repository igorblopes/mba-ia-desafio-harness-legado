# 07 — Guia de Extensão: como incorporar um gate

> Para o Passo 8 (G1–G10) e os Passos 10–11 (regras próprias `B<n>`). Contrato: [02](02-gate-execution-contract.md). Catálogo: [03](03-gate-registry.md). Demonstração controlada: teste `EXEC-025` em [`harness/gates/tests/integration.test.mjs`](../../harness/gates/tests/integration.test.mjs).

## 1. O que muda e o que não muda

| Muda (localizado) | Não muda |
|---|---|
| Uma entrada em `units` de `harness/gates/registry.mjs` | `run.mjs`, `lib/engine.mjs`, `lib/process.mjs`, `lib/results.mjs`, `lib/report.mjs` |
| O `status` da regra em `rules` (`pending` → `implemented`) | `OFFICIAL_RULES` (só muda se o enunciado mudar) |
| Um adaptador `harness/gates/adapters/<ferramenta>.mjs` (novo, por ferramenta) | Política de códigos e formato da lista final |
| A configuração da ferramenta (`eslint.config.mjs`, `.dependency-cruiser.cjs`, `knip.json`...) | `kit-gates/` (nunca) |
| `devDependencies` + `package-lock.json` da raiz (instalação com justificativa) | |
| Testes do adaptador (saída válida, com achados, vazia, corrompida) | |

## 2. Procedimento reutilizável por gate (subentregas 8.1–8.10)

1. Recuperar a especificação oficial (`docs/specifications/gates/G<n>.md`) e o requisito (RT/RA).
2. Validar o escopo: pastas analisadas, exceções que a própria regra define, nenhum `exclude` de código-fonte.
3. Instalar e configurar a ferramenta selecionada (lockfile da raiz; `npm ci` reproduz). Nome da regra **dentro** da ferramenta em minúsculas com o ID (`g4-...`).
4. Escrever o adaptador e registrar a unidade; mudar o `status` da regra; rodar `npm run gates -- --list` (o catálogo precisa validar).
5. Executar um cenário válido (`npm run gates -- --only G<n>` sobre código conforme → `PASS`).
6. Executar uma violação controlada (arquivo novo em pasta fixa, fora do kit).
7. Confirmar a falha **pela regra esperada**: linha `G<n> <arquivo>` na lista final, código 1.
8. Remover a violação temporária.
9. Confirmar o comportamento esperado após a restauração (`git status` limpo; `--only G<n>` volta ao estado anterior).
10. Executar o kit: `bash kit-gates/verificar.sh . "npm run gates" G<n>` (com `git status` limpo; a linha de base falha até o Passo 9 e o kit apenas avisa).
11. Registrar as evidências (saída, códigos, versão da ferramenta).
12. Atualizar a matriz de rastreabilidade (requirements/05) e o estado em [03 §2](03-gate-registry.md).

## 3. Exemplo de entrada (ilustrativo, **não** registrado)

```js
// harness/gates/registry.mjs (Passo 8.1)
import { parseTsc } from './adapters/tsc.mjs'

export const units = [
  {
    id: 'tsc-api',
    rules: ['G1'],
    tool: { package: 'typescript', bin: 'tsc', from: 'api' },   // api/node_modules da cópia
    args: ['-p', 'tsconfig.json', '--noEmit', '--pretty', 'false'],
    cwd: 'api',
    exitCodes: { pass: [0], violation: [1, 2] },                 // a confirmar no 8.1 (semântica do tsc)
    timeoutMs: 180_000,
    parse: parseTsc,                                            // "arquivo(l,c): error TSxxxx" → findings
  },
]
```

O adaptador deve: lançar exceção se a saída não seguir o formato esperado; devolver `scanned` quando a ferramenta informar quantos arquivos analisou (escopo vazio = `ERROR`); devolver caminhos de arquivo (absolutos ou relativos ao `cwd`); nunca filtrar achados de regras que a unidade declara.

Na `G10` de dependência, `file` = `api/package.json` (ou `web/package.json`) e `detail` = nome do pacote → `G10 api/package.json left-pad`. Na `G9`, uma linha por arquivo do ciclo, com o caminho do ciclo em `detail`.

## 4. Cuidados para não quebrar o executor

| Cuidado | Por quê |
|---|---|
| Não usar `npx` nem PATH: `tool.package`/`tool.bin` | Ferramenta global ou de outra cópia nunca é usada; ausência vira `BLOCKED` |
| Relatórios e caches temporários em `{tmp}`; caches persistentes só em `node_modules/.cache` da cópia | Sem arquivo compartilhado entre execuções ou cópias; working tree limpo para o kit |
| Nada de `--fix`, `--write`, `npm install` nos argumentos | Gate verifica, não corrige |
| Definir `exitCodes` conforme a ferramenta | Código fora do contrato vira `ERROR`, não `FAIL` |
| Nada de supressão por configuração (`ignores` de código-fonte, regra rebaixada a warning) | Enunciado (CA-GAT-04) e kit; rodar o kit após qualquer mudança de configuração |
| Não imprimir IDs `G<n>` em maiúsculas nas mensagens da ferramenta | O kit conta IDs nas linhas que citam o arquivo |

## 5. Regras próprias (Passos 10–11)

| Item | Convenção |
|---|---|
| Identificador | `B1`, `B2`, ... (validado por `OWN_RULE_RE`); nunca `G11+` |
| Registro | Entrada em `rules` com `spec` em `docs/specifications/gates/B<n>.md`; unidade nova ou existente (ex.: regra a mais na config do ESLint/depcruise com nome `b<n>-...`) |
| Obrigatoriedade | Toda regra registrada entra no veredito integral; não há regra "opcional" |
| Validação | Mesmo procedimento do §2 + exemplo de violação versionado fora de `api/src` e `web/src` (ADR-012) |
| Resumo | Contada em "Regras registradas (próprias: n)" e na lista final com o próprio ID |

O executor não tem limite fixo de regras: o teste "não limitada a dez regras" valida 15 regras num catálogo controlado.

## 6. Relação com o `kit-gates/`

| Item | Exigência do kit | Interface implementada | Situação |
|---|---|---|---|
| Comando | `bash -c "<cmd>"` na raiz, stdin fechado | `npm run gates` (sem interação, sem stdin) | Compatível (comprovado: o kit executa o comando 20 vezes) |
| Código | ≠ 0 com violação; 0 na linha de base | 0/1/2/130/143 | Compatível em contrato; linha de base 0 só após Passos 8–9 |
| Lista | ID e arquivo na mesma linha | `<ID> <arquivo> [detalhe]`, última seção | Compatível em formato; nenhuma linha emitida enquanto não houver regras |
| Dependência | Nome do pacote na linha | `detail` | Planejado (G10, Passo 8.10) |
| `git status` limpo | Antes e depois | Executor não escreve no working tree | Comprovado (kit sem aviso de sujeira, EVD-P7-070) |
| Não ler `kit-gates/` | Escopo restrito às pastas das regras | Cada unidade declara `cwd`/argumentos; nada varre a raiz | Responsabilidade de cada gate no Passo 8 |

Resultado atual do kit: **0/19 barradas** (todas "sem o arquivo", código 2), porque nenhuma regra está implementada. Ver [05 §6](05-executor-validation.md). O kit é ferramenta de validação, não parte do comando cotidiano: ele planta arquivos e exige working tree limpo.

## 7. Atualização do Passo 8 (2026-12-02)

O procedimento do §2 foi aplicado às dez regras. Acréscimos que valem para qualquer regra nova (inclusive as próprias):

1. **Cenários de efetividade**: acrescente casos em `harness/gates/tests/mandatory/scenarios.mjs` (tipos `pos`, `neg`, `gen`, `err`) e rode `npm run test:mandatory` (ou `GATES_ONLY=B1 npm run test:mandatory`). Uma edição de cenário que não altera o arquivo faz o teste falhar.
2. **Integridade**: se a regra vive numa configuração de ferramenta, acrescente a conferência de severidade e um canário em `harness/gates/checks/config-integrity.mjs`; regra desligada deve terminar em ERROR.
3. **Cobertura**: o adaptador deve chamar `assertCovered` (`adapters/scope.mjs`) quando a ferramenta informa os arquivos analisados.
4. **Nomes**: regra na ferramenta começa pelo ID em minúsculas (`b1-…`); mensagens sem o ID maiúsculo (R-63).

Situação do §6 depois do Passo 8: o kit barra **19/19** violações; "Dependência" (nome do pacote na linha) está implementado (`G10 api/package.json left-pad`); a linha de base do kit ainda falha (código 1) por causa das violações preexistentes, até o Passo 9. Ver [mandatory/06](mandatory/06-kit-gates-results.md).
