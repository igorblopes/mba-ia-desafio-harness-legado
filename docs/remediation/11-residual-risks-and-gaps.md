# 11 — Riscos Residuais, Ocorrências e Oportunidades

## 1. Ocorrências reais do Passo 9 (6.46)

Erros e surpresas **observados** durante as correções, para o Passo 10 e para o registro de incidentes do Passo 13. Diferentes das violações herdadas (VIO-*), que vieram do repositório original.

| ID | Contexto | Esperado | Observado | Causa | Detecção | Correção | Evidência | Prevenção / melhoria do harness |
|---|---|---|---|---|---|---|---|---|
| OC-P9-01 | REM-05 (serviços novos) | Unidade sem linhas novas | Duas linhas G10 novas: `TicketCounts` e `serializeUser` exportados sem uso fora do arquivo | O agente exportou por hábito um tipo auxiliar e manteve o `export` de uma função que deixou de ter consumidor externo | `npm run gates` da própria unidade (comparação linha a linha) | `export` retirado; unidade só fechou com a lista limpa | `REM-05-gates.log` × `REM-05-gates-b.log` | A G10 já protege; vale uma instrução no `AGENTS.md` (Passo 12): "não exporte sem consumidor fora do arquivo" |
| OC-P9-02 | Suítes do harness depois das correções | Suítes verdes | 4 testes do harness falharam por dependerem de **texto ou caminho** do código antigo: `ISO-011` (buscava a URL da API em `/src/api/client.ts`), `ISO-009` (procurava `DATABASE_URL` no arquivo do worker), `G8-NEG-001` (importava `api/src/utils/legacy-sla.ts`, removido), `G2-POS-002` (importava tipo do `axios`, removido) | Testes estruturais acoplados à localização, não ao comportamento | `test:isolation` e `test:mandatory` da rodada final | Testes ajustados para seguir a responsabilidade movida, com as mesmas asserções (DEC-P9-06) | `R1-final/test-isolation.log`, `R1-final/test-mandatory.tap` | Preferir verificações comportamentais (ex.: ISO-011 pela requisição que o navegador faz); cenários de gate devem plantar os próprios alvos, como o kit faz |
| OC-P9-03 | Leitura do resumo do executor durante a correção | Regra sem violação aparece PASS | G9 aparecia `FAIL — 0 violação(ões)` enquanto a unidade `depcruise` (compartilhada com G4/G6–G8) reprovava; idem G5 com a unidade `eslint` | O executor deriva o estado da regra do estado de **todas** as unidades dela (contrato do Passo 7) | Comparação entre o resumo e a lista final | Nenhuma (comportamento documentado); a evolução foi medida pela lista final | `REM-03-gates.log` | Avaliar no Passo 15 mostrar "sem violação própria; unidade compartilhada reprovada" |
| OC-P9-04 | REM-07 (`lodash`) | Lockfile só com a remoção | `npm uninstall lodash` (npm 10.9.9) acrescentou 35 `"peer": true` sem relação | Versão do npm diferente da que gerou o lock | Revisão do diff do lock | Remoção cirúrgica (DEC-P9-05) e `npm ci` sem diff | EVD-P9-030 | Regra própria candidata: diff de lockfile só com as dependências do manifesto alterado |
| OC-P9-05 | Primeira rodada da caixa-preta de referência | 51/51 | 51 falhas `Invalid URL` | O script do agente extraiu a URL da API com `:` no fim | Log da caixa-preta | Script corrigido; rodada refeita (51/51) | `R0-antes/blackbox-tentativa1-url-errada.log` | Falha do script de evidência, não do sistema; registrada para não ser lida como regressão |
| OC-P9-06 | Kit da rodada R1 | Repositório limpo durante o kit | Aviso "não voltou limpo" num cenário | O agente editou um arquivo do harness na mesma cópia enquanto o kit rodava | Saída do kit | Edição desfeita; kit refeito em rodada limpa (R2) | `R1-final/kit.log` | O kit já detecta; instrução: não editar a cópia durante o kit |

## 2. Riscos (6.45)

Atualização consolidada em [requirements/07](../requirements/07-risk-register.md#atualizações-do-passo-9-correção-das-violações). Resumo:

| Risco | Situação após o Passo 9 |
|---|---|
| R-08 (regressão funcional) | **Mitigado**: caixa-preta 51/51 em cada unidade crítica e no fim; 69 requisições antigo × novo idênticas; front no navegador 7/7 |
| R-05 (falsos positivos) | Mitigado; nenhum falso positivo no código real |
| R-27/R-17 (lockfile) | Mitigado: só remoções; `npm ci` sem diff |
| R-41 (hook) | Aberto (Passo 11) |
| R-68 (`it.skip` na G3) | Aberto (Q-P8-01, Passo 10) |
| Novo R-69 | Testes do harness acoplados a caminhos do código (OC-P9-02) |
| Novo R-70 | Modo `openai` da sugestão e da triagem sem teste automático (sem chave) |

## 3. Oportunidades preliminares para regras próprias (6.47)

Não implementadas (Passo 10 seleciona).

| Comportamento observado | Evidência | Impacto | Proteção atual | Limitação | Automatização possível | Relação |
|---|---|---|---|---|---|---|
| Worker com `PrismaClient` próprio, fora de `repositories/` | `api/src/jobs/triage-worker.ts` | Duas formas de acessar o banco | Nenhuma (G4 só olha `http/`) | — | depcruise: `@prisma/client` só em `repositories/` | VIO-041 |
| Repositórios importados fora da composição | `composition.ts` é o único hoje | Nova rota poderia montar serviço noutro lugar que não `http/` | G4 (só `http/`) | Indireções fora de `http/` | depcruise: `repositories/` só por `services/`, `composition.ts` e testes | ADR-015 |
| Serviço lançando `Error` genérico com status implícito | revisão | 500 inesperados | Nenhuma | — | lint/AST: `throw new Error` em `services/` só com justificativa | RC-02 |
| Testes pulados | Q-P8-01 | Falha escondida | Nenhuma | — | Vitest reporter: `skipped = 0` | R-68 |
| Lockfile reescrito além do necessário | OC-P9-04 | Mudança não revisada | Nenhuma | — | comparar diff do lock com o diff do manifesto | R-17 |
| `catch` com `err` implícito em `.catch((err) => …)` no front | `StatsPage`, `TicketsPage`, `TicketDetailPage` | `err.message` sem checagem | G2 só barra `any` **explícito** | — | `@typescript-eslint/use-unknown-in-catch-callback-variable` (lint com tipos) | VIO-032 |
| Import de arquivo inexistente de `api/` no front não aparece como G8 (só como G1) | G8-NEG-001 antigo | A linha cita G1, não G8 | G1 (tsc) barra | A G8 vê só módulos resolvidos | depcruise: também especificadores não resolvidos que começam por `../api` | OC-P9-02 |
