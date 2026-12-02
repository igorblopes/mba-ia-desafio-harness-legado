# 08 — Resumo do Executor (Passo 7)

> 2026-12-02. Base: `d4a5205` (Passo 6 commitado). Alterações **não commitadas** (o Igor commita). Validação em Linux (container); Windows/WSL pendente (Q-27, Q-41).

## 1. Estado

| Classificação | Status | Por quê |
|---|---|---|
| Etapa | **CONCLUÍDA** | Executor implementado, testado (77/77), documentado; ausência das regras representada explicitamente; nenhuma regressão |
| Executor | **IMPLEMENTADO E VALIDADO** (Linux, catálogos controlados) | EXEC-001..030 aprovados; WSL do Igor não testado |
| Harness integral | **INCOMPLETO — GATES PENDENTES** | `npm run gates` → `INCOMPLETO`, código 2; G1–G10 `NOT IMPLEMENTED`; kit 0/19 |

## 2. Respostas da Definition of Done

| # | Pergunta | Resposta |
|---|---|---|
| 1 | Comando oficial | `npm run gates` (`node harness/gates/run.mjs`) |
| 2–3 | Cópia e raiz | Raiz = `realpath` do próprio script, conferida com `git rev-parse --show-toplevel`; identidade por `resolveIdentity()` do Passo 6 ([01 §4](01-executor-implementation.md)) |
| 4–5 | Registro e obrigatoriedade | `registry.mjs` (`rules` + `units`); toda regra registrada é obrigatória; G1..G10 fixas em `OFFICIAL_RULES` ([03](03-gate-registry.md)) |
| 6 | Configuração inválida | `validateCatalog()` antes de executar: `[omissão]`, `[configuração]`, `[estado]` → código 2 |
| 7 | Regras pendentes | `status: 'pending'`, sem unidade → `NOT IMPLEMENTED` → `INCOMPLETO` (2) |
| 8 | Ferramentas | `<from>/node_modules/<pacote>` da cópia pelo campo `bin`; nada de PATH/npx; ausente = `BLOCKED` |
| 9 | Subprocessos | `spawn(node, [bin, ...args])` sem shell, stdin fechado, grupo de processos, timeout, captura separada |
| 10–11 | Códigos e violação × erro | Código original mostrado; `exitCodes` por unidade separa aprovação/violação; qualquer outro código, sinal, timeout, saída ilegível = `ERROR` ([02 §5](02-gate-execution-contract.md)) |
| 12–13 | Classificação e agregado | 7 estados; precedência interrompido > erro > incompleto > reprovado > aprovado ([04](04-result-and-exit-code-policy.md)) |
| 14–15 | Omissão e aprovação artificial | Completude contra `OFFICIAL_RULES`; sem campo de desligar; 17 situações de falsa aprovação testadas ([05 §4](05-executor-validation.md)) |
| 16 | Diagnósticos | Seções Execução → Diagnósticos (saída original) → Regras → Resumo → Resultado → Violações (última) |
| 17 | Interrupção | Encerra o grupo da unidade em curso, demais `NOT RUN`, relatório parcial, 130/143, temporários removidos |
| 18 | Cópias | Contexto por script, ferramentas da cópia, `mkdtemp` por execução, sem travas ([06](06-copy-isolation-evidence.md)) |
| 19–21 | Novos gates, G1–G10, próprios | Entrada em `units` + adaptador + `status`; procedimento de 12 passos; regras próprias `B<n>` ([07](07-gate-extension-guide.md)) |
| 22 | Kit | Compatível em interface; 0/19 barradas até o Passo 8 ([07 §6](07-gate-extension-guide.md)) |
| 23 | Evidências | 77 testes, matriz EXEC, cópias A/B, kit, regressão (§5) |
| 24 | Limitações | §4 |

## 3. Diferenças em relação ao planejado

| Planejado (Passo 3) | Implementado | Motivo |
|---|---|---|
| Paralelo limitado | Sequencial | Determinismo; ganho não medido (Q-47) |
| `--profile pre-commit` | Adiado (P8.11); `--only` cobre | Simplicidade |
| devDependencies das ferramentas na raiz no P7 | Nenhuma dependência nova | Proibido antecipar o Passo 8 |
| `harness/validation/run-suite.mjs` | Adiado (P11/P15) | Sem consumidor agora |
| Códigos 0/1/2 | 0/1/2 + 130/143; pendente = 2 | Interrupção como em `up`; Q-46 |

## 4. Limitações e pendências

- G1–G10 não implementadas (Passo 8); regras próprias (Passos 10–11); hook (8.11/9).
- Linux apenas; WSL não validado (Q-27, Q-41). Windows nativo: timeout/interrupção atingem só o processo direto.
- Escopo vazio só é detectado quando o adaptador informa `scanned` (R-65).
- Desempenho integral desconhecido até existirem unidades (QA-15, R-64).
- Q-46 e Q-47 abertas (recomendação registrada); Q-44 e Q-45 do Passo 6 continuam abertas.

## 5. Regressão (Passos 4–6)

| Verificação | Anterior (P6) | Atual (P7) | Regressão |
|---|---|---|---|
| `npm run test:env` | 29/29 | 29/29 | Não |
| `npm run test:isolation` | 25 + 1 N/A | 24 + 1 N/A na rodada completa; ISO-004 falhou por limite do Docker Hub (429 no `pull` de `postgres:16`), reexecutado: aprovado | Não (falha de ambiente) |
| `npm run up` (limpo) / repetido | 0 / 0 | 0 / 0 | Não |
| Unitários da API | 33/33 | 33/33 | Não |
| Integração | 7/7 | 7/7 | Não |
| Caixa-preta (cópia regressão; A e B no ISO-024) | 51/51 | 51/51 | Não |
| `tsc --noEmit` api / web | 0 / 0 | 0 / 0 | Não |
| Build do front | OK | OK | Não |
| `prisma validate` | OK | OK | Não |
| `npm run down -- --purge` | 0 | 0 | Não |
| Kit | 0/19 (`NÃO BARRADA`, comando `true`) | 0/19 (`sem o arquivo`, `npm run gates`, código 2) | Não (esperado) |
| Lockfiles (`api`, `web`, `blackbox`) | inalterados | inalterados | Não |

## 6. Entrada para o Passo 8

Comando `npm run gates`; contrato em [02](02-gate-execution-contract.md); catálogo em `harness/gates/registry.mjs`; procedimento por gate em [07 §2](07-gate-extension-guide.md); ferramentas previstas em [03 §2](03-gate-registry.md); violações conhecidas em `docs/discovery/11-existing-violations.md` e nas especificações; restrições do kit em [04 §4](04-result-and-exit-code-policy.md); riscos R-04, R-44, R-63..R-65.

## 7. Ocorrências reais (para o Passo 13)

| ID | Contexto | Observado | Causa | Detecção | Correção | Prevenção |
|---|---|---|---|---|---|---|
| OC-P7-01 | Process Runner, executável inexistente | `close` devolvia código `-2` além do `error` | Node emite `close` com errno negativo após falha de `spawn` | Teste unitário "falha de inicialização" | Código e sinal anulados quando há `spawnError` | Testar o caminho de falha de spawn em todo runner novo |
| OC-P7-02 | Teste de timeout com neto | Neto parecia vivo após `SIGKILL` no grupo | Zumbi: o PID 1 do container não colhe órfãos; `kill(pid, 0)` responde para zumbis | Teste unitário de timeout | Helper `alive()` trata estado `Z` como encerrado | Em container, verificar estado do processo, não só existência |
| OC-P7-03 | Validação de marcadores em `args` | Argumento com JSON (`{"rule":...}`) rejeitado como marcador desconhecido | Expressão `\{[^}]*\}` ampla demais | Testes de integração | Marcador restrito a `\{[a-z_]+\}` | Testar argumentos com chaves literais |
| OC-P7-04 | Teste de interrupção | Teste esperava saída da ferramenta que só aparece no relatório final | Executor não anunciava o início de cada unidade | Teste de integração (espera de 15 s) | Linha `[unidade] executando: ...` antes de cada execução | Unidade longa precisa mostrar que está rodando (agentes interrompem o que parece travado) |
| OC-P7-05 | Revisão do executor | Exceção interna não tratada faria o Node sair com 1, que significa "violações" | Promessa rejeitada sem `catch` no ponto de entrada | Revisão técnica (6.44) | `catch` por unidade (`ERROR`) e no `runCli` (`ERRO [interno]`, 2) + teste | Todo ponto de entrada de gate deve mapear exceção para 2 |
| OC-P7-06 | Script `test:gates` | `node --test <pasta>` não descobre testes no Node 22 (trata a pasta como arquivo) | Comportamento do executor de testes do Node 22 | Execução manual | Script lista os três arquivos | Conferir o comando real antes de documentá-lo |
| OC-P7-07 | Regressão `test:isolation` (ISO-004) | Subida concorrente de B falhou com `429 Too Many Requests` no `pull` de `postgres:16` | Limite do Docker Hub com daemon novo (sem a imagem em cache) e dois `pull` simultâneos | Suíte de isolamento | Reexecução com a imagem em cache: aprovado | Relacionado a R-47: pré-carregar/fixar a imagem antes de validações concorrentes |

Falhas simuladas pelos testes (timeouts, sinais, catálogos inválidos) não são ocorrências.
