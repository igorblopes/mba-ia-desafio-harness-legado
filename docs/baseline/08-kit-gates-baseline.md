# 08 — Baseline do `kit-gates/` (Kit Gates Baseline)

> Passo 4 · 2026-12-01 · ambiente B (clone descartável com LF) · commit `7868619`. O kit **não foi alterado**. Procedimento oficial: `bash kit-gates/verificar.sh . "<comando de gates>"` ([discovery/09 §2.6](../discovery/09-quality-and-kit-gates-assessment.md)).

## 1. Pré-condições verificadas

| Pré-condição | Situação | Evidência |
|---|---|---|
| Bash, Git, npm | Disponíveis (B) | [02](02-environment-inventory.md) |
| Fim de linha LF em `verificar.sh` | LF no clone B; **CRLF no working tree do Igor** | `git ls-files --eol` |
| `git status` limpo | Sim (`node_modules`, `.env`, `dist` ignorados) | EVD-BASE-013 |
| Dependências de `api/` e `web/` | Instaladas | [03](03-dependency-installation.md) |
| Comando de gates | **Não existe** no repositório original | [07](07-quality-gates-baseline.md) |
| Gates passando na linha de base | Não aplicável sem comando | — |

Efeitos do kit: cria arquivos em `api/src/` e `web/src/`, roda `npm pkg set` em `api/package.json` (G10-b) e desfaz tudo; deixa logs em `/tmp/kit-gates.*`. Por isso rodou só no clone descartável.

## 2. Execuções

Como não existe comando de gates, o kit foi rodado duas vezes, ambas **diagnósticas** (não são o comando de gates do harness):

| ID | Comando passado ao kit | Finalidade | Linha de base | Resultado | Código | Árvore limpa depois | Evidência |
|---|---|---|---|---|---|---|---|
| K-1 | `true` | Representar "nenhum gate": prova que nada barra as violações e que o kit planta e desfaz corretamente | passou (0 s) | 19 × NÃO BARRADA | 1 | Sim, a cada violação e no fim | EVD-BASE-070 |
| K-2 | `cd api && npx tsc --noEmit -p . && npm test && cd ../web && npx tsc --noEmit -p .` | Medir o que os mecanismos **já existentes** detectam | passou (4 s) | 3 × "sem o ID" (G01-a, G01-b, G03) e 16 × NÃO BARRADA | 1 | Sim | EVD-BASE-071 |

Na K-2, `tsc` apontou `contagem-pendentes.ts(2,3): error TS2322` e o Vitest acusou `conferencia.test.ts`, mas nenhuma linha trazia o ID da regra (resultado "sem o ID", que o README do kit trata como fora do formato esperado).

## 3. Matriz G1–G10

| Gate | Verificação disponível | Cenários do kit | Resultado (K-1) | Detecção por mecanismo existente (K-2) | Classificação | Motivo |
|---|---|---|---|---|---|---|
| G1 | Parcial (`tsc` sem script) | G01-a, G01-b | NÃO BARRADA ×2 | Detectado, sem o ID ×2 | NOT IMPLEMENTED | Não há gate que emita `G1 <arquivo>` |
| G2 | Nenhuma | G02-a, b, c | NÃO BARRADA ×3 | Não detectado ×3 | NOT IMPLEMENTED | Sem linter |
| G3 | Parcial (`npm test`) | G03 | NÃO BARRADA | Detectado, sem o ID | NOT IMPLEMENTED | Sem gate |
| G4 | Nenhuma | G04-a, b | NÃO BARRADA ×2 | Não detectado ×2 | NOT IMPLEMENTED | Sem regra de dependência |
| G5 | Nenhuma | G05-a, b | NÃO BARRADA ×2 | Não detectado ×2 | NOT IMPLEMENTED | idem |
| G6 | Nenhuma | G06-a, b | NÃO BARRADA ×2 | Não detectado ×2 | NOT IMPLEMENTED | idem |
| G7 | Nenhuma | G07 | NÃO BARRADA | Não detectado | NOT IMPLEMENTED | idem |
| G8 | Nenhuma | G08 | NÃO BARRADA | Não detectado | NOT IMPLEMENTED | idem |
| G9 | Nenhuma | G09-a, b | NÃO BARRADA ×2 | Não detectado ×2 | NOT IMPLEMENTED | Sem detecção de ciclos |
| G10 | Nenhuma | G10-a, b, c | NÃO BARRADA ×3 | Não detectado ×3 | NOT IMPLEMENTED | Sem knip |

Total: **19 violações executadas ×2 rodadas, 0 barradas**. Nenhuma falha de execução do kit, nenhuma `PULADA`, nenhuma violação temporária restante.

## 4. Kit no ambiente do Igor (Windows, CRLF)

Não executado na máquina do Igor. Reprodução controlada: uma cópia de `verificar.sh` convertida para CRLF (como está no working tree do Windows), rodada com Bash, falha antes de começar:

```text
kit-gates/verificar.sh: line 3: set: -: invalid option
kit-gates/verificar.sh: line 4: $'\r': command not found
kit-gates/verificar.sh: line 39: syntax error near unexpected token `$'{\r''
```

Código 2 (EVD-BASE-072). Classificação: AMBIENTE (BASE-FAIL-005, ligado a VIO-045 e Q-27). Quem decide WSL ou Windows é o Igor (Q-27, ainda aberta).

## 5. Restauração

Após cada violação e ao final das duas rodadas, `git status --porcelain` vazio; hashes de `api/package.json` e dos lockfiles iguais aos iniciais (EVD-BASE-013). Os logs do kit ficaram em `/tmp/kit-gates.kGmiUM` e `/tmp/kit-gates.47gVA8` no container B (copiados para as evidências).
