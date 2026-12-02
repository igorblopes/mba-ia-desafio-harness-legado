# 09 — Resultados do `kit-gates/`

> Comando oficial: `bash kit-gates/verificar.sh . "npm run gates"`, com `git status` limpo, na revisão candidata. `kit-gates/` sem nenhuma alteração (hash da árvore igual ao de `282a4bf`, EVD-P9-000). Ferramentas das versões declaradas no `package-lock.json` da raiz.

| Rodada | Revisão | Linha de base | Resultado | Código | Observação | Evidência |
|---|---|---|---|---|---|---|
| Antes | `282a4bf` | **falhou** (código 1) | 19/19 barradas — "o resultado não vale" | 1 | esperado antes das correções | `antes/kit.log` |
| R1 | candidata (8 unidades) | passou (10 s) | 19/19 barradas | 0 | aviso "não voltou limpo" num cenário: edição do agente no harness durante o kit (OC-P9-06) — rodada descartada como prova oficial | `final-R1/kit.log` |
| **R2** | candidata final | **passou (10 s)** | **19/19 barradas, sem aviso** | **0** | "todas as violações foram barradas" | `final-R2/kit.log`, `final-R2/kit-logs/` |

Cenários da R2 (todos `barrada`, código 1 em cada rodada): G01-a, G01-b, G02-a, G02-b, G02-c, G03, G04-a, G04-b, G05-a, G05-b, G06-a, G06-b, G07, G08, G09-a, G09-b, G10-a, G10-b (`G10 api/package.json left-pad`), G10-c. O kit restaurou o repositório ao fim (`git status` limpo).

Nenhuma configuração de ferramenta de gate foi alterada no Passo 9, então a regra "reexecutar o kit após mudar configuração" não foi disparada; o kit foi executado mesmo assim por ser critério da etapa.
