# 01 — Plano de Remediação (Passo 9)

> Entrada: backlog do Passo 8 ([gates/mandatory/07](../gates/mandatory/07-existing-violations-backlog.md)), catálogo [discovery/11](../discovery/11-existing-violations.md) e estratégia do Passo 3 ([architecture/11](../architecture/11-violation-remediation-strategy.md)).
> Revisão de partida: `282a4bf` (Passo 8 commitado pelo Igor; árvore limpa). Execução no container (Node 22.23.5, npm 10.9.9, Docker 29.9.3), numa cópia de trabalho do fork, com um checkpoint local por unidade. Nada foi commitado no repositório do Igor.

## 1. Condições de entrada (6.1)

| Condição | Situação verificada | Evidência |
|---|---|---|
| Passos 1–8 concluídos | `main` = `origin/main` = `282a4bf`, `git status` limpo | EVD-P9-000 |
| Checkpoint do Passo 8 | Commit `282a4bf` ("Implementações de gates obrigatórios") | idem |
| Especificações G1–G10 | `docs/specifications/gates/G1..G10.md` | — |
| Executor e catálogo | `npm run gates` com 10 regras `implemented`, 10 unidades | EVD-P9-001 |
| Mecanismos confiáveis | `test:mandatory` 131/131, `test:gates` 77/77, kit 19/19 barradas antes de qualquer mudança | EVD-P9-002 |
| Backlog | 55 linhas, VIO-001..033 + VIO-050/051 | gates/mandatory/07 |
| Alterações locais do Igor | Nenhuma (árvore limpa) | EVD-P9-000 |

Nenhum gate apresentou defeito que impedisse a identificação das violações. Os 10 gates foram tratados como confiáveis para esta etapa.

## 2. Referência anterior às correções (6.2)

| Gate | Resultado | Violações (linhas) | Erros operacionais | Evidência |
|---|---|---|---|---|
| G1 | PASS | 0 | 0 | EVD-P9-001 |
| G2 | FAIL | 16 arquivos (36 problemas do ESLint) | 0 | idem |
| G3 | PASS (33 testes) | 0 | 0 | idem |
| G4 | FAIL | 5 | 0 | idem |
| G5 | FAIL | 9 (13 acessos) | 0 | idem |
| G6 | FAIL | 4 | 0 | idem |
| G7 | FAIL | 1 | 0 | idem |
| G8 | FAIL | 2 | 0 | idem |
| G9 | FAIL | 2 (1 ciclo) | 0 | idem |
| G10 | FAIL | 16 | 0 | idem |
| **Integral** | **REPROVADO, código 1** | **55** | 0 | idem |

Demais verificações na mesma revisão (EVD-P9-002): unitários 33/33, `tsc` 0 erro em api e web, build do front OK, caixa-preta 51/51, integração 7/7, `test:gates` 77/77, `test:mandatory` 131/131, kit 19/19 barradas com linha de base vermelha (resultado oficial "não vale").

## 3. Unidades de remediação

A ordem segue a sugerida no Passo 8 (G5 → G9 → G6 → G4+G7 → G8 → G10 → G2), justificada em [04](04-remediation-decisions.md). Prioridade × ordem: todas as violações são obrigatórias e todas reprovam o kit; a ordem reflete dependências técnicas (ver grafo), não importância.

| REM | Violações | Gates | Objetivo | Arquivos (principais) | Comportamento preservado | Dependências | Testes | Critério de conclusão |
|---|---|---|---|---|---|---|---|---|
| REM-01 | VIO-006..011 | G5 | Configuração da API num só lugar | `api/src/config/runtime.ts` (novo), `main.ts`, `middlewares/auth.ts`, `attachment-service.ts`, `ai-client.ts`, `triage-worker.ts` | Mesmos padrões: `4000`, `dev-secret`, `/tmp/balcao/uploads`, IA fake salvo `AI_MODE=openai`, intervalo 2000 ms | — | unitários, caixa-preta | linhas G5 da API somem (exceto a rota de sugestão, que sai na REM-05) |
| REM-02 | VIO-012..014 | G5 | Configuração do front num só lugar | `web/src/config/env.ts` (novo), `api/client.ts`, `api/tickets.ts`, `TicketDetailPage.tsx` | `VITE_API_URL` ou `http://localhost:4000` | — | `tsc`, build, front no navegador | linhas G5 do front somem |
| REM-03 | VIO-022 | G9 | Desfazer o ciclo `ticket-service` ↔ `notification-service` | `domain/ticket.ts`, `notification-service.ts`, `ticket-service.ts` | Texto da notificação (`#abcdef12 (Título)`) | — | teste unitário existente de `formatTicketRef` | sem linhas G9 |
| REM-04 | VIO-015..018 | G6 | Serviços sem HTTP: erros de domínio e arquivo recebido sem multer | `domain/errors.ts` (novo), `http/errors.ts`, serviços e seus testes, rota de anexos | Mesmos status e corpos de erro (403/404/409/413/415/422) | REM-01 (upload usa a config) | `http/errors.test.ts` (novo), unitários, caixa-preta | sem linhas G6 |
| REM-05 | VIO-001..005, VIO-019, VIO-007 (resto), VIO-025, VIO-042 | G4, G7, G5, G10 | Rotas só com serviços; sugestão via integração; raiz de composição | `composition.ts`, `http/app.ts`, 5 rotas, 3 serviços e 2 repositórios novos, `ai-client.ts`, `main.ts` | Todas as respostas de `/api/*`, prompt atual da rota (DP-10) | REM-04 (rotas traduzem erros) | 4 arquivos de teste novos, caixa-preta, comparação de contrato | sem linhas G4/G7 nem G5 em rotas; nenhuma linha nova |
| REM-06 | VIO-020, VIO-021 | G8 | Front com tipos próprios | `web/src/api/tickets.ts`, `TicketDetailPage.tsx` | Nenhum (só tipos) | — | `tsc`, build | sem linhas G8 |
| REM-07 | VIO-023, 024, 026..030, 043, 051 | G10 | Remover código e dependências mortos; tirar `export` sem uso | `legacy-sla.ts` (removido), repositórios, domínio, rotas, `package.json`/lockfiles de api e web | Nenhum (código sem uso) | REM-05 (usa `suggestReply`), REM-06 (libera `TriageStatus`) | `npm ci` sem diff, caixa-preta | sem linhas G10; lockfiles só com remoções |
| REM-08 | VIO-031..033, VIO-050 | G2 | Tipos reais no lugar de `any`; variáveis sem uso | `http/errors.ts`, `middlewares/auth.ts`, rotas, repositórios, serviços, testes, 4 páginas do front, `web/src/utils/errors.ts` (novo) | Mensagens de erro do front; respostas da API | REM-04, REM-05 (reescrevem os mesmos trechos) | unitários, caixa-preta, comparação de contrato, front no navegador | `npm run gates` APROVADO, código 0 |

Cada unidade seguiu o ciclo de 6.11: reproduzir a linha, corrigir, rodar `npm run gates` e comparar a lista linha a linha com a anterior, rodar testes, registrar. Os resultados por unidade estão em [05](05-remediation-evidence.md).

## 4. Grafo de dependências entre correções

```mermaid
flowchart TD
    R1[REM-01 config da API<br/>VIO-006..011] --> R4[REM-04 erros de domínio<br/>VIO-015..018]
    R1 --> R5
    R2[REM-02 config do front<br/>VIO-012..014]
    R3[REM-03 ciclo<br/>VIO-022]
    R4 --> R5[REM-05 rotas só com serviços + IA via integração<br/>VIO-001..005, 019, 042]
    R5 --> R7[REM-07 código e dependências mortos<br/>VIO-023..030, 043, 051]
    R6[REM-06 tipos do front<br/>VIO-020, 021] --> R7
    R4 --> R8[REM-08 any e variáveis sem uso<br/>VIO-031..033, 050]
    R5 --> R8
    R2 --> R8
    R7 --> V[Validação integrada]
    R8 --> V
    R3 --> V
```

Dependências reais observadas: a REM-05 só ficou simples depois da REM-04 (as rotas passaram a apenas traduzir erros); `suggestReply` (VIO-025) só deixou de ser export sem uso porque a REM-05 passou a usá-lo; `TriageStatus` (VIO-030) só ficou sem uso depois da REM-06; os `any` das rotas e do tratador de erro foram reescritos de qualquer forma nas REM-04/05, por isso a G2 ficou por último.

## 5. Plano de validação final

`npm run gates` (código 0), unitários, `tsc`, build, caixa-preta, integração, `test:gates`, `test:mandatory`, kit oficial, `test:env`, `test:isolation`, variações controladas por gate, cópias A/B, comparação de contrato antigo × novo e front no navegador. Resultados em [07](07-functional-regression-results.md), [08](08-mandatory-gates-compliance.md) e [09](09-kit-gates-results.md).
