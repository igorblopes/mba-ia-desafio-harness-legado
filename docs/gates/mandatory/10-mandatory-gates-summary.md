# 10 — Resumo dos Gates Obrigatórios

> Passo 8 (2026-12-02). Base `5f375e6` + alterações não commitadas. Relatório de encerramento completo: `relatorios/passo-8-relatorio-encerramento.md` nos arquivos do projeto.

## 1. Resultado

| Aspecto | Classificação | Base |
|---|---|---|
| Implementação de G1–G10 | **Implementados e validados** | 10 regras `implemented`, 10 unidades reais, 131 cenários aprovados |
| Conformidade do código | **Não conforme: violações preexistentes** | `npm run gates` → REPROVADO, código 1, 55 linhas (G2, G4–G10) |
| Kit oficial | **Parcialmente validado** | 19/19 violações barradas; linha de base falha até o Passo 9 |

## 2. Execução integral (`npm run gates`)

| Item | Valor |
|---|---|
| Regras obrigatórias exigidas / registradas / implementadas | 10 / 10 / 10 |
| Unidades executadas | 10 de 10 |
| PASS | G1, G3 |
| FAIL (violações) | G2, G4, G5, G6, G7, G8, G9, G10 |
| ERROR / BLOCKED / NOT RUN / NOT IMPLEMENTED | 0 / 0 / 0 / 0 |
| Linhas na lista final | 55 (G2 16, G4 5, G5 9, G6 4, G7 1, G8 2, G9 2, G10 16) |
| Código | 1 (REPROVADO) |
| Tempo | ~9–10 s (container Linux) |

O `FAIL` é a atuação esperada do harness: as violações são reais, preexistentes e catalogadas ([07](07-existing-violations-backlog.md)).

## 3. Efetividade

| Gate | Pos | Neg | Gen | Err | Total | Kit |
|---|---|---|---|---|---|---|
| G1 | 2 | 2 | 4 | 3 | 11 | 2/2 |
| G2 | 2 | 2 | 9 | 8 | 21 | 3/3 |
| G3 | 3 | 2 | 4 | 3 | 12 | 1/1 |
| G4 | 2 | 2 | 8 | 5 | 17 | 2/2 |
| G5 | 3 | 2 | 12 | 2 | 19 | 2/2 |
| G6 | 2 | 2 | 6 | 2 | 12 | 2/2 |
| G7 | 2 | 2 | 4 | 1 | 9 | 1/1 |
| G8 | 1 | 1 | 4 | 1 | 7 | 1/1 |
| G9 | 2 | 2 | 4 | 1 | 9 | 2/2 |
| G10 | 2 | 2 | 6 | 4 | 14 | 3/3 |
| **Total** | **21** | **19** | **61** | **30** | **131** | **19/19** |

## 4. Ocorrências reais do Passo 8

Problemas encontrados durante a implementação (violações plantadas de propósito em cenários **não** são ocorrências).

| ID | Contexto | Esperado | Observado | Causa | Detecção | Correção | Prevenção | Impacto para agentes |
|---|---|---|---|---|---|---|---|---|
| OC-P8-01 | G1, tsconfig inválido | Erro operacional | `api/tsconfig.json(11,5): error TS5023` virou **violação G1** no tsconfig | O `tsc` reporta erro de configuração com arquivo, no mesmo formato de erro de tipo | Cenário G1-ERR-001 | TS5000–TS6999 → ERROR | Cenários de erro operacional por ferramenta | "Falha da ferramenta nunca é violação" vale também para o formato de saída |
| OC-P8-02 | G2, controle de integridade | Recusar só padrões de exceção | Regex `/IgnorePattern$/` acusou `reportUsedIgnorePattern` (falso positivo do controle) | Regra por sufixo, larga demais | Primeira execução do controle | Lista explícita de opções | Preferir listas explícitas a padrões | — |
| OC-P8-03 | G3, `it.skip` | Skip como achado | Achado com código 0 → "incoerente" (ERROR) | O Vitest sai 0 com testes pulados | Cenário G3-GEN-004 (virou G3-POS-003) | Skip deixou de ser G3; limite L-G3-01 | Regra própria no Passo 10 | Instrução para agentes: não usar `.skip` para "passar" |
| OC-P8-04 | G4, `options.exclude` | `@prisma/client` detectado | **Falso negativo total**: nenhuma forma de import do Prisma era vista | `exclude` de `node_modules` remove do grafo as arestas **para** pacotes | Sondagem de formas (import, tipo, `require`, `import()`, subcaminho) antes dos cenários | `exclude` removido e proibido; canário por regra | Controle `config-depcruise` + G4-ERR-002 | Opções "de desempenho" podem apagar achados |
| OC-P8-05 | dependency-cruiser, reporter JSON | Código ≠ 0 com violação | Sempre 0 | Comportamento do reporter | Primeira integração | Invólucro `checks/depcruise.mjs` | Contrato de código coerente do executor | — |
| OC-P8-06 | Suíte completa, cenário G4-ERR-001 | Código 2 | Código 1: a edição do cenário caiu num **comentário** com o mesmo texto e a config ficou intacta | Substituição de texto não ancorada | Rodada final completa (131) | Regex ancorada + `apply()` falha se a edição não muda o arquivo | R-67 | Testes de enforcement também precisam provar que a fixture foi aplicada |

Outras descobertas sem incidente: L-G8-01 (fixture inicial do G8-NEG-001 importava arquivo inexistente; quem barra é a G1) e L-G6-01 (tipos globais `Express.*`).

## 5. Índice de evidências (Passo 8)

Pasta `passo-8/evidencias/` nos arquivos do projeto.

| ID | Conteúdo |
|---|---|
| EVD-P8-000 | Estado inicial (HEAD, versões de Node e npm, hashes de manifestos e lockfiles) |
| EVD-P8-001 | `npm run gates` antes (INCOMPLETO, código 2) |
| EVD-P8-002 | `npm run test:gates` antes (77/77) |
| EVD-P8-003 | Kit antes (0/19, "sem o arquivo") |
| EVD-P8-010 | `npm run test:gates` depois (77/77) |
| EVD-P8-011 | `npm run test:gates` final, após a documentação (77/77) |
| EVD-P8-020 | `npm run gates` integral depois (REPROVADO, código 1) |
| EVD-P8-021 | `npm run gates` integral no fim da etapa (mesmas 55 linhas) |
| `efetividade-G1` … `efetividade-G10` | Matriz e logs por cenário, ao fim de cada subentrega |
| `efetividade-revisao-G1-G5` | Revisão intermediária (G1–G5 juntos) |
| `efetividade-final-1-OC-P8-06` | Rodada completa que revelou OC-P8-06 (130/131) |
| `efetividade-final` | Rodada completa final (131/131), `test-mandatory.tap`, `matriz.md`, `matriz.json` |
| `kit/EVD-P8-G<n>-kit.log` | Kit por gate (G1–G9) |
| `kit/EVD-P8-030-kit-completo.log` | Kit completo (19/19) |
| `copias/` | Cópias A/B, concorrência, `npm ci` e lockfiles |
| `regressao/` | Unitários da API, build do front, `test:env`, `test:isolation` |

## 6. Preparação para o Passo 9

Entrada: [07](07-existing-violations-backlog.md) (backlog e ordem), especificações G1–G10, `npm run gates` como critério objetivo, suítes de regressão (unitários 33, integração 7, caixa-preta 51, `test:env`, `test:isolation`, `test:gates`, `test:mandatory`). Condição de conclusão do Passo 9: `npm run gates` → APROVADO (código 0) e kit com linha de base verde e 19/19 barradas, sem tocar nas configurações dos gates.
